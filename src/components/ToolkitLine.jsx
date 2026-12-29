import { useLayoutEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { ArrowLeft, ArrowRight, X, Boxes, BrainCircuit, Cable, Database, DatabaseZap, GitFork, Network, Workflow } from 'lucide-react';
import { skillGroups, coursework } from '../content.js';
import './ToolkitLine.css';

const groups = [
  skillGroups[0],
  skillGroups[1],
  {...skillGroups[2],title:'AI & dev tools'},
  {title:'CS foundations', skills: coursework}
];

const logos = {
  Java:'java', J2EE:'java', Python:'python', HTML:'html-5', CSS:'css-3',
  React:'react', 'Spring Boot':'springboot', Hibernate:'hibernate', MySQL:'mysql-icon',
  ChatGPT:'openai-icon', Codex:'codex', OpenCode:'opencode-icon',
  'Ollama (Nemotron 3 Ultra)':'ollama', 'VS Code':'visual-studio-code',
  Eclipse:'eclipse-icon', 'Google Colab':'googlecolab', Git:'git-icon',
  GitHub:'github-icon', 'OOP through Java':'java'
};
const concepts = {
  SQL:Database, OOP:Boxes, 'REST APIs':Cable, Microservices:Network,
  'Data Structures':GitFork, 'Algorithm Analysis':Workflow, DBMS:DatabaseZap,
  'Artificial Intelligence':BrainCircuit, 'Deep Learning':Network
};

function SkillCard({index}) {
  const group=groups[index];
  return <span className="line-print" data-tone={index%2 ? "lilac" : "lime"}>
    <span className="stack-title">{group.title}</span>
    <span className="print-skills">
      {group.skills.map(skill=>{
        const Icon=concepts[skill];
        return <span className="stack-row" key={skill}>
          <span className="stack-mark" aria-hidden="true">
            {Icon ? <Icon size={16} strokeWidth={1.8}/> : <img src={'/images/skills/'+logos[skill]+'.svg'} alt=""/>}
          </span>
          <span>{skill}</span>
        </span>;
      })}
    </span>
  </span>;
}

export default function ToolkitLine({paused}) {
  const rack = useRef(null);
  const viewer = useRef(null);
  const [opened,setOpened] = useState(0);
  const [first,setFirst] = useState(0);
  const [count,setCount] = useState(4);

  useLayoutEffect(()=>{
    const el=rack.current;
    // Match each peg to the quadratic cord, even while swiping.
    function layout() {
      const width=el.clientWidth;
      const step=el.firstElementChild.getBoundingClientRect().width;
      if(!step || !width) return;
      const left=el.scrollLeft;
      const visible=Math.round(width/step);
      for(const [i,item] of Array.from(el.children).entries()) {
        const t=Math.min(1,Math.max(0,((i+.5)*step-left)/width));
        item.style.setProperty('--drop',4*t*(1-t));
      }
      setCount(visible);
      setFirst(Math.max(0,Math.min(groups.length-visible,Math.round(left/step))));
    }
    const observer=new ResizeObserver(layout);
    observer.observe(el);
    el.addEventListener('scroll',layout,{passive:true});
    layout();
    return ()=>{observer.disconnect();el.removeEventListener('scroll',layout);};
  },[]);

  function navigate(delta) {
    const el=rack.current;
    const last=groups.length-count;
    const index=delta>0 ? (first===last ? 0 : Math.min(last,first+count))
      : (first===0 ? last : Math.max(0,first-count));
    el.scrollTo({left:index*el.clientWidth/count,behavior:paused?'instant':'smooth'});
  }

  return <div className="tool-line" data-still={paused}>
    <div className="line-stage">
      <svg className="line-string" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 0 Q50 200 100 0" stroke="#88582f" strokeWidth="3.4"/>
        <path d="M0 0 Q50 200 100 0" stroke="#ebc88a" strokeWidth="1.7" strokeDasharray="3 1"/>
      </svg>
      <img className="line-avatar" src="/images/toolkit-knot.webp" alt="Sreenivasulu tying the line of skill cards" loading="lazy"/>
      <div className="line-prints" ref={rack} role="group" aria-label="Toolkit skill cards">
        {groups.map((group,i)=>
          <button key={group.title} className="line-slot" aria-label={group.title + ": " + group.skills.join(", ")} aria-haspopup="dialog"
            onClick={()=>{setOpened(i);viewer.current.showModal();}}
            style={{'--tilt':[-3,2,-2,3][i]+'deg','--delay':-i*1.4+'s'}}>
            <span className="line-swing">
              <SkillCard index={i}/>
              <span className="line-peg"/>
            </span>
          </button>
        )}
      </div>
    </div>
    {count<groups.length && <div className="line-nav">
      <button aria-label="Previous skill group" onClick={()=>navigate(-1)}><ArrowLeft size={19}/></button>
      <span aria-live="polite">{first+1}{count>1 && '–'+(first+count)} / {groups.length}</span>
      <button aria-label="Next skill group" onClick={()=>navigate(1)}><ArrowRight size={19}/></button>
    </div>}
    <dialog className="print-view" ref={viewer} aria-label={groups[opened].title} onClick={event=>{if(event.target===viewer.current)viewer.current.close();}}>
      <motion.div key={opened} initial={paused?false:{scale:.96}} animate={{scale:1}}>
        <SkillCard index={opened}/>
        <button aria-label="Close skill card" onClick={()=>viewer.current.close()}><X size={20}/></button>
      </motion.div>
    </dialog>
  </div>;
}
