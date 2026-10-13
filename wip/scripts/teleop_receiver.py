"""Receive hand tracking from the HandTeleop iPhone app (UDP JSON) and report what arrives.

Prints the packet rate, number of hands, tracking state and the wrist position in
ARKit world coordinates once a second. --save writes every packet to a JSONL file.
  python scripts/teleop_receiver.py --save ~/data/teleop/test.jsonl
"""
import argparse, json, socket, time
import numpy as np

p = argparse.ArgumentParser()
p.add_argument("--port", type=int, default=9876)
p.add_argument("--save")
args = p.parse_args()
sock = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
sock.bind(("0.0.0.0", args.port))
out = open(args.save, "a") if args.save else None
print(f"listening on UDP {args.port}", flush=True)
n, t0, last = 0, time.time(), None
while True:
    data, addr = sock.recvfrom(65535)
    msg = json.loads(data)
    n += 1
    last = msg
    if out: out.write(json.dumps(dict(recv=time.time(), **msg)) + "\n")
    if time.time() - t0 >= 1.0:
        T = np.array(last["T"]).reshape(4, 4).T                       # column-major -> camera-to-world
        line = f"{n/(time.time() - t0):5.1f} Hz from {addr[0]} | tracking {last['tracking']} | hands {len(last['hands'])}"
        for h in last["hands"]:
            w = h["xyz"][0]
            if w is not None:
                cam = np.array([w[0], -w[1], -w[2], 1.0])              # OpenCV camera -> ARKit camera
                world = T @ cam
                line += f" | {h['chirality']} wrist {np.round(w, 3).tolist()} cam, {np.round(world[:3], 3).tolist()} world"
            else:
                line += f" | {h['chirality']} wrist: no depth"
        print(line, flush=True)
        n, t0 = 0, time.time()
