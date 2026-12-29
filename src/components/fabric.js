import { MathUtils } from 'three';

// Paint the repeating print once, then map narrow rows onto the curved fabric.
function printStrip(root, length, logo, school, direction) {
  const texture = document.createElement('canvas');
  texture.width = 60;
  texture.height = length * 2;
  const ctx = texture.getContext('2d');
  const style = getComputedStyle(root);
  ctx.scale(2,2);
  ctx.fillStyle = style.getPropertyValue('--accent');
  ctx.fillRect(0,0,30,length);
  ctx.fillStyle = style.getPropertyValue('--ink');
  ctx.fillRect(1.5,0,27,length);
  for (let i = 0; i < length; i += 2) {
    ctx.fillStyle = '#ffffff14';
    ctx.fillRect(2,i,26,.6);
    ctx.fillStyle = '#ffffff65';
    ctx.fillRect(3,i,.6,1);
    ctx.fillRect(26,i,.6,1);
  }
  // Follow the loop down one strand and back up the other.
  ctx.save();
  ctx.translate(15,length / 2);
  ctx.rotate(direction * Math.PI / 2);
  const pitch = length - 22;
  const parts = school.toUpperCase().split(' ');
  const split = school.startsWith('Narayana') ? 1 : 2;
  const lines = [parts.slice(0,split).join(' '), parts.slice(split).join(' ')];
  ctx.font = 'bold 8px Arial';
  ctx.textAlign = 'center';
  for (const start of [-pitch/2]) {
    const width = pitch * .48;
    if (logo.naturalWidth) {
      const scale = Math.min(width/logo.naturalWidth,18/logo.naturalHeight);
      const w = logo.naturalWidth * scale, h = logo.naturalHeight * scale;
      ctx.fillStyle = style.getPropertyValue('--paper');
      ctx.fillRect(start,-10,width,20);
      ctx.drawImage(logo,start+(width-w)/2,-h/2,w,h);
    }
    ctx.fillStyle = '#fff';
    lines.forEach((line,i) => ctx.fillText(line,start+(pitch+width)/2,i*9-1,pitch-width-4));
  }
  ctx.restore();
  const fold = ctx.createLinearGradient(0,0,0,length);
  for (const [stop,color] of [[0,'#fff8'],[.05,'#fff2'],[.11,'#0006'],[.23,'#0000'],[.84,'#0000'],[1,'#0009']]) {
    fold.addColorStop(stop,color);
  }
  ctx.fillStyle = fold;
  ctx.fillRect(0,0,30,length);
  return texture;
}

export function createFabric(root, loop, length, index, signal) {
  const canvas = root.querySelector('canvas');
  const path = loop.querySelector('path');
  const marks = loop.querySelectorAll('.loop-logo');
  const strips = loop.querySelectorAll('.fold-strip');
  const ctx = canvas.getContext('2d');
  const logo = root.querySelector('img');
  const school = root.querySelector('.strap-name').textContent;
  canvas.width = 400;
  canvas.height = length * 2;
  const prints = new Map();
  function refreshPrints() {
    for (const side of [1,-1]) prints.set(side, printStrip(root,length,logo,school,-side));
  }
  refreshPrints();
  let bend = 0, velocity = 0, roll = 0, spin = 0, previous = 0, time = 0;

  let drop = length, rear = 0, lift = 0;
  function draw() {
    ctx.setTransform(2,0,0,2,200,0);
    ctx.clearRect(-100,0,200,length);
    const phase = time * 1.8 + index * 2;
    for (const side of [1,-1]) {
      const texture = prints.get(side);
      // Match each row to the next one so the printed type follows the curve.
      function center(u) {
        const wave = Math.sin(phase + side * 1.4 - 4 * u);
        return side * (21 - 17*u) + Math.sin(Math.PI*u) * (bend*(1.25-u) + 5*wave + side*4);
      }
      let next = center(0);
      for (let y = 0; y < length; y += 3) {
        const u = y / length;
        const envelope = Math.sin(Math.PI * u);
        const wave = Math.sin(phase + side * 1.4 - 4 * u);
        const x = next;
        next = center((y + 3) / length);
        const tangent = (next - x) / 3;
        const twist = envelope * (roll * Math.cos(3 * u + side) + .5 * wave);
        const width = 30 * Math.cos(twist);
        const slope = .17 * Math.sin(twist);
        ctx.setTransform(2,2*slope,2*tangent,2,200+2*x,2*y);
        ctx.drawImage(texture,0,y*2,60,8,-width/2,0,width,4);
        ctx.fillStyle = twist > 0 ? '#fff' : '#111';
        ctx.globalAlpha = Math.abs(twist) * .24;
        ctx.fillRect(-width/2,0,width,3);
        ctx.globalAlpha = 1;
      }
    }
    // Separate air currents move the two sides of the free return loop.
    const t = time * (1.31 + index * .09) + index * 2.3;
    const drift = rear + 11 * Math.sin(t) + 5 * Math.sin(2.34*t);
    const bottom = drop - lift + 7 * Math.cos(t*1.55);
    const left = drift - 29 + 3 * Math.cos(t*1.8);
    const right = drift + 29 + 3 * Math.sin(t*1.61);
    // The path and its print share the same quadratic fold, y = tilt*x - k*x².
    const twist = .55 * Math.sin(1.65*t) + .24 * roll + rear * .009;
    const tilt = .23 * Math.sin(t*1.4) + .16 * twist;
    const k = .017 + .005 * Math.sin(1.93*t);
    const curve = bottom - 30;
    const rise = k * 400;
    path.setAttribute('d', `M-21 22 C-22 180 ${left} ${curve-130} ${left} ${curve}
      Q${left} ${bottom-16-20*tilt} ${drift-20} ${bottom-rise-20*tilt}
      Q${drift} ${bottom+rise} ${drift+20} ${bottom-rise+20*tilt}
      Q${right} ${bottom-16+20*tilt} ${right} ${curve}
      C${right} ${curve-130} 22 180 21 22`);
    // Use the same SVG distance units as the lettering on the curved path.
    const total = path.getTotalLength();
    marks.forEach((mark, i) => {
      if (i === (marks.length - 1) / 2) {
        mark.setAttribute('transform', `translate(${drift} ${bottom})`);
        strips.forEach((strip, j) => {
          const x = (j / strips.length - .5) * 36;
          const slope = tilt - 2*k*(x + .75);
          const turn = twist + x * .02;
          const width = .7 * Math.cos(turn) / Math.hypot(1,slope);
          const shear = -.45 * slope * width;
          strip.setAttribute('transform',
            `matrix(.6 ${.6*slope} ${shear} ${width} ${x} ${x*(tilt-k*x)})`);
          strip.style.opacity = String(.97 - .22 * Math.abs(Math.sin(turn)));
        });
        return;
      }
      const distance = (.025 + .95 * i / (marks.length - 1)) * total;
      const point = path.getPointAtLength(distance);
      const ahead = path.getPointAtLength(distance + 1);
      const rotation = Math.atan2(ahead.y - point.y, ahead.x - point.x) * 180 / Math.PI;
      mark.setAttribute('transform', 'translate(' + point.x + ' ' + point.y + ') rotate(' + rotation + ')');
    });
  }
  logo.addEventListener('load', () => {
    refreshPrints();
    draw();
  }, { signal });
  return (t, dt, angle, speed, pull, cardHeight, lag, pullUp) => {
    rear = lag;
    lift = pullUp;
    drop = length + cardHeight + 77;
    time = t;
    if (!dt) {
      bend = velocity = roll = spin = 0;
    } else {
      // The clip changes direction before the middle of the ribbon catches up.
      const delta = angle - previous;
      velocity += (-115*bend - 12*velocity - 810*speed + 850*pull) * dt - 460*delta;
      bend = MathUtils.clamp(bend + velocity*dt,-25,25);
      spin += (-84*roll - 8*spin + 30*speed + 46*pull) * dt + 22*delta;
      roll = MathUtils.clamp(roll + spin*dt,-.94,.94);
    }
    previous = angle;
    draw();
  };
}
