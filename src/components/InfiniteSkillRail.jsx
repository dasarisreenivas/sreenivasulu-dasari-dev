import { useLayoutEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import SkillItem from './SkillItem';

export default function InfiniteSkillRail({ items, label, direction='left', speed=55,
  gap=20, hoverSpeed=.18, enableEdgeFade=true, enableDrag=true,
  enableScrollVelocity=true, enableHoverEffect=true, active=true, paused=false }) {
  const track = useRef(null);
  const phase = useRef(0);
  const [copies,setCopies] = useState(2);

  useLayoutEffect(()=>{
    const el = track.current;
    const group = el.firstElementChild;
    const viewport = el.parentElement;
    const sign = direction === 'left' ? -1 : 1;
    const mobile = matchMedia('(max-width:650px)');
    const fine = matchMedia('(hover:hover) and (pointer:fine)');
    let width, drag, momentum=0, velocity=0, lastY=window.scrollY;
    function move(dx) {
      if (!width) return;
      phase.current = ((phase.current + dx/width) % 1 + 1) % 1;
      el.style.transform = `translate3d(${(phase.current-1)*width}px,0,0)`;
    }
    function measure() {
      width = group.getBoundingClientRect().width;
      if (!width) return;
      setCopies(Math.ceil(viewport.clientWidth/width)+2);
      move(0);
    }
    const resize = new ResizeObserver(measure);
    resize.observe(group);
    resize.observe(viewport);
    measure();
    function down(e) {
      if (!e.isPrimary || e.button !== 0) return;
      viewport.setPointerCapture(e.pointerId);
      drag = {x:e.clientX, time:e.timeStamp};
      momentum = 0;
    }
    function slide(e) {
      if (!drag || !e.isPrimary) return;
      const dx = e.clientX-drag.x;
      move(dx);
      momentum = gsap.utils.clamp(-1200,1200,dx*1000/Math.max(8,e.timeStamp-drag.time));
      drag = {x:e.clientX, time:e.timeStamp};
    }
    function release(e) {
      if (!drag) return;
      if (paused || e.type==='pointercancel' || e.timeStamp-drag.time>90) momentum=0;
      drag=null;
    }
    const listeners = {pointerdown:down,pointermove:slide,pointerup:release,pointercancel:release,lostpointercapture:release};
    if (enableDrag) for (const [event,fn] of Object.entries(listeners)) viewport.addEventListener(event,fn);

    // All rails share GSAP's single frame ticker.
    function tick(_,ms) {
      const dt = Math.min(.064,ms/1000);
      const y = window.scrollY;
      const boost = enableScrollVelocity ? Math.min(180,.12*Math.abs(y-lastY)/Math.max(.001,dt)) : 0;
      lastY=y;
      if (drag) return;
      const hover = enableHoverEffect && fine.matches && el.querySelector('.skill-chip:hover');
      const target = (mobile.matches ? .75 : 1)*(hover ? speed*hoverSpeed : speed+boost);
      velocity += (target-velocity)*(1-Math.exp(-5*dt));
      move((sign*velocity+momentum)*dt);
      momentum *= Math.exp(-5*dt);
    }
    velocity = speed*(mobile.matches ? .75 : 1);
    if (active && !paused) gsap.ticker.add(tick);
    return ()=>{
      gsap.ticker.remove(tick);
      resize.disconnect();
      for (const [event,fn] of Object.entries(listeners)) viewport.removeEventListener(event,fn);
    };
  },[active,paused,direction,speed,hoverSpeed,enableScrollVelocity,enableHoverEffect,enableDrag]);

  return <div className="skill-rail" data-fade={enableEdgeFade} data-hover={enableHoverEffect}
    data-drag={enableDrag} style={{'--gap':gap+'px'}}>
    <div className="skill-track" ref={track}>
      {Array.from({length:copies},(_,i)=><ul key={i} aria-label={label} aria-hidden={i>0}>
        {items.map(item=><SkillItem key={item[0]} item={item}/>)}
      </ul>)}
    </div>
  </div>;
}
