"""Recreate pilot-layout.png using matplotlib; values are physical centimetres."""
from pathlib import Path
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib.patches import Rectangle, Circle

fig, ax = plt.subplots(figsize=(7, 7), layout='constrained')
ax.add_patch(Rectangle((-5,-6),10,12,facecolor='#3465a4',alpha=.8))
ax.text(0,0,'Obstacle\n10 × 12 cm',ha='center',va='center',color='white')
ax.add_patch(Rectangle((-2,-22),4,4,facecolor='#e87534',label='Start block (4 cm)'))
ax.add_patch(Circle((0,20),4.5,facecolor='#6bbe8d',alpha=.5,label='Goal region'))
for u,color,label in [(-17,'#9a399d','smaller-u route'),(17,'#177ea6','larger-u route')]:
    us=[0,u,u,0]; vs=[-20,-20,20,20]
    ax.plot(us,vs,'o--',color=color,lw=2,label=label)
    ax.annotate('',xy=(u,6),xytext=(u,-6),arrowprops=dict(arrowstyle='->',color=color,lw=2))
ax.text(0,-24,'Start (0, −20)',ha='center')
ax.text(0,25,'Goal (0, 20)',ha='center')
ax.set(xlim=(-29,29),ylim=(-30,31),xlabel='u (cm)',ylabel='v (cm)',aspect='equal',title='Six pilot videos: three repetitions per route')
ax.grid(alpha=.2)
ax.legend(loc='lower center',bbox_to_anchor=(.5,-.24),ncol=2,frameon=False)
fig.savefig(Path(__file__).with_name('pilot-layout.png'),dpi=160)
