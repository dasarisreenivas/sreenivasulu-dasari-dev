import { resolveContacts } from './badgeContacts.js';
import { createFabric } from './fabric.js';
import { Group, OrthographicCamera, Scene, MathUtils, Vector3 } from 'three';
import { CSS3DObject, CSS3DRenderer } from 'three/addons/renderers/CSS3DRenderer.js';

const { clamp } = MathUtils;

function createBadge(element, index, scene) {
  const loop = element.querySelector('.id-return');
  const anchor = new Group();
  const clip = new Group();
  const joint = new Vector3();
  const ribbon = new CSS3DObject(element.querySelector('.id-strap'));
  const card = new CSS3DObject(element.querySelector('.id-sleeve'));
  anchor.add(clip);
  scene.add(ribbon);
  ribbon.matrixAutoUpdate = false;
  clip.add(card);
  scene.add(anchor);
  const face = card.element;
  const events = new AbortController();
  const on = (name, callback) => face.addEventListener(name, callback, { signal: events.signal });
  let recoil = 0, maxTilt, rear = 0, rearSpeed = 0, lift = 0, liftSpeed = 0;
  let drag, homeX, homeY, railHeight, rotation = 0, spin = 0;
  const length = index === 1 ? 134 : 116;
  const body = { index, x:0, y:0, vx:0, vy:0, hw:0, hh:0 };
  ribbon.element.style.height = length + 'px';

  const fabric = createFabric(ribbon.element, loop, length, index, events.signal);

  function startDrag(e) {
    if (e.button !== 0 || drag) return;
    face.setPointerCapture(e.pointerId);
    drag = { id:e.pointerId, dx:body.x-e.clientX, dy:body.y-e.clientY, x:body.x, y:body.y, pointerX:e.clientX };
    recoil = 0;
  }
  on('pointermove', e => {
    if (drag?.id !== e.pointerId) return;
    drag.x = e.clientX + drag.dx;
    drag.y = e.clientY + drag.dy;
    drag.pointerX = e.clientX;
  });
  function release(e) {
    if (drag?.id === e.pointerId) drag = null;
  }
  for (const event of ['lostpointercapture','pointerup','pointercancel']) on(event, release);
  on('keydown', e => {
    const nudge = { ArrowLeft:[-480,0], ArrowRight:[480,0], ArrowUp:[0,-480], ArrowDown:[0,480] }[e.key];
    if (!drag && nudge) {
      e.preventDefault();
      [body.vx,body.vy] = nudge;
    }
  });

  return Object.assign(body, {
    face, startDrag, crimp:face.querySelector('.strap-crimp'),
    getPointerX() { return drag?.pointerX; },
    shiftDrag(distance) {
      drag.dx += distance;
      drag.x += distance;
    },
    impact(x,y,torque) {
      // Briefly let the struck sleeve recoil away from the pointer.
      if (drag) {
        recoil = clamp(Math.abs(x)/6000,.045,.14);
        drag.dx += body.x - drag.x;
        drag.x = body.x;
      }
      rearSpeed -= x*.26;
      liftSpeed += Math.abs(x)*.14;
      body.vx += x;
      body.vy += y;
      spin = clamp(spin + torque + x/420,-4,4);
    },
    layout(width, railWidth, mobile) {
      body.halfRail = railWidth / 2;
      face.style.width = Math.min(316, width * (mobile ? .91 : .8)) + 'px';
      body.hw = face.offsetWidth / 2;
      body.hh = face.offsetHeight / 2;
      // Reserve space for tilted corners even at the narrowest breakpoint.
      maxTilt = Math.min(.34, Math.max(0,(width/2-body.hw-4)/body.hh));
      rotation = clamp(rotation,-maxTilt,maxTilt);
      homeX = (index - 1) * width;
      homeY = length + 28 + body.hh;
      body.x = homeX;
      body.y = homeY;
      const height = length + 2*body.hh + 106;
      loop.setAttribute('viewBox', '-100 0 200 ' + height);
      return height;
    },
    position(height) { railHeight = height; },
    update(t, dt) {
      const wind = 12*Math.sin(t*1.45-index*.72) + 5*Math.sin(t*2.3+index);
      // The pointer is a stiff spring so impacts produce recoil even while held.
      const tx = drag ? drag.x : homeX + wind;
      const ty = drag ? drag.y : homeY - Math.min(65,(body.x-homeX)**2 / 950);
      recoil = Math.max(0,recoil-dt);
      if (drag && recoil > 0) body.vx *= Math.exp(-12*dt);
      else body.vx += ((tx-body.x)*(drag ? 1100 : 17) - body.vx*(drag ? 56 : 2.6))*dt;
      body.vy += ((ty-body.y)*(drag ? 1100 : 45) - body.vy*(drag ? 56 : 6))*dt;
      body.vx = clamp(body.vx,-2200,2200);
      body.vy = clamp(body.vy,-1600,1600);
      body.x += body.vx*dt;
      body.y += body.vy*dt;
      const lean = clamp((body.x-homeX)/540 - body.vx/4200,-.22,.22);
      spin += (48*(lean-rotation) - 5*spin)*dt;
      rotation = clamp(rotation+spin*dt,-maxTilt,maxTilt);
      const sin = Math.abs(Math.sin(rotation)), cos = Math.cos(rotation);
      body.extent = body.hw*cos + body.hh*sin + 2;
      const margin = body.hh*cos+body.hw*sin;
      if (body.y<margin+46 || body.y>railHeight-margin-4) {
        body.y = clamp(body.y,margin+29,railHeight-margin-4);
        body.vy *= drag ? 0 : -.38;
      }
    },
    follow(dt) {
      // The loose return lags behind the clip and keeps swinging after impact.
      const lag = clamp((homeX-body.x)*.2 - body.vx*.045,-44,44);
      rearSpeed += (34*(lag-rear) - 4.5*rearSpeed)*dt;
      rear = clamp(rear+rearSpeed*dt,-56,56);
      const pull = clamp((body.y-homeY)*.2 + body.vy*.02,-15,32);
      liftSpeed += (45*(pull-lift) - 6*liftSpeed)*dt;
      lift = clamp(lift+liftSpeed*dt,-12,42);
    },
    pose(t, dt) {
      const twist = .105*Math.sin(t*1.1+index*2) + clamp(body.vx/4000,-.25,.25);

      anchor.position.x = body.x;
      anchor.position.y = railHeight/2 - body.y;
      clip.rotation.set(.035*Math.sin(t+index),twist,rotation);
      // Allow the loop to slide along the rod rather than stretching across the page.
      // Project the rigid clamp's center through the same rotation as the sleeve.
      joint.set(0,body.hh+20,0).applyQuaternion(clip.quaternion);
      const pinX = body.x + joint.x;
      const pinY = body.y - joint.y;
      const slack = Math.max(2,pinY-12);
      const dx = clamp(pinX-homeX,-slack*.85,slack*.85);
      const rodX = pinX-dx;
      loop.style.transform = 'translateX(' + (rodX-homeX) + 'px)';
      const sx = dx/length, sy = slack/length;
      ribbon.matrix.set(
        1,-sx,0,rodX+sx*length/2,
        0,sy,0,railHeight/2-12-sy*length/2,
        0,0,1,-100,
        0,0,0,1
      );
      ribbon.matrixWorldNeedsUpdate = true;
      fabric(t,dt,Math.atan(sx),body.vx/600,clamp((homeY-body.y)/85,-1,1),2*body.hh,rear,lift);
      face.style.setProperty('--shine',String(.5+twist*1.6));
    },
    reset() {
      drag = null;
      body.x = homeX;
      body.y = homeY;
      body.vx = body.vy = rotation = spin = anchor.position.z = 0;
      this.pose(0,0);
      clip.rotation.set(0,0,0);
    },
    dispose() {
      events.abort();
      element.append(ribbon.element, face);
    }
  });
}

export function mountBadges(rail) {
  const scene = new Scene();
  const camera = new OrthographicCamera(-1,1,1,-1,1,2000);
  camera.position.z = 900;
  const renderer = new CSS3DRenderer();
  renderer.domElement.className = 'id-stage';
  renderer.domElement.style.overflow = 'visible';
  const bays = rail.querySelectorAll('.id-bay');
  const badges = Array.from(bays, (el,i) => createBadge(el,i,scene));
  rail.append(renderer.domElement);
  const mobile = matchMedia('(max-width:950px)');
  const viewport = rail.parentElement;
  const gestures = new AbortController();
  let swipe, settleTimer;
  function centerCard(direction = 0, left = viewport.scrollLeft) {
    const step = (viewport.scrollWidth - viewport.clientWidth) / (badges.length - 1);
    if (!mobile.matches || !step) return;
    const target = clamp(Math.round(left / step) + direction, 0, badges.length - 1) * step;
    if (Math.abs(target - viewport.scrollLeft) > 1) {
      viewport.scrollTo({left:target,behavior:rail.dataset.paused === 'true' ? 'instant' : 'smooth'});
    }
  }
  function grab(event) {
    if (event.button !== 0 || !event.isPrimary) return;
    if (mobile.matches) {
      const handle = badges.find(b => b.crimp.contains(event.target));
      if (handle && rail.dataset.paused !== 'true') return handle.startDrag(event);
      clearTimeout(settleTimer);
      swipe = { id:event.pointerId, start:event.clientX, y:event.clientY, left:viewport.scrollLeft };
      return;
    }
    if (rail.dataset.paused === 'true') return;
    const hit = badges.find(b => b.face.contains(event.target));
    if (hit) return hit.startDrag(event);
    // A drag on the rod, a loop or the space between cards picks the nearest ID.
    const x = event.clientX - rail.getBoundingClientRect().left - rail.clientWidth / 2;
    const nearest = badges.reduce((a,b) => Math.abs(x - a.x) < Math.abs(x - b.x) ? a : b);
    nearest.startDrag(event);
  }
  const options = {signal:gestures.signal};
  rail.addEventListener('pointerdown', grab, options);
  rail.addEventListener('pointermove', e => {
    if (swipe?.id !== e.pointerId) return;
    const dx = swipe.start - e.clientX;
    if (!swipe.active) {
      const dy = Math.abs(e.clientY - swipe.y);
      if (Math.max(Math.abs(dx),dy) < 6) return;
      if (dy >= Math.abs(dx)) {
        swipe = null;
        return;
      }
      swipe.active = true;
      rail.setPointerCapture(e.pointerId);
    }
    viewport.scrollTo({left:swipe.left + dx, behavior:'instant'});
  }, options);
  function finishSwipe(e) {
    if (swipe?.id !== e.pointerId) return;
    const distance = swipe.start - e.clientX;
    const direction = e.type === 'pointerup' && Math.abs(distance) > 32 ? Math.sign(distance) : 0;
    if (swipe.active) centerCard(direction,swipe.left);
    swipe = null;
  }
  for (const type of ['pointerup','pointercancel']) {
    window.addEventListener(type, finishSwipe, options);
  }
  // Trackpads and keyboard focus can also scroll the viewport.
  viewport.addEventListener('scroll', () => {
    clearTimeout(settleTimer);
    if (!swipe && mobile.matches) settleTimer = setTimeout(() => {
      if (!swipe && !viewport.hasAttribute('data-dragging')) centerCard();
    }, 160);
  }, options);
  const contacts = new Set();
  function panDuringDrag(dt) {
    const held = mobile.matches && badges.find(b => b.getPointerX() != null);
    if (!held) {
      viewport.removeAttribute('data-dragging');
      return;
    }
    viewport.dataset.dragging = 'true';
    const {left,right} = viewport.getBoundingClientRect();
    const x = held.getPointerX();
    const speed = clamp(x - clamp(x,left+52,right-52),-52,52) * 10;
    if (!speed) return;
    const before = viewport.scrollLeft;
    viewport.scrollBy({left:speed*dt,behavior:'instant'});
    held.shiftDrag(viewport.scrollLeft-before);
  }
  let frame, last, time = 0;
  function layout() {
    contacts.clear();
    const width = rail.clientWidth;
    const pitch = bays[0].getBoundingClientRect().width;
    const height = Math.max(...badges.map(b => b.layout(pitch,width,mobile.matches)));
    badges.forEach(b => { b.position(height); b.pose(time,0); });
    renderer.setSize(width,height);
    Object.assign(camera,{left:-width/2,right:width/2,top:height/2,bottom:-height/2});
    camera.updateProjectionMatrix();
    renderer.render(scene,camera);
  }
  function tick(now) {
    const dt = clamp((now-last)/1000,0,.05);
    last = now;
    panDuringDrag(dt);
    const steps = Math.max(1, Math.ceil(dt*120));
    for (let step=0; step<steps; step++) {
      time += dt/steps;
      badges.forEach(b => b.update(time,dt/steps));
      resolveContacts(badges,contacts);
      badges.forEach(b => b.follow(dt/steps));
    }
    badges.forEach(b => b.pose(time,dt));
    renderer.render(scene,camera);
    frame = requestAnimationFrame(tick);
  }
  renderer.render(scene,camera);
  layout();
  const observer = new ResizeObserver(layout);
  observer.observe(rail);
  rail.querySelectorAll('.id-sleeve').forEach(el => observer.observe(el));
  return {
    playback(visible, paused) {
      cancelAnimationFrame(frame);
      viewport.removeAttribute('data-dragging');
      if (paused) {
        contacts.clear();
        badges.forEach(b => b.reset());
        renderer.render(scene,camera);
      } else if (visible) {
        last = performance.now();
        frame = requestAnimationFrame(tick);
      }
    },
    dispose() {
      cancelAnimationFrame(frame);
      observer.disconnect();
      gestures.abort();
      clearTimeout(settleTimer);
      badges.forEach(b => b.dispose());
      renderer.domElement.remove();
    }
  };
}
