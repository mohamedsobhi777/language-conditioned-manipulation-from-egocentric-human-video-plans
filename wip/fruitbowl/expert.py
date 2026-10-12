"""Scripted expert for FruitToBowl-v1 using privileged object state.

Batched state machine over `pd_ee_pose` actions (absolute TCP position and
XYZ-Euler orientation in the robot base frame, then gripper: +1 open, -1 closed):
above target -> down -> close -> lift -> above bowl -> lower -> open -> retreat.
"""
import numpy as np
import torch

BASE = torch.tensor([-0.615, 0.0, 0.0])
TOP_DOWN = np.pi                      # Euler X of a gripper pointing straight down
HOVER_Z, CARRY_Z, RELEASE_Z = 0.14, 0.20, 0.13


def quat_rotate(q, v):
    """Rotate vectors v (..., 3) by unit quaternions q (..., 4) in wxyz order."""
    w, xyz = q[..., :1], q[..., 1:]
    t = 2*torch.cross(xyz, v, dim=-1)
    return v + w*t + torch.cross(xyz, t, dim=-1)


def grasp_yaw(fruit_quat):
    """Gripper yaw closing across the fruit's narrow side: fingers close along the
    TCP y axis, so align that axis with the fruit's local x (YCB long axis is y)."""
    x_axis = quat_rotate(fruit_quat, torch.tensor([1.0, 0, 0], device=fruit_quat.device).expand_as(fruit_quat[..., 1:]))
    yaw = torch.atan2(x_axis[..., 1], x_axis[..., 0]) - np.pi/2
    return torch.remainder(yaw + np.pi/2, np.pi) - np.pi/2        # gripper is symmetric under 180 deg


class Expert:
    PHASES = ["above", "down", "close", "lift", "carry", "lower", "open", "retreat", "done"]
    TIMEOUT = dict(above=60, down=40, close=12, lift=30, carry=60, lower=30, open=10, retreat=20, done=10**9)

    def __init__(self, env):
        self.u = env.unwrapped
        n, dev = self.u.num_envs, self.u.device
        self.phase = torch.zeros(n, dtype=torch.long, device=dev)
        self.timer = torch.zeros(n, dtype=torch.long, device=dev)
        self.yaw = torch.zeros(n, device=dev)
        self.base = BASE.to(dev)

    def reset(self, idx=None):
        idx = slice(None) if idx is None else idx
        self.phase[idx] = 0
        self.timer[idx] = 0

    def act(self):
        u = self.u
        tcp = u.agent.tcp.pose.p
        target = u.target_pose()
        fruit, quat = target[:, :3], target[:, 3:]
        bowl = u.bowl.pose.p
        ph = self.phase
        # Fix the grasp yaw while hovering; keep it for the rest of the episode.
        hovering = ph == 0
        self.yaw = torch.where(hovering, grasp_yaw(quat), self.yaw)
        goal = tcp.clone()
        z = lambda h: torch.full_like(fruit[:, 2], h)
        goal = torch.where((ph == 0)[:, None], torch.stack([fruit[:, 0], fruit[:, 1], z(HOVER_Z)], 1), goal)
        grasp_z = (fruit[:, 2] - 0.005).clamp(min=0.015)
        goal = torch.where(((ph == 1) | (ph == 2))[:, None], torch.stack([fruit[:, 0], fruit[:, 1], grasp_z], 1), goal)
        goal = torch.where((ph == 3)[:, None], torch.stack([tcp[:, 0], tcp[:, 1], z(CARRY_Z)], 1), goal)
        goal = torch.where((ph == 4)[:, None], torch.stack([bowl[:, 0], bowl[:, 1], z(CARRY_Z)], 1), goal)
        goal = torch.where(((ph == 5) | (ph == 6))[:, None], torch.stack([bowl[:, 0], bowl[:, 1], z(RELEASE_Z)], 1), goal)
        goal = torch.where((ph >= 7)[:, None], torch.stack([bowl[:, 0], bowl[:, 1], z(CARRY_Z + 0.05)], 1), goal)
        gripper = torch.where((ph >= 2) & (ph <= 5), -1.0, 1.0)
        # Limit each step to 2.5 cm so the PD controller tracks smoothly.
        step = goal - tcp
        step = step*torch.clamp(0.025/step.norm(dim=1, keepdim=True).clamp_min(1e-9), max=1.0)
        cmd = tcp + step - self.base
        rot = torch.stack([torch.full_like(self.yaw, TOP_DOWN), torch.zeros_like(self.yaw), -self.yaw], 1)
        action = torch.cat([cmd, rot, gripper[:, None]], 1)
        # Phase transitions: reach the goal, or wait a fixed time for gripper phases.
        reached = (goal - tcp).norm(dim=1) < 0.01
        timed = torch.isin(ph, torch.tensor([2, 6], device=ph.device)) & (self.timer >= 8)
        timeout = self.timer >= torch.tensor([self.TIMEOUT[p] for p in self.PHASES], device=ph.device)[ph]
        advance = ((reached & ~torch.isin(ph, torch.tensor([2, 6], device=ph.device))) | timed | timeout) & (ph < 8)
        self.phase = ph + advance.long()
        self.timer = torch.where(advance, 0, self.timer + 1)
        return action
