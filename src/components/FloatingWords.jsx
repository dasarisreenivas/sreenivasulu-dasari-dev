import { useLayoutEffect, useMemo, useRef } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

function splitWords(text) {
  // Keep whitespace in the DOM so wrapping, selection and spoken text stay natural.
  return text.split(/(\s+)/).map((value, i) => {
    if (i % 2 || !value) return value;
    const signed = () => Math.random() * 2 - 1;
    return {
      value, x: signed(), y: signed(), z: -Math.random() * 55,
      angle: signed(), size: signed() * .15, softness: signed() * 2,
      alpha: Math.random(), phase: Math.random() * Math.PI * 2,
      speed: 1 + Math.random() * .7
    };
  });
}

export default function FloatingWords({
  text, spreadX = 40, spreadY = 50, rotation = 12, blur = 6,
  initialOpacity = .08, stagger = .05, scrub = .58, enableReverse = true,
  paused = false, className = ''
}) {
  const paragraph = useRef(null);
  const tokens = useMemo(() => splitWords(text), [text]);

  useLayoutEffect(() => {
    if (paused) return;
    const node = paragraph.current;
    const words = tokens.filter(token => typeof token !== 'string');
    if (!words.length) return;
    const elements = Array.from(node.children);
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    function animate() {
      const state = { progress: 0 };
      const wordDuration = .45;
      const duration = wordDuration + (words.length - 1) * stagger;
      let disposed = false, visible = false, ticking = false, strength = 1;
      const settled = new Set();

      function draw(time) {
        const elapsed = state.progress * duration;
        words.forEach((word, index) => {
          const element = elements[index];
          const local = gsap.utils.clamp(0, 1, (elapsed - index * stagger) / wordDuration);
          if (state.progress >= 1 || local >= 1) {
            if (!settled.has(element)) {
              element.removeAttribute('style');
              settled.add(element);
            }
            return;
          }
          settled.delete(element);
          const remaining = 1 - local * local * (3 - 2 * local);
          const phase = word.phase + time * word.speed;
          const amount = remaining * strength;
          const x = (spreadX * word.x + 2 * Math.cos(phase)) * amount;
          const y = (spreadY * word.y + 3 * Math.sin(phase)) * amount;
          const angle = rotation * word.angle * amount;
          const alpha = initialOpacity + (.2 - initialOpacity) * word.alpha;
          element.style.transform = `perspective(800px) translate3d(${x}px,${y}px,${word.z * amount}px) rotate(${angle}deg) scale(${1 + word.size * amount})`;
          element.style.opacity = 1 - (1 - alpha) * remaining;
          element.style.filter = `blur(${Math.max(0, blur + word.softness) * remaining}px)`;
        });
      }

      function sync() {
        if (disposed) return;
        const drift = visible && state.progress < 1;
        if (drift !== ticking) {
          ticking = drift;
          if (drift) gsap.ticker.add(draw);
          else gsap.ticker.remove(draw);
        }
        if (!drift) draw(gsap.ticker.time);
      }

      const observer = new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        sync();
      });
      const tween = gsap.to(state, {
        progress: 1, ease: 'none', onUpdate: sync,
        scrollTrigger: {
          trigger: node, start: 'top 85%', end: 'bottom 50%', scrub,
          onRefresh: () => {
            strength = window.innerWidth <= 650 ? .36 : window.innerWidth <= 1024 ? .65 : 1;
            sync();
          },
          onLeave: self => {
            if (!enableReverse) {
              self.animation.progress(1);
              self.disable(false);
            }
          }
        }
      });
      observer.observe(node);
      sync();
      return () => {
        disposed = true;
        observer.disconnect();
        gsap.ticker.remove(draw);
        tween.scrollTrigger?.kill();
        tween.kill();
        elements.forEach(element => element.removeAttribute('style'));
      };
    }
    let cleanup;
    function updateMotion() {
      cleanup?.();
      cleanup = reduced.matches ? undefined : animate();
    }
    updateMotion();
    reduced.addEventListener('change', updateMotion);
    return () => {
      reduced.removeEventListener('change', updateMotion);
      cleanup?.();
    };
  }, [tokens, paused, spreadX, spreadY, rotation, blur, initialOpacity, stagger, scrub, enableReverse]);

  return <p className={className} ref={paragraph}>
    {tokens.map((token, i) => typeof token === 'string' ? token :
      <span className="floating-word" key={i}><span className="about-word">{token.value}</span></span>)}
  </p>;
}
