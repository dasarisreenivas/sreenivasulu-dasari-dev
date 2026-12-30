import ToolkitLine from './components/ToolkitLine.jsx';
import Milestones from './components/Milestones.jsx';
import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { animate, motion, MotionConfig, useInView, useMotionValue, useReducedMotion, useTransform } from 'motion/react';
import { Radio, CodeXml, BookOpen, Github, Linkedin, Mail, Download, Copy, Check, X, Code2, Sparkles, GraduationCap, Phone, Pause, Play, Plus, Heart, FileText } from 'lucide-react';
import SpotlightCard from './components/reactbits/SpotlightCard.jsx';
import Magnet from './components/reactbits/Magnet.jsx';
import Hero from './components/Hero.jsx';
import FloatingWords from './components/FloatingWords.jsx';
import HelixScroll from './components/HelixScroll.jsx';
import ProjectReel from './components/ProjectReel.jsx';
import './components/ProjectVisual.css';
import Navigation from './components/Navigation.jsx';
import { profile, projects, education, filterProjects } from './content.js';
import { mountBadges } from './components/badges.js';
import './styles.css';


// Code 39, numeric subset. Encode only the public attendance years.
const bars = {
  '*': 'nwnnwnwnn', 0:'nnnwwnwnn', 1:'wnnwnnnnw', 2:'nnwwnnnnw',
  3:'wnwwnnnnn', 4:'nnnwwnnnw', 5:'wnnwwnnnn', 6:'nnwwwnnnn',
  7:'nnnwnnwnw', 8:'wnnwnnwnn', 9:'nnwwnnwnn'
};

function AttendanceBarcode({ date }) {
  const years = date.match(/\d{4}/g).join('');
  let x = 10;
  let path = '';
  for (const digit of '*' + years + '*') {
    [...bars[digit]].forEach((size, i) => {
      const width = size === 'w' ? 3 : 1;
      if (i % 2 === 0) path += `M${x} 0h${width}v24h-${width}Z`;
      x += width;
    });
    x++;
  }
  return <svg aria-hidden="true" className="id-bars" viewBox={`0 0 ${x + 10} 24`} preserveAspectRatio="none"><path d={path}/></svg>;
}

function EducationRail({ paused }) {
  const rail = useRef(null);
  const visible = useInView(rail);
  const scene = useRef(null);
  React.useLayoutEffect(() => {
    scene.current = mountBadges(rail.current);
    return () => scene.current.dispose();
  }, []);
  useEffect(() => scene.current.playback(visible, paused), [visible, paused]);
  function stepCard(event) {
    if (event.target !== event.currentTarget || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
    const viewport = event.currentTarget;
    const step = (viewport.scrollWidth - viewport.clientWidth) / (education.length - 1);
    if (!step) return;
    event.preventDefault();
    const current = Math.round(viewport.scrollLeft / step);
    const next = current + (event.key === 'ArrowRight' ? 1 : -1);
    viewport.scrollTo({ left: next * step, behavior: paused ? 'instant' : 'smooth' });
  }
  return <>
    <div className="id-window" role="region" aria-label="Education cards" tabIndex={0} onKeyDown={stepCard}><div ref={rail} className="id-rail" data-paused={paused}>
    {education.map(entry => (
      <div key={entry.school} className="id-bay">
          <svg className={`id-return badge-${entry.brand}`} aria-hidden="true">
            <path id={`loop-${entry.brand}`}/>
            <use href={`#loop-${entry.brand}`}/>
            <defs>
              <g id={`print-${entry.brand}`} fill="var(--paper)" stroke="none">
                <rect width="60" height="20" rx="1"/>
                <image href={entry.logo} x="1" y="1" width="58" height="18"/>
              </g>
            </defs>
            {Array.from({ length: 9 }, (_, i) => (
              <React.Fragment key={i}>
                <g className="loop-logo">
                  {i === 4 ? Array.from({ length: 24 }, (_, strip) => (
                    <g key={strip} className="fold-strip">
                      <svg width="2.7" height="20" y="-10" overflow="hidden"
                        viewBox={`${strip * 2.5} 0 2.7 20`}>
                        <use href={`#print-${entry.brand}`}/>
                      </svg>
                    </g>
                  )) : <use href={`#print-${entry.brand}`} x="-30" y="-10"/>}
                </g>
                {i < 8 && <text>
                  <textPath href={`#loop-${entry.brand}`} startOffset={`${2.5 + (i + .5) * 95 / 8}%`}
                    textAnchor="middle" textLength="69" lengthAdjust="spacingAndGlyphs">
                    {entry.school.toUpperCase()}
                  </textPath>
                </text>}
              </React.Fragment>
            ))}
            <use className="loop-weave" href={`#loop-${entry.brand}`}/>
          </svg>
          <div className={`id-strap badge-${entry.brand}`} aria-hidden="true">
            <span className="strap-logo"><img src={entry.logo} alt="" /></span>
            <span className="strap-name">{entry.school}</span>
            <canvas/>
          </div>
          <article tabIndex={paused ? -1 : 0} aria-label={entry.school} className={`id-sleeve badge-${entry.brand}`}>
            <div className="id-hardware" aria-hidden="true"><i className="strap-crimp"/></div>
            <div className="id-print">
              <header>
                <img className="id-logo" src={entry.logo} alt="" />
                <h4>{entry.school}</h4><p>{entry.location}</p>
              </header>
              <div className="id-band">Student Identity Card</div>
              <div className="id-owner">
                <img draggable={false} loading="lazy" src="/images/sreenivasulu-dasari-cutout.png" alt="" />
                <div>
                  <small>Name</small><strong>{profile.name}</strong>
                  <small>Batch</small><span>{entry.date.match(/\d{4}/g).join(' – ')}</span>
                </div>
              </div>
              <p className="id-course"><small>Programme</small>{entry.qualification}</p>
              <footer>
                <div><small>Study period</small><p>{entry.date}</p></div>
                <div><b>{entry.grade}</b><small>{entry.gradeLabel}</small></div>
              </footer>
              <AttendanceBarcode date={entry.date}/>
            </div>
          </article>
      </div>
    ))}
    </div></div>
  </>;
}


function Reveal({ children, className = '', delay = 0, paused }) {
  return <motion.div className={className} initial={paused ? false : { opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.08 }} transition={{ duration: paused ? 0 : 0.55, delay, ease: [0.22, 1, 0.36, 1] }}>{children}</motion.div>;
}

const disciplines = ['Full stack development', 'Artificial intelligence', 'Creative problem solving', 'Continuous learning'];

function DisciplineStrip({ paused }) {
  const ribbon = useRef(null);
  const visible = useInView(ribbon);
  const travel = useRef(0);

  useEffect(() => {
    if (paused || !visible) return;
    const root = ribbon.current;
    const track = root.firstElementChild;
    const copy = track.firstElementChild;
    const fine = matchMedia('(hover: hover) and (pointer: fine)');
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    let width, period, frame;
    let last = performance.now(), previousY = window.scrollY, speed = 1;
    function measure() {
      width = copy.getBoundingClientRect().width;
      period = parseFloat(getComputedStyle(root).getPropertyValue('--edge-period'));
    }
    const observer = new ResizeObserver(measure);
    observer.observe(copy);
    observer.observe(root);
    measure();
    function tick(now) {
      const dt = Math.min(64, Math.max(0, now - last));
      last = now;
      const y = window.scrollY;
      const velocity = Math.abs(y - previousY) / Math.max(dt, 1);
      previousY = y;
      const hover = fine.matches && root.matches(':hover');
      const target = hover ? .22 : 1 + Math.min(2.5, velocity * 1.6);
      speed += (target - speed) * (1 - Math.exp(-dt / 210));
      // Wrap independently so a text loop never resets the stitch phase.
      travel.current += width * dt * speed / 20000;
      track.style.transform = `translate3d(${-(travel.current % width)}px,0,0)`;
      root.style.setProperty('--edge-offset', `${-(travel.current * .6 % period)}px`);
      frame = requestAnimationFrame(tick);
    }
    function syncMotion() {
      cancelAnimationFrame(frame);
      if (reduced.matches) return;
      last = performance.now();
      previousY = window.scrollY;
      frame = requestAnimationFrame(tick);
    }
    reduced.addEventListener('change', syncMotion);
    syncMotion();
    return () => {
      reduced.removeEventListener('change', syncMotion);
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [paused, visible]);

  return <div ref={ribbon} className="discipline-strip" aria-hidden="true">
    <div className="discipline-track">
      {[0, 1].map(copy => <div key={copy} className="discipline-inner">
        {disciplines.map(name => <React.Fragment key={name}><span>{name}</span>
          <svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.5">
            <path d="M10 0v20M0 10h20M3 3l14 14M3 17L17 3"/>
          </svg>
        </React.Fragment>)}
      </div>)}
    </div>
  </div>;
}

function Magnify({ children }) {
  return children.split(/(\s+)/).map((word, index) =>
    index % 2 ? word : <span className="about-word" key={index}>{word}</span>
  );
}

function SectionTitle({ firstLine, lead, accent, paused }) {
  return <h2 className="section-title">
    {firstLine && <><Magnify>{firstLine}</Magnify><br/></>}
    <Magnify>{lead}</Magnify>{' '}
    <motion.span className="serif-word"
      initial={paused ? false : { clipPath: 'inset(-12% 105% -15% -5%)' }}
      whileInView={{ clipPath: 'inset(-25% -18% -25% -18%)' }}
      viewport={{ once: true }}
      transition={{ duration: paused ? 0 : .85, delay: paused ? 0 : .2, ease: [.23,1,.32,1] }}>
      <Magnify>{accent}</Magnify>
    </motion.span>
  </h2>;
}

function AboutCharacter({ paused }) {
  const desk = useRef(null);
  const visible = useInView(desk, { amount: .1 });
  return <figure ref={desk} className="about-desk" data-playing={visible && !paused}>
    <div className="about-character" aria-hidden="true">
      <img src="/images/about-developer.webp" loading="lazy" alt=""/>
    </div>
    <figcaption><Magnify>A builder’s mindset.</Magnify><br/><Magnify>A learner’s perspective.</Magnify></figcaption>
  </figure>;
}

function OrigamiFlap({ unfold, corner, ratio }) {
  const firstPair = corner === 'top-left' || corner === 'bottom-right';
  const start = firstPair ? 0.06 : 0.2;
  const end = firstPair ? 0.68 : 0.82;
  const angle = useTransform(unfold, [start, end], [corner.startsWith('top') ? -176 : 176, 0]);
  const transform = useTransform(angle, value => `rotate3d(1, ${firstPair ? -ratio : ratio}, 0, ${value}deg)`);
  const backgroundColor = useTransform(unfold, [start, (start + end) / 2, end], ['#b6a6ce', '#68616f', '#24252b']);
  return <motion.div className={`origami-flap origami-${corner}`} style={{ transform }}>
    <motion.span className="origami-face" style={{ backgroundColor }}/>
  </motion.div>;
}

function ProjectHighlight({ project }) {
  const Icon = { zingbite: Radio, campus: CodeXml, research: BookOpen }[project.id];
  return <p className="project-highlight">
    <Icon size={18} aria-hidden="true" />
    {project.highlight}
  </p>;
}

function ProjectDialog({ project, onClose, paused }) {
  const ref = useRef(null);
  const closeButton = useRef(null);
  const [closing, setClosing] = useState(false);
  const [ratio, setRatio] = useState(1);
  const unfold = useMotionValue(paused ? 1 : 0);
  const scale = useTransform(unfold, [0, 0.15, 0.82, 1], [0.22, 0.5, 0.97, 1]);
  const rotateZ = useTransform(unfold, [0, 0.82, 1], [-14, -1, 0]);
  const rotateX = useTransform(unfold, [0, 1], [16, 0]);
  const opacity = useTransform(unfold, [0, 0.07, 1], [0, 1, 1]);
  const contentOpacity = useTransform(unfold, [0.78, 0.98], [0, 1]);
  const paperOpacity = useTransform(unfold, [0, 0.86, 1], [1, 1, 0]);
  useEffect(() => {
    ref.current.showModal();
    const observer = new ResizeObserver(() => {
      setRatio(ref.current.clientHeight / ref.current.clientWidth);
    });
    observer.observe(ref.current);
    const root = document.documentElement;
    const previousRootOverflow = root.style.overflow;
    const previousBodyOverflow = document.body.style.overflow;
    const previousPadding = document.body.style.paddingRight;
    const scrollbarWidth = window.innerWidth - root.clientWidth;
    document.body.style.paddingRight = `${parseFloat(getComputedStyle(document.body).paddingRight) + scrollbarWidth}px`;
    root.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';
    return () => {
      observer.disconnect();
      root.style.overflow = previousRootOverflow;
      document.body.style.overflow = previousBodyOverflow;
      document.body.style.paddingRight = previousPadding;
    };
  }, [project]);
  useEffect(() => {
    function finish() {
      if (closing) ref.current?.close();
      else if (document.activeElement === ref.current || document.activeElement?.classList.contains('dialog-scroll')) {
        closeButton.current?.focus({ preventScroll: true });
      }
    }
    if (paused) { unfold.set(1); finish(); return; }
    const animation = animate(unfold, closing ? 0 : 1, {
      duration: closing ? 0.95 : 1.15,
      ease: [0.3, 0, 0.2, 1],
      onComplete: finish,
    });
    return () => animation.stop();
  }, [closing, paused, unfold]);
  function requestClose() {
    if (paused) ref.current.close();
    else setClosing(true);
  }
  return <motion.dialog
    ref={ref}
    className="project-dialog"
    aria-labelledby="project-dialog-title"
    data-closing={closing}
    data-static={paused}
    style={{ scale, rotateZ, rotateX, opacity, transformPerspective: 1800 }}
    onCancel={event => { event.preventDefault(); requestClose(); }}
    onClose={onClose}
    onClick={event => { if (event.target === event.currentTarget) requestClose(); }}
  >
    <motion.div className="dialog-scroll" style={{ opacity: contentOpacity }}>
    <div className="dialog-body">
      <div className="dialog-top"><span className="eyebrow">{project.category} / {project.date}</span><button ref={closeButton} autoFocus className="icon-button" aria-label="Close project details" onClick={requestClose}><X size={21}/></button></div>
      <h2 id="project-dialog-title">{project.fullName || project.name}</h2>
      <p className="dialog-lead">{project.overview}</p>
      <div className="dialog-visual"><ProjectReel kind={project.id} paused={paused}/></div>
      {project.details.map(([title, body]) => <section className="project-detail" key={title}><h3>{title}</h3><p>{body}</p></section>)}
      <div className="tags dialog-tags">{project.stack.map(tag => <span key={tag}>{tag}</span>)}</div>
      {project.note && <p className="research-note">{project.note}</p>}
      <a className="button button-lime" href={project.github} target="_blank" rel="noreferrer"><Github size={18}/> Explore the source</a>
    </div>
    </motion.div>
    <motion.div className="origami-paper" aria-hidden="true" style={{ opacity: paperOpacity }}>
      <span className="origami-center"/>
      {['top-left', 'bottom-right', 'top-right', 'bottom-left'].map(corner => <OrigamiFlap key={corner} unfold={unfold} corner={corner} ratio={ratio}/>)}
    </motion.div>
  </motion.dialog>;
}

// Smooth discrete mouse-wheel steps without taking over touch, trackpads,
// horizontal card swipes or scrolling inside dialogs.
function useWheelScroll(paused) {
  useEffect(() => {
    if (paused) return;
    let frame = 0, target = 0, previous = 0, position = 0;
    function stop() {
      cancelAnimationFrame(frame);
      frame = 0;
    }
    function step(now) {
      const factor = 1 - Math.exp(-Math.max(1, now - previous) / 115);
      previous = now;
      position += (target - position)*factor;
      const done = Math.abs(target-position) < 1;
      window.scrollTo({top:done ? target : position, behavior:'instant'});
      frame = done ? 0 : requestAnimationFrame(step);
    }
    function wheel(event) {
      if (!event.cancelable || event.defaultPrevented || event.ctrlKey || event.shiftKey ||
          Math.abs(event.deltaX) >= Math.abs(event.deltaY) || event.target.closest('dialog,textarea,select') ||
          (event.deltaMode === 0 && Math.abs(event.deltaY) < 40)) {
        stop();
        return;
      }
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? innerHeight : 1;
      const delta = event.deltaY * unit;
      if (!frame || delta * (target - scrollY) < 0) target = scrollY;
      target = Math.max(0,Math.min(document.documentElement.scrollHeight-innerHeight,target+delta));
      event.preventDefault();
      if (!frame) {
        position = window.scrollY;
        previous = performance.now();
        frame = requestAnimationFrame(step);
      }
    }
    const events = new AbortController();
    window.addEventListener('wheel',wheel,{passive:false,signal:events.signal});
    for (const type of ['pointerdown','keydown','touchstart','hashchange']) {
      window.addEventListener(type,stop,{passive:true,signal:events.signal});
    }
    return () => { stop(); events.abort(); };
  },[paused]);
}

function App() {
  const reducedMotion = useReducedMotion();
  const [manualPause, setManualPause] = useState(false);
  const paused = Boolean(reducedMotion || manualPause);
  useWheelScroll(paused);
  const [introRun, setIntroRun] = useState(0);
  const [heroStage, setHeroStage] = useState(() => {
    const atHome = !window.location.hash || window.location.hash === '#home';
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    return atHome && !reduced && window.scrollY <= 24 ? 'backdrop' : 'ready';
  });
  const [category, setCategory] = useState('All work');
  const [selected, setSelected] = useState(null);
  const [copyState, setCopyState] = useState('');

  useEffect(() => {
    if (paused) return;
    let frame;
    function returnHome(event) {
      if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey ||
          !event.target.closest('a[href="#home"]')) return;
      cancelAnimationFrame(frame);
      const deadline = performance.now() + 2500;
      function replay(now) {
        if (window.scrollY <= 1) {
          setIntroRun(run => run + 1);
          setHeroStage('backdrop');
        } else if (now < deadline) frame = requestAnimationFrame(replay);
      }
      frame = requestAnimationFrame(replay);
    }
    document.addEventListener('click',returnHome);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener('click',returnHome);
    };
  }, [paused]);

  useEffect(() => {
    document.documentElement.dataset.paused = String(paused);
  }, [paused]);

  useEffect(() => {
    if (!copyState) return;
    const timer = setTimeout(() => setCopyState(''), 5000);
    return () => clearTimeout(timer);
  }, [copyState]);

  async function copyEmail() {
    try { await navigator.clipboard.writeText(profile.email); setCopyState('Email copied to clipboard.'); }
    catch { setCopyState('Select the email address below to copy it, or use “Say hello”.'); }
  }

  const aboutReveal = {
    hidden: { opacity: 0, transform: 'translateY(12px)' },
    shown: { opacity: 1, transform: 'translateY(0)', transition: { duration: paused ? 0 : .5, ease: [.23,1,.32,1] } }
  };
  const visibleProjects = filterProjects(category);
  return <MotionConfig reducedMotion="user">
    <a href="#main" className="skip-link">Skip to content</a>
    <Navigation paused={paused} visible={heroStage === 'settling' || heroStage === 'ready'}/>

    <main id="main">
      <Hero key={introRun} paused={paused} stage={heroStage} onStageChange={setHeroStage}/>

      <DisciplineStrip paused={paused}/>

      <section className="section work-section" id="work">
        <div className="wrap">
        <Reveal paused={paused}><div className="section-heading"><div><p className="eyebrow">SELECTED WORK</p><SectionTitle lead="Ideas, made" accent="real." paused={paused}/></div><p>Different challenges. The same curiosity. <br/>A few things I’ve put my thinking into.</p></div></Reveal>
        <div className="filter-row"><div className="project-filters" role="group" aria-label="Filter projects">{['All work', 'Full stack', 'AI & research'].map(filter => <button key={filter} className={category === filter ? 'filter active' : 'filter'} aria-pressed={category === filter} onClick={() => setCategory(filter)}>{filter}<span>{filterProjects(filter).length}</span></button>)}</div><span className="project-count" role="status">{visibleProjects.length} {visibleProjects.length === 1 ? 'project' : 'projects'} to explore</span></div>
        </div>
        <HelixScroll className="projects-grid" paused={paused}>
          {visibleProjects.map(project => <div key={project.id} className="project-wrap featured">
            <SpotlightCard className={`project-card project-${project.id}`} spotlightColor="#c1a7ff" intensity={0.1} borderGlow={0} proximity={30} flare={false} smoothing={paused ? 0 : 0.3} style={{ '--spotlight-card-surface': '#18191b', '--spotlight-card-border': 'transparent' }}>
              <div className="project-media">
                <ProjectReel kind={project.id} paused={paused || Boolean(selected)}/>
                <ProjectHighlight project={project}/>
              </div>
              <div className="project-copy"><div className="project-meta"><span>{project.category}</span><span>{project.date}</span></div><h3>{project.name}</h3><p className="project-kicker">{project.kicker}</p><p className="project-description">{project.description}</p><div className="tags">{project.tags.map(tag => <span key={tag}>{tag}</span>)}</div><div className="project-actions"><button className="text-button" aria-label={`Explore ${project.name}`} onClick={() => setSelected(project)}>Explore project <Plus size={18}/><img className="explore-guide" src="/images/explore.png" loading="lazy" alt=""/></button><a href={project.github} className="icon-button" aria-label={`${project.name} source on GitHub`} target="_blank" rel="noreferrer"><Github size={20}/></a></div>
                <ProjectHighlight project={project}/>
              </div>
            </SpotlightCard>
          </div>)}
        </HelixScroll>
        <div className="work-footer"><span>More experiments, commits, and ideas live on GitHub.</span><a className="text-link" href={profile.github} target="_blank" rel="noreferrer"><Github size={17}/> Visit my GitHub</a></div>
      </section>

      <section className="about-section" id="about">
        <div className="wrap about-grid">
        <Reveal className="about-intro" paused={paused}>
          <p className="eyebrow"><Magnify>THE PERSON BEHIND THE CODE</Magnify></p>
          <SectionTitle firstLine="Curiosity is" lead="my" accent="constant." paused={paused}/>
          <AboutCharacter paused={paused}/>
        </Reveal>
        <motion.div className="about-copy" initial={paused ? false : "hidden"} whileInView="shown" viewport={{ once: true, amount: .08 }}
          variants={{ shown: { transition: { staggerChildren: paused ? 0 : .075 } } }}><motion.p variants={aboutReveal} className="about-statement"><Magnify>I like the space where</Magnify> <br/><span><Magnify>good engineering meets a meaningful problem.</Magnify></span></motion.p>
          <FloatingWords paused={paused} text="My foundation is in Artificial Intelligence and Machine Learning at Mohan Babu University. My interests stretch across the stack: from responsive interfaces and Java backends to models that learn from more than one kind of signal."/>

          <FloatingWords paused={paused} text="I enjoy turning an idea into working software, understanding how the pieces connect, and making the next version better. Along the way, I use tools like ChatGPT, Codex, OpenCode, and Ollama to explore, learn, and build."/>
          <motion.div variants={aboutReveal} className="about-values"><span><Code2 size={18}/> <span><Magnify>Build with intention</Magnify></span></span><span><Sparkles size={18}/> <span><Magnify>Stay curious</Magnify></span></span><span><Heart size={18}/> <span><Magnify>Learn together</Magnify></span></span></motion.div><motion.a variants={aboutReveal} className="text-link about-resume" href={profile.resume} download>
            <span aria-hidden="true"><FileText size={18}/><Download size={18}/></span> Get the full résumé
          </motion.a></motion.div>
      </div></section>

      <section className="section wrap toolkit-section" id="toolkit"><Reveal paused={paused}><div className="section-heading"><div><p className="eyebrow">MY TOOLKIT</p><SectionTitle firstLine="The tools behind" lead="the" accent="thinking." paused={paused}/></div><p>A foundation in the fundamentals. <br/>Room for what comes next.</p></div></Reveal><ToolkitLine paused={paused}/></section>

      <section className="section wrap journey-section" id="journey"><Reveal paused={paused}><div className="section-heading"><div><p className="eyebrow">LEARNING & MILESTONES</p><SectionTitle firstLine="Every step" lead="adds" accent="something." paused={paused}/></div><p>A path shaped by study, <br/>experimentation, and teamwork.</p></div></Reveal><div className="journey-grid"><div className="education"><h3 className="column-label"><GraduationCap size={19}/> Education</h3><EducationRail paused={paused}/></div><Milestones paused={paused} onResearch={() => setSelected(projects[2])}/></div></section>

      <section className="contact-section" id="contact"><div className="wrap"><Reveal paused={paused}><div className="contact-top"><p className="eyebrow">GOOD THINGS START WITH A CONVERSATION</p><Sparkles size={28}/></div><div className="contact-grid"><div><SectionTitle firstLine="Have something" lead="in" accent="mind?" paused={paused}/><p>A role, a collaboration, or an idea worth exploring. <br/>I’d love to hear about it.</p><div className="contact-actions"><Magnet disabled={paused} padding={20} magnetStrength={5} maxOffset={5}><a className="button button-dark" href={`mailto:${profile.email}`}><Mail size={19}/> Say hello</a></Magnet><button className="copy-button" onClick={copyEmail}>{copyState.startsWith('Email copied') ? <Check size={18}/> : <Copy size={18}/>} {copyState.startsWith('Email copied') ? 'Copied!' : 'Copy email'}</button></div><p className="copy-status" role="status">{copyState}</p></div><div className="contact-details"><a className="email-link" href={`mailto:${profile.email}`}>{profile.email}</a><a className="phone-link" href="tel:+919110772460"><Phone size={16}/> {profile.phone}</a><div className="contact-socials"><a href={profile.github} target="_blank" rel="noreferrer"><Github size={19}/> GitHub</a><a href={profile.linkedin} target="_blank" rel="noreferrer"><Linkedin size={19}/> LinkedIn</a><a href={profile.resume} download><Download size={19}/> Résumé</a></div></div></div></Reveal></div></section>
    </main>

    <footer className="footer wrap"><a href="#home" className="footer-name">Sreenivasulu Dasari<span>© {new Date().getFullYear()}</span></a><p>Built with curiosity. Made to keep evolving.</p><button className="motion-toggle" onClick={() => setManualPause(!manualPause)} disabled={Boolean(reducedMotion)} aria-pressed={paused} aria-label={reducedMotion ? 'Reduced motion enabled by your device' : manualPause ? 'Resume animations' : 'Pause animations'}>{paused ? <Play size={14}/> : <Pause size={14}/>} {reducedMotion ? 'Reduced motion' : manualPause ? 'Motion off' : 'Motion on'}</button></footer>
    {selected && <ProjectDialog key={selected.id} project={selected} paused={paused} onClose={() => setSelected(null)}/>}
  </MotionConfig>;
}

// A restored offset on a homepage reload trips the intro's scroll-to-skip
// handler. Keep normal history restoration for Back/Forward and section URLs.
if (performance.getEntriesByType('navigation')[0]?.type === 'reload' &&
    (!location.hash || location.hash === '#home') &&
    !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const restoration = history.scrollRestoration;
  history.scrollRestoration = 'manual';
  window.scrollTo({top:0,behavior:'instant'});
  window.addEventListener('pageshow', () => {
    requestAnimationFrame(() => { history.scrollRestoration = restoration; });
  }, {once:true});
}

createRoot(document.getElementById('root')).render(<React.StrictMode><App/></React.StrictMode>);
