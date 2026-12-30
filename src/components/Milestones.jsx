import BulgeScroll from './BulgeScroll.jsx';
import MomentAnimation from './MomentAnimation.jsx';
import { useRef, useState } from 'react';
import { motion, useInView } from 'motion/react';
import { Trophy, ChevronLeft, ChevronRight, X, BookOpen, Plus } from 'lucide-react';
import './Milestones.css';

const moments = [
  ['team', 'InnovateX Hackathon', '10th out of 165+ teams',
    'I led our team at InnovateX. We broke the challenge down together and decided which problems to tackle first.',
    'Sreenivasulu guiding two teammates through a plan'],
  ['paper', 'Research recognition', 'Reading the cues in Facebook posts',
    'My co-authors and I studied how words, images and video can reveal signs of depression. Our paper was accepted for Springer proceedings at PCCDA, hosted virtually by Sejong University, South Korea.',
    'Sreenivasulu opening the paper and presenting a model diagram'],
  ['build', 'Build with India', 'Building under pressure',
    'I took part in the Build with India hackathon to practice turning an idea into code on a deadline.',
    'Sreenivasulu coding at the hackathon and celebrating at his laptop']
];

function PaperReader({ paused }) {
  const reader = useRef(null);
  const [zoom, setZoom] = useState(false);
  const [page, setPage] = useState(1);
  return <>
    <button className="text-link" onClick={() => reader.current.showModal()}><BookOpen size={17}/> Read the paper</button>
    <dialog className="paper-reader" ref={reader} aria-label="Depression Detection from Facebook Posts Using Emotions & Psychological Cues">
      <header>
        <a href="/depression-detection.pdf" target="_blank" rel="noopener noreferrer">Open PDF</a>
        <button aria-label="Previous page" disabled={page === 1} onClick={() => setPage(page-1)}><ChevronLeft/></button>
        <button aria-label="Zoom paper" aria-pressed={zoom} onClick={() => setZoom(!zoom)}>{zoom ? "1×" : "2×"}</button>
        <span aria-live="polite">{page} / 12</span>
        <button aria-label="Next page" disabled={page === 12} onClick={() => setPage(page+1)}><ChevronRight/></button>
        <button aria-label="Close paper" onClick={() => reader.current.close()}><X/></button>
      </header>
      <motion.div key={page} className="paper-sheet" initial={paused ? false : { rotateY: -24, opacity: 0 }} animate={{ rotateY: 0, opacity: 1 }} transition={{ duration: .26 }}>
        <img style={{ width: zoom ? "200%" : "100%", maxWidth: "none" }} src={'/paper/page-' + String(page).padStart(2,'0') + '.jpg'} alt={'Research paper page ' + page + '. Open PDF for selectable text.'}/>
      </motion.div>
    </dialog>
  </>;
}

function Checkpoint({ moment, index, paused, onResearch }) {
  const row = useRef(null);
  const visible = useInView(row, { margin: '120px 0px' });
  const [id, label, title, description, alt] = moment;
  const curve = 'M50 0 Q140 25 50 50 T50 100';
  return <article ref={row} className={'checkpoint ' + id}>
    <div className="trail" aria-hidden="true">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none">
        <path d={curve} stroke="#45474a"/>
        <path data-wave="" d={curve} stroke="currentColor"/>
      </svg>
      <span>0{index+1}</span>
    </div>
    <div data-bulge-content>
      <MomentAnimation id={id} alt={alt} playing={visible && !paused}/>
      <motion.div className="moment-copy" initial={false} animate={{ opacity: visible || paused ? 1 : 0, y: visible || paused ? 0 : 18 }} transition={{ duration: paused ? 0 : .4 }}>
        <p className="eyebrow">{label}</p>
        <h4>{title}</h4>
        <p>{description}</p>
        {id === 'paper' && <div className="paper-links"><PaperReader paused={paused}/><button className="text-link" onClick={onResearch}>Explore the research <Plus size={16}/></button></div>}
      </motion.div>
    </div>
  </article>;
}

export default function Milestones(props) {
  return <div className="moment-route">
    <h3 className="column-label"><Trophy size={19}/> Moments that matter</h3>
    <BulgeScroll paused={props.paused}>
      {moments.map((moment,index) => <Checkpoint key={moment[0]} moment={moment} index={index} {...props}/>)}
    </BulgeScroll>
  </div>;
}
