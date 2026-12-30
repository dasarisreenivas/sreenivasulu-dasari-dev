"""Render the three seamless portfolio reels with Pillow, NumPy and FFmpeg."""
import functools
import subprocess
from math import sin, cos, pi
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont

FPS = 48
SECONDS = 8
ROOT = Path(__file__).resolve().parents[1] / 'public' / 'reels'
INK = '#121920'
WHITE = '#f6f7f9'
MUTED = '#c0cbd1'
TAU = 2*pi


def smooth(u):
    u = min(1, max(0, u))
    return u**3 * (10 + u*(-15 + 6*u))


def mix(a, b, u):
    return a+(b-a)*u


def phase(a, b):
    return smooth((t-a)/(b-a))


def window(a, b, c, e):
    return phase(a, b)*(1-phase(c, e))


def rgba(color, opacity):
    return (*bytes.fromhex(color[1:]), round(255*min(1, max(0, opacity))))


@functools.lru_cache(None)
def font(size, face):
    return ImageFont.truetype(['segoeuib.ttf', 'consola.ttf', 'segoeui.ttf'][face], size*2)


def label(x, y, text, size=30, color=WHITE, opacity=1, face=0, anchor='mm'):
    if 0 < opacity < 1:
        bounds = draw.textbbox((x*2,y*2),text,font=font(size,face),anchor=anchor)
        bounds = tuple(round(v) for v in bounds)
        layer = frame.crop(bounds)
        ImageDraw.Draw(layer).text((x*2-bounds[0],y*2-bounds[1]),text,font=font(size,face),anchor=anchor,fill=color)
        frame.paste(Image.blend(frame.crop(bounds),layer,opacity),bounds)
    elif opacity >= 1:
        draw.text((x*2, y*2), text, font=font(size, face), anchor=anchor, fill=rgba(color, opacity))


def panel(x, y, w, h, radius, color, opacity=1, outline=None):
    draw.rounded_rectangle((2*x-w, 2*y-h, 2*x+w, 2*y+h), radius*2,
                           rgba(color, opacity), rgba(outline, opacity) if outline else None, 3)


def disc(x, y, r, color, opacity=1):
    draw.ellipse(((x-r)*2, (y-r)*2, (x+r)*2, (y+r)*2), rgba(color, opacity))


def stroke(points, color, width, opacity=1):
    draw.line([(x*2, y*2) for x, y in points], rgba(color, opacity), max(1, round(width*2)), joint='curve')


def halo(x, y, r, color, opacity):
    for j in range(12):
        disc(x, y, r*(1+j/12), color, .023*opacity)


def pizza(x, y, r, gap, rotation):
    # Six independently moving wedges share the same dough and topping geometry.
    for j in range(6):
        angle = j*pi/3 + rotation
        cx, cy = x+gap*cos(angle), y+gap*sin(angle)
        def polar(a, distance):
            return cx+r*distance*cos(angle+a), cy+r*distance*sin(angle+a)
        for radius, color in [(1,'#bd5524'),(.965,'#ff9839'),(.88,'#ef5424'),(.835,'#ffcf58')]:
            arc = [polar((k/18-.5)*.99, radius) for k in range(19)]
            draw.polygon([(2*px,2*py) for px,py in [(cx,cy)]+arc], color)
        for a, distance in [(-.17,.64),(.12,.35)]:
            px,py=polar(a,distance)
            disc(px,py,r*.118,'#d93621')
            disc(px-r*.025,py-r*.04,r*.045,'#ff7850')
        px,py=polar(.24,.68)
        disc(px,py,r*.075,'#34322a')
        disc(px,py,r*.034,'#ffd260')
        stroke([polar(-.32,.4),polar(-.22,.48)],'#31873d',r*.062)


def food():
    pack = window(2.85,4.95,9.45,11.85)
    ride = window(4.1,5.2,9.3,10.4)
    moving = phase(5.1,9.05)
    arrived = window(8.7,9.2,10.1,10.8)
    join = window(.1,2.55,10.5,12)
    # City blocks, green spaces and a river crossed by two roads.
    xs = [126, 226, 346, 438, 524, 623, 731, 834]
    ys = [81, 158, 237, 311, 386, 452]
    if ride:
        for col,(l,r) in enumerate(zip(xs,xs[1:])):
            for row,(top,bot) in enumerate(zip(ys,ys[1:])):
                cx,cy=(l+r)/2,(top+bot)/2
                park=(col,row) in {(0,1),(2,3),(4,0),(5,2),(6,4)}
                panel(cx,cy,r-l-9,bot-top-9,9,'#477648' if park else '#263930',ride)
                if park:
                    for k in range(4):
                        disc(cx-27+k*18,cy+9*cos(k*3),10,'#72a95a',ride*.75)
                else:
                    for k in range(3):
                        panel(cx+(k-1)*(r-l)/4,cy,(r-l)*.19,24+((col+k+row)%3)*9,4,'#486054',ride*.73)
        river=[(564+18*sin(y/57),y) for y in range(78,454,4)]
        stroke(river,'#447e83',29,ride)
        stroke(river,'#6aadb0',16,ride*.64)
        for y in ys:
            stroke([(126,y),(834,y)],'#92a492',8 if y in (158,311,386) else 4,ride*.64)
        for x in xs:
            stroke([(x,81),(x,452)],'#92a492',7 if x in (346,623) else 4,ride*.6)
        label(278,117,'Market St',19,WHITE,ride*.87)
        label(722,418,'Lake Rd',19,WHITE,ride*.87)
    # Move by cumulative street distance, keeping the marker on the route at every turn.
    points=[(226,386),(346,386),(346,237),(524,237),(524,311),(623,311),(623,237),(731,237)]
    lengths=[abs(x-u)+abs(y-v) for (x,y),(u,v) in zip(points,points[1:])]
    left=moving*sum(lengths)
    trail=[points[0]]
    for (x,y),(u,v),length in zip(points,points[1:],lengths):
        k=min(1,left/length)
        sx,sy=mix(x,u,k),mix(y,v,k)
        trail.append((sx,sy))
        left-=length
        if left<=0: break
    stroke(points,INK,18,ride)
    stroke(points,WHITE,9,ride*.85)
    stroke(trail,accent,10,ride)
    disc(226,386,12,accent,ride)
    disc(226,386,6,INK,ride)
    disc(sx,sy,20+6*sin(TAU*t),accent,.48*ride)
    disc(sx,sy,10,WHITE,ride)
    disc(sx,sy,6,'#477648',ride)
    # Destination pin.
    draw.polygon([(1426,380),(1498,380),(1462,474)],rgba('#ff6555',ride))
    disc(731,190,23,'#ff6555',ride)
    disc(731,190,9,WHITE,ride)
    # The pie shrinks into the logo on the insulated delivery box.
    x=mix(480,sx-34,pack)
    y=mix(294,sy-83,pack)-34*sin(pi*pack)
    halo(x,y,126-82*pack,accent,.7)
    for wheel in [-35,55]:
        disc(sx+wheel,sy-17,22,INK,ride)
        disc(sx+wheel,sy-17,13,WHITE,ride)
        disc(sx+wheel,sy-17,6,INK,ride)
    stroke([(sx-38,sy-34),(sx+23,sy-34),(sx+48,sy-61)],accent,18,ride)
    stroke([(sx+55,sy-20),(sx+33,sy-91),(sx+15,sy-91)],WHITE,7,ride)
    panel(sx+41,sy-74,25,17,7,accent,ride)
    for j in range(3):
        length=22+14*sin(TAU*t*2+j)
        stroke([(sx-96,sy-50-j*16),(sx-96-length,sy-50-j*16)],accent,4,ride*sin(pi*moving))
    panel(x,y,267-180*pack,267-183*pack,133-117*pack,'#77a84e',pack)
    pizza(x,y,114-82*pack, (1-pack)*(28*(1-join)+3), .13*sin(TAU*t/4)+TAU*pack)
    for j,(name,color) in enumerate([('You',accent),('Mira','#d5baff'),('Dev','#bded85')]):
        ready=window(.15+j*.61,1+j*.61,2.85+j*.14,3.85+j*.14)
        px=480+(j-1)*160
        py=503-8*ready
        show=1-window(3.12,4.08,10.82,11.72)
        panel(px,py,142,54,27,color,show*(.17+.83*ready))
        label(px,py-2,name,26,WHITE,show*(1-ready))
        label(px,py-2,name,26,INK,show*ready)
    label(480,494,'Track your order',36,WHITE,ride*(1-phase(8.4,8.85)))
    label(480,494,'Delivered!',40,accent,arrived)
    for j in range(12):
        a=TAU*j/12
        r=84+50*phase(8.7,10.4)
        disc(x+r*cos(a),y+r*sin(a),5,accent,arrived*(1-phase(9.45,10.4)))


def campus():
    # One shared surface: the join button becomes the hint and then the output.
    room = window(1.45, 3.15, 10.35, 11.95)
    editor = window(2.84, 3.4, 10.18, 10.78)
    hint = window(5.32, 6.55, 8.25, 9.15)
    solved = window(8.55, 9.3, 10.14, 10.94)
    mint = '#9ae7c5'
    colors = [accent, mint]
    top = mix(157, 87, room)
    halo(480, 304, 199, accent, .34)
    panel(480, 300, 510+148*room, 600-2*top, 42-13*room, '#19172b', 1, '#655484')
    label(480-99*room, top+46, 'Live code room', round(38-6*room))
    stroke([(264-78*room,top+91),(696+78*room,top+91)], '#54476c', 2)
    for j, name in enumerate(['Mira', 'Dev']):
        joined = window(1.63, 3.08, 10.5, 11.86)
        x = mix(387+j*186, 668+j*67, smooth(min(1,joined*1.55)))
        y = mix(296, 133, joined**1.65)
        r = 32-6*joined
        disc(x, y, r+3, colors[j], .18)
        disc(x, y, r, colors[j])
        label(x,y-2,name[0],round(31-6*joined),INK)
        disc(x+r*.76,y+r*.72,10,'#19172b',joined)
        disc(x+r*.76,y+r*.72,7,mint,joined)
        label(x,y+52,name,23,MUTED,(1-joined)**5)
    # Matching caret colors indicate who is editing each line.
    label(480,222,'Find the largest number',33,WHITE,editor)
    for j, (code,start,end) in enumerate([('nums = [3, 8, 5]',3.1,4.68),('print(max(nums))',6.49,8.58)]):
        n=round(len(code)*phase(start,end))
        y=291+j*63
        label(211,y,str(j+1),25,MUTED,editor,1)
        label(260,y,code[:n],36,colors[j],editor,1,'lm')
        active=window(start-.17,start+.12,end+.1,end+.45)
        x=262+19.8*n
        stroke([(x,y-19),(x,y+20)],colors[j],3,active)
        disc(x,y-20,5,colors[j],active)
    # Students meet at Join. The second pointer returns for the AI hint.
    cy=398+48*room
    w=287+178*hint+40*solved
    panel(480,cy,w,64,32,accent,1-solved)
    panel(480,cy,w,64,32,mint,solved)
    label(480,cy-3,'Join room',30,INK,1-window(1.44,2.04,10.88,11.56))
    label(480,cy-3,'Ask AI for a hint',27,INK,window(2.04,2.68,5.3,5.85))
    label(480,cy-3,'AI hint   Try max(nums)',31,INK,window(5.86,6.33,8.27,8.72))
    label(480,cy-3,'Output   8',32,INK,window(8.76,9.21,10.19,10.79))
    for sign,color,start in [(-1,accent,.12),(1,mint,.47),(1,mint,4.12)]:
        u=phase(start,start+1.18)
        alpha=window(start,start+.38,start+1.28,start+1.72)
        x=480+sign*mix(260,111,u)
        y=(446 if start>4 else 398)+mix(98,8,u)-24*sin(pi*u)
        tap=phase(start+1.12,start+1.65)
        disc(x,y,8+33*tap,WHITE,.42*alpha*(1-tap))
        pts=[(x,y),(x+sign*13,y+44),(x+sign*22,y+26),(x+sign*44,y+19)]
        draw.polygon([(2*a,2*b) for a,b in pts],rgba(color,alpha))
        stroke(pts+[pts[0]],INK,2,alpha)


def research():
    # Every waveform is sampled on a common axis and contracts into a single node.
    merge = window(3.2, 7.5, 9.65, 11.95)
    prediction = window(7.15, 8.85, 9.85, 11.1)
    for j, (name, model, color) in enumerate(zip(['Text','Image','Video'], ['DeBERTa','VGG16','VGG16'],
                                                  [accent, '#b5afff', '#ffd391'])):
        y = 310+(j-1)*116*(1-merge)
        x = 238+238*merge
        alpha = 1-smooth(merge*1.5)
        panel(x, y, 154, 68, 28, color, .13*alpha)
        label(x, y-2, name, 29, color, alpha)
        label(724, y-2, model, 26, color, alpha)
        points=[]
        for k in range(121):
            u=k/120
            wave=sin(25*u+j*2-TAU*t/2)*cos(9*u+TAU*t/3+j)
            px=mix(330+300*u, 480+68*cos(TAU*u+TAU*t/6+j), merge)
            py=y+mix(44*wave*sin(pi*u), (39+12*j)*sin(TAU*u+TAU*t/6+j), merge)
            points.append((px,py))
        stroke(points,color,4,.93)
        px,py=points[round(60-60*cos(TAU*t/3))]
        halo(px,py,10,color,1)
        disc(px,py,7,color)
    halo(480,310,87,accent,merge)
    disc(480,310,45,INK,smooth(merge*2))
    label(480,308,'SVM',28,WHITE,smooth((merge-.4)/.6))
    label(480,472,'One prediction',34,accent,prediction)
    label(480,514,'Research only',23,MUTED,prediction)


def render(key, tint, paint):
    global draw, t, frame
    y,x=np.mgrid[:600,:960]
    glow=np.exp(-((x-480)**2/135000+(y-300)**2/71000))
    bg=Image.fromarray(np.uint8([24,25,27]+glow[:,:,None]*tint)).resize((1920,1200))
    target=Path('output')/(key+'-preview.mp4')
    target.parent.mkdir(exist_ok=True)
    command=['ffmpeg','-loglevel','error','-y','-f','rawvideo','-pix_fmt','rgb24',
             '-s','960x600','-r',str(FPS),'-i','-','-an','-c:v','libx264','-crf','17',
             '-preset','veryfast','-pix_fmt','yuv420p','-movflags','+faststart',str(target)]
    with subprocess.Popen(command,stdin=subprocess.PIPE) as proc:
        for n in range(FPS*SECONDS):
            t=12*n/(FPS*SECONDS)
            frame=bg.copy()
            draw=ImageDraw.Draw(frame,'RGBA')
            paint()
            frame=frame.resize((960,600), Image.Resampling.BOX)
            if n==round(FPS*(4.9 if key=="campus" else 1.7)): frame.save(ROOT/(key+'.webp'),quality=92)
            proc.stdin.write(frame.tobytes())
    if proc.returncode: raise RuntimeError(key)
    (ROOT/(key+".mp4")).write_bytes(target.read_bytes())



for name, accent, tint, paint in [
    ('zingbite','#ccff84',[38,72,37],food),
    ('campus','#d3b8ff',[65,43,104],campus),
    ('research','#75efdc',[13,72,80],research)]:
    render(name,tint,paint)
