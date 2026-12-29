import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { animate, motion, MotionConfig, useInView, useMotionValue, useReducedMotion, useTransform } from 'motion/react';
import { Github, Linkedin, Mail, Download, Copy, Check, X, Code2, Layers3, Sparkles, GraduationCap, Trophy, Phone, Pause, Play, Plus, Heart, FileText } from 'lucide-react';
import SpotlightCard from './components/reactbits/SpotlightCard.jsx';
import Magnet from './components/reactbits/Magnet.jsx';
import Hero from './components/Hero.jsx';
import ProjectVisual from './components/ProjectVisual.jsx';
import Navigation from './components/Navigation.jsx';
import { profile, projects, skillGroups, education, coursework, filterProjects } from './content.js';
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

const skillIcons = { code: Code2, layers: Layers3, sparkles: Sparkles, foundations: GraduationCap };
const toolkitCards = [...skillGroups, { title: 'Foundations', icon: 'foundations', description: 'The core concepts behind every solution.', skills: coursework }];

function Reveal({ children, className = '', delay = 0, paused }) {
  return <motion.div className={className} initial={paused ? false : { opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.08 }} transition={{ duration: paused ? 0 : 0.55, delay, ease: [0.22, 1, 0.36, 1] }}>{children}</motion.div>;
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
      <div className="dialog-visual"><ProjectVisual kind={project.id}/><span className="concept-label">Concept visual</span></div>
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

function ToolkitCarousel({ paused }) {
  const [cardsPaused, setCardsPaused] = useState(false);

  return <div className="toolkit-carousel" data-static={paused} data-paused={cardsPaused}>
    <div className="toolkit-controls">
      <span>Engineering, from the fundamentals up.</span>
      <button className="toolkit-pause" onClick={() => setCardsPaused(value => !value)} aria-pressed={paused || cardsPaused} aria-controls="toolkit-cards" disabled={paused}>
        {paused || cardsPaused ? <Play size={16}/> : <Pause size={16}/>}
        {paused ? 'Motion off' : cardsPaused ? 'Resume cards' : 'Pause cards'}
      </button>
    </div>
    <div className="toolkit-window" id="toolkit-cards">
      <div className="toolkit-track">
        {[0, 1].map(copy => <div className="toolkit-group" key={copy} role="list" aria-label={copy === 0 ? 'Toolkit' : undefined} aria-hidden={copy === 1 ? true : undefined}>
          {toolkitCards.map(group => {
            const Icon = skillIcons[group.icon];
            return <div className="toolkit-item" role="listitem" key={group.title}>
              <SpotlightCard className={`skill-card skill-${group.icon}`} spotlightColor="#d0ef8b" intensity={0.08} borderGlow={0.3} proximity={20} flare={false} smoothing={paused ? 0 : 0.3}>
                <div className="skill-icon"><Icon size={25}/></div>
                <h3>{group.title}</h3><p>{group.description}</p>
                <div className="skill-tags">{group.skills.map(skill => <span key={skill}>{skill}</span>)}</div>
              </SpotlightCard>
            </div>;
          })}
        </div>)}
      </div>
    </div>
  </div>;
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
      const factor = 1 - Math.exp(-Math.max(1, now - previous) / 72);
      previous = now;
      position += (target - position)*factor;
      const done = Math.abs(target-position) < 1;
      window.scrollTo({top:done ? target : position, behavior:'instant'});
      frame = done ? 0 : requestAnimationFrame(step);
    }
    function wheel(event) {
      if (!event.cancelable || event.defaultPrevented || event.ctrlKey || event.shiftKey ||
          event.deltaX || event.target.closest('dialog,textarea,select') ||
          (event.deltaMode === 0 && Math.abs(event.deltaY) < 80)) {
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

  const visibleProjects = filterProjects(category);
  return <MotionConfig reducedMotion="user">
    <a href="#main" className="skip-link">Skip to content</a>
    <Navigation paused={paused} visible={heroStage === 'settling' || heroStage === 'ready'}/>

    <main id="main">
      <Hero key={introRun} paused={paused} stage={heroStage} onStageChange={setHeroStage}/>

      <div className="discipline-strip" aria-hidden="true"><div className="wrap discipline-inner"><span>FULL STACK DEVELOPMENT</span><i>✳</i><span>ARTIFICIAL INTELLIGENCE</span><i>✳</i><span>CREATIVE PROBLEM SOLVING</span><i>✳</i><span>CONTINUOUS LEARNING</span></div></div>

      <section className="section wrap work-section" id="work">
        <Reveal paused={paused}><div className="section-heading"><div><p className="eyebrow">SELECTED WORK</p><h2>Ideas, made <span className="serif-word">real.</span></h2></div><p>Different challenges. The same curiosity. <br/>A few things I’ve put my thinking into.</p></div></Reveal>
        <div className="filter-row"><div className="project-filters" role="group" aria-label="Filter projects">{['All work', 'Full stack', 'AI & research'].map(filter => <button key={filter} className={category === filter ? 'filter active' : 'filter'} aria-pressed={category === filter} onClick={() => setCategory(filter)}>{filter}<span>{filterProjects(filter).length}</span></button>)}</div><span className="project-count" role="status">{visibleProjects.length} {visibleProjects.length === 1 ? 'project' : 'projects'} to explore</span></div>
        <div className="projects-grid">
          {visibleProjects.map((project, index) => <Reveal key={project.id} paused={paused} className={`project-wrap ${project.id === 'zingbite' ? 'featured' : ''}`} delay={index * 0.05}>
            <SpotlightCard className={`project-card project-${project.id}`} spotlightColor="#c1a7ff" intensity={0.1} borderGlow={0.35} proximity={30} flare={false} smoothing={paused ? 0 : 0.3} style={{ '--spotlight-card-surface': '#18191b', '--spotlight-card-border': '#303135' }}>
              <div className="project-visual"><ProjectVisual kind={project.id}/><span className="concept-label">Concept visual</span></div>
              <div className="project-copy"><div className="project-meta"><span>{project.category}</span><span>{project.date}</span></div><h3>{project.name}</h3><p className="project-kicker">{project.kicker}</p><p className="project-description">{project.description}</p><div className="tags">{project.tags.map(tag => <span key={tag}>{tag}</span>)}</div><div className="project-actions"><button className="text-button" aria-label={`Explore ${project.name}`} onClick={() => setSelected(project)}>Explore project <Plus size={18}/></button><a href={project.github} className="icon-button" aria-label={`${project.name} source on GitHub`} target="_blank" rel="noreferrer"><Github size={20}/></a></div></div>
            </SpotlightCard>
          </Reveal>)}
        </div>
        <div className="work-footer"><span>More experiments, commits, and ideas live on GitHub.</span><a className="text-link" href={profile.github} target="_blank" rel="noreferrer"><Github size={17}/> Visit my GitHub</a></div>
      </section>

      <section className="about-section" id="about"><div className="wrap about-grid">
        <Reveal className="about-intro" paused={paused}><p className="eyebrow">THE PERSON BEHIND THE CODE</p><h2>Curiosity is<br/>my <span className="serif-word">constant.</span></h2><div className="about-mark" aria-hidden="true"><span>SD</span><svg viewBox="0 0 200 200"><circle cx="100" cy="100" r="83" fill="none" stroke="currentColor" strokeDasharray="2 12"/><path d="M12 100h24m128 0h24M100 12v24m0 128v24" stroke="currentColor"/></svg></div><p className="about-mark-caption">A builder’s mindset.<br/>A learner’s perspective.</p></Reveal>
        <Reveal className="about-copy" paused={paused} delay={0.08}><p className="about-statement">I like the space where <br/><span>good engineering meets a meaningful problem.</span></p><p>My foundation is in Artificial Intelligence and Machine Learning at Mohan Babu University. My interests stretch across the stack: from responsive interfaces and Java backends to models that learn from more than one kind of signal.</p><p>I enjoy turning an idea into working software, understanding how the pieces connect, and making the next version better. Along the way, I use tools like ChatGPT, Codex, OpenCode, and Ollama to explore, learn, and build.</p><div className="about-values"><span><Code2 size={18}/> Build with intention</span><span><Sparkles size={18}/> Stay curious</span><span><Heart size={18}/> Learn together</span></div><a className="text-link" href={profile.resume} download><FileText size={18}/> Get the full résumé</a></Reveal>
      </div></section>

      <section className="section wrap toolkit-section" id="toolkit"><Reveal paused={paused}><div className="section-heading"><div><p className="eyebrow">MY TOOLKIT</p><h2>The tools behind<br/>the <span className="serif-word">thinking.</span></h2></div><p>A foundation in the fundamentals. <br/>Room for what comes next.</p></div></Reveal><ToolkitCarousel paused={paused}/></section>

      <section className="section wrap journey-section" id="journey"><Reveal paused={paused}><div className="section-heading"><div><p className="eyebrow">LEARNING & MILESTONES</p><h2>Every step<br/>adds <span className="serif-word">something.</span></h2></div><p>A path shaped by study, <br/>experimentation, and teamwork.</p></div></Reveal><div className="journey-grid"><div className="education"><h3 className="column-label"><GraduationCap size={19}/> Education</h3><EducationRail paused={paused}/></div><div className="milestones"><h3 className="column-label"><Trophy size={19}/> Moments that matter</h3><Reveal paused={paused}><article className="achievement achievement-highlight"><span className="achievement-badge"><Trophy size={22}/></span><div><p className="eyebrow">INNOVATEX HACKATHON</p><h4>10th <span>out of 165+ teams</span></h4><p>Led a team through a challenge in collaboration, leadership, and problem solving.</p></div></article></Reveal><Reveal paused={paused} delay={0.05}><article className="achievement"><span className="achievement-badge"><FileText size={22}/></span><div><p className="eyebrow">RESEARCH RECOGNITION</p><h4>A new perspective, shared.</h4><p>Paper accepted for Springer conference proceedings at PCCDA, hosted virtually by Sejong University, South Korea.</p><button className="text-link" onClick={() => setSelected(projects[2])}>Explore the research <Plus size={16}/></button></div></article></Reveal><Reveal paused={paused} delay={0.1}><article className="achievement"><span className="achievement-badge"><Code2 size={22}/></span><div><p className="eyebrow">BUILD WITH INDIA</p><h4>Learning by showing up.</h4><p>Hackathon participation focused on problem solving and innovation.</p></div></article></Reveal></div></div></section>

      <section className="contact-section" id="contact"><div className="wrap"><Reveal paused={paused}><div className="contact-top"><p className="eyebrow">GOOD THINGS START WITH A CONVERSATION</p><Sparkles size={28}/></div><div className="contact-grid"><div><h2>Have something<br/>in <span className="serif-word">mind?</span></h2><p>A role, a collaboration, or an idea worth exploring. <br/>I’d love to hear about it.</p><div className="contact-actions"><Magnet disabled={paused} padding={20} magnetStrength={5} maxOffset={5}><a className="button button-dark" href={`mailto:${profile.email}`}><Mail size={19}/> Say hello</a></Magnet><button className="copy-button" onClick={copyEmail}>{copyState.startsWith('Email copied') ? <Check size={18}/> : <Copy size={18}/>} {copyState.startsWith('Email copied') ? 'Copied!' : 'Copy email'}</button></div><p className="copy-status" role="status">{copyState}</p></div><div className="contact-details"><a className="email-link" href={`mailto:${profile.email}`}>{profile.email}</a><a className="phone-link" href="tel:+919110772460"><Phone size={16}/> {profile.phone}</a><div className="contact-socials"><a href={profile.github} target="_blank" rel="noreferrer"><Github size={19}/> GitHub</a><a href={profile.linkedin} target="_blank" rel="noreferrer"><Linkedin size={19}/> LinkedIn</a><a href={profile.resume} download><Download size={19}/> Résumé</a></div></div></div></Reveal></div></section>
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
