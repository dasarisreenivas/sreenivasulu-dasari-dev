import { useLayoutEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';


gsap.registerPlugin(ScrollTrigger);


// Both pinned sections share one input normalizer and the GSAP clock.
const listeners = new Set();
let shared;
function subscribe(handler) {
  listeners.add(handler);
  if (!shared) {
    shared = new Lenis({
      eventsTarget: document, autoRaf: false,
      virtualScroll(data) {
        for (const listener of listeners) listener(data);
        return false;
      }
    });
  }
}
function unsubscribe(handler) {
  listeners.delete(handler);
  if (!listeners.size) {
    shared.destroy();
    shared = null;
  }
}

export default function usePinnedScroll(count, paused, setup, smoothing, snapping, snapDelay) {
  const root = useRef(null);
  useLayoutEffect(() => {
    if (paused || count < 2) return;
    const section = root.current;
    const stage = section.firstElementChild;
    const items = Array.from(stage.children);
    const context = gsap.matchMedia();
    context.add('(prefers-reduced-motion: no-preference)', () => {
      const last = count - 1;
      const clamp = gsap.utils.clamp;
      let step, start, end, trigger, target, position, timer;
      let velocity = 0, moving = false, touching = false, lastInput = 0;
      let touchOrigin, touchLimit, nativeEntry = null;
      const view = setup(section, stage, items);

      function measure() {
        stop();
        const height = stage.clientHeight;
        view.measure(height);
        step = Math.round(clamp(220, 440, height * .42));
        section.style.height = (height + step * last) + 'px';
        start = Math.round(section.getBoundingClientRect().top + window.scrollY);
        end = start + last * step;
      }
      function renderPosition(y) {
        const pinned = clamp(start, end, y);
        view.paint((pinned - start) / step, pinned - y);
      }
      function paint() {
        if (!moving) renderPosition(window.scrollY);
      }

      // Use one physical scroll coordinate for the pin, snap and renderer.
      // Lenis normalizes input; GSAP's clock integrates the critical spring.
      function moveTo(y) {
        if (!moving) position = window.scrollY;
        if ((y - position) * velocity < 0) velocity = 0;
        target = y;
        moving = true;
      }
      function stop() {
        clearTimeout(timer);
        moving = false;
        touching = false;
        nativeEntry = null;
        velocity = 0;
      }
      function snap() {
        if (!snapping || touching) return;
        const y = moving ? target : window.scrollY;
        if (y < start - 1 || y > end + 1) return;
        const nearest = clamp(0, last, Math.round((y - start) / step));
        if (!moving && Math.abs(y - start - nearest * step) < 1) return;
        moveTo(start + nearest * step);
      }
      function input({ event, deltaX, deltaY }) {
        if (event.type === 'wheel') nativeEntry = null;
        if (event.type === 'touchstart') {
          stop();
          touchOrigin = window.scrollY;
          touchLimit = null;
          if (touchOrigin < start) nativeEntry = start;
          if (touchOrigin > end) nativeEntry = end;
          return false;
        }
        if (event.type === 'touchend') {
          if (touching) {
            touching = false;
            // Project a short release velocity before choosing the magnetic stop.
            if (snapping && touchLimit !== null) {
              target = clamp(Math.min(touchOrigin, touchLimit), Math.max(touchOrigin, touchLimit), target + velocity * .055);
            }
            snap();
          }
          return false;
        }
        if (!event.cancelable || event.defaultPrevented || event.ctrlKey || event.shiftKey ||
          Math.abs(deltaX) >= Math.abs(deltaY) || event.target.closest('dialog,textarea,select')) return false;
        const y = window.scrollY;
        const dir = Math.sign(deltaY);
        const now = performance.now();
        const fresh = now - lastInput > 160;
        const leaving = dir > 0 ? y >= end - 1 : y <= start + 1;
        if (leaving && !touching) {
          stop();
          return false;
        }
        if (!moving && (y < start - 1 || y > end + 1)) {
          const boundary = dir > 0 ? start : end;
          if ((boundary-y)*dir < 0 || Math.abs(boundary-y) > Math.abs(deltaY)) return false;
          nativeEntry = null;
          moveTo(boundary);
        } else {
          const touch = event.type === 'touchmove';
          touching = touch;
          const base = moving && (target-y)*dir >= 0 ? target : y;
          const delta = !touch && Math.abs(deltaY) >= 80 && fresh ? dir * step : deltaY;
          let next = clamp(start, end, base + delta);
          if (touch) {
            nativeEntry = null;
            touchLimit ??= clamp(start, end, touchOrigin + dir * step);
            next = clamp(Math.min(touchOrigin, touchLimit), Math.max(touchOrigin, touchLimit), next);
          }
          moveTo(next);
        }
        lastInput = now;
        event.preventDefault();
        clearTimeout(timer);
        if (!touching) timer = setTimeout(snap, snapDelay);
        return false;
      }

      measure();
      subscribe(input);
      function tick(time, ms) {
        if (!moving) return;
        const dt = Math.min(.08, ms / 1000);
        // Follow continuous gestures closely while retaining a longer ease for full steps.
        const response = touching ? .014 : smoothing * .54;
        const omega = 1 / response;
        const error = position - target;
        const c = velocity + omega * error;
        const decay = Math.exp(-omega * dt);
        position = target + (error + c * dt) * decay;
        velocity = (velocity - omega * c * dt) * decay;
        if (Math.abs(position - target) < .45 && Math.abs(velocity) < 8) {
          position = target;
          moving = false;
          velocity = 0;
        }
        // Paint from the fractional spring position on this frame. Native scroll
        // events arrive later and can round to the same pixel over several frames.
        window.scrollTo({ top: position, behavior: 'instant' });
        renderPosition(position);
      }
      trigger = ScrollTrigger.create({
        trigger: section, start: 'top bottom', end: 'bottom top',
        onUpdate: paint, onRefreshInit: measure, onRefresh: paint
      });

      gsap.ticker.add(tick);
      function onScroll() {
        // A native fling that began outside the section can cross its first
        // stop without another touchmove. Catch it before it skips the stage.
        if (nativeEntry !== null &&
          (scrollY-nativeEntry) * Math.sign(nativeEntry-touchOrigin) >= 0) {
          const boundary = nativeEntry;
          nativeEntry = null;
          window.scrollTo({ top: boundary, behavior: 'instant' });
          return;
        }
        if (!moving && !touching && scrollY > start && scrollY < end) {
          clearTimeout(timer);
          timer = setTimeout(snap, snapDelay);
        }
      }
      const events = new AbortController();
      const options = { signal: events.signal, passive: true };
      // Filters, fonts and other content above the route can change its offset.
      const resize = new ResizeObserver(() => {
        const top = Math.round(section.getBoundingClientRect().top + window.scrollY);
        if (top !== start) ScrollTrigger.refresh();
      });
      resize.observe(document.body);
      resize.observe(stage);
      window.addEventListener('scroll', onScroll, options);
      for (const type of ['keydown','pointerdown','hashchange','touchcancel']) {
        window.addEventListener(type, stop, options);
      }
      function keyboard(event) {
        if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey ||
          event.target.closest('dialog,input,textarea,select,[contenteditable]') ||
          scrollY < start - 1 || scrollY > end + 1) return;
        const dir = { ArrowDown: 1, PageDown: 1, ArrowUp: -1, PageUp: -1 }[event.key];
        if (!dir) return;
        const next = Math.round((window.scrollY - start) / step) + dir;
        if (next < 0 || next > last) return;
        event.preventDefault();
        moveTo(start + next * step);
      }
      window.addEventListener('keydown', keyboard, { signal: events.signal });
      function focus(event) {
        const index = items.findIndex(item => item.contains(event.target));
        if (index >= 0 && event.target.matches(':focus-visible')) moveTo(start + step * index);
      }
      stage.addEventListener('focusin', focus, options);
      paint();
      return () => {
        stop();
        events.abort();
        resize.disconnect();
        gsap.ticker.remove(tick);
        trigger.kill();
        unsubscribe(input);
        section.style.removeProperty('height');
        view.cleanup();
      };
    });
    return () => context.revert();
  }, [count, paused, setup, smoothing, snapping, snapDelay]);
  return root;
}
