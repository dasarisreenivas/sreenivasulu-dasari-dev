import { useLayoutEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import InfiniteSkillRail from './InfiniteSkillRail';
import { rails } from './skillsData';
import './SkillsSection.css';

gsap.registerPlugin(ScrollTrigger);

export default function SkillsSection({ paused, children }) {
  const root = useRef(null);
  const [visible, setVisible] = useState(false);
  useLayoutEffect(() => {
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting));
    observer.observe(root.current);
    return () => observer.disconnect();
  }, []);
  useLayoutEffect(() => {
    if (paused) return;
    const ctx = gsap.context(() => {
      gsap.timeline({scrollTrigger:{trigger:root.current, start:'top 96%', once:true},
        defaults:{duration:.9, ease:'power3.out', stagger:.12}})
        .from('.skill-rail',{x:i=>i%2 ? -48 : 48, y:30, opacity:0, filter:'blur(6px)', clearProps:'filter,transform'},.12);
    },root);
    return () => ctx.revert();
  },[paused]);
  return <section id="toolkit" className="skills-section" ref={root} aria-labelledby="skills-title">
    <div className="wrap section-heading skills-heading">
      <div id="skills-title">{children}</div>
    </div>
    {rails.map((rail,i)=><InfiniteSkillRail key={rail.label} {...rail}
      direction={i%2 ? 'right' : 'left'} active={visible} paused={paused}/>)}
  </section>;
}
