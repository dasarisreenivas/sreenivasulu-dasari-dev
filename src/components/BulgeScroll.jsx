import { Children, useCallback } from 'react';
import usePinnedScroll from './usePinnedScroll';
import './BulgeScroll.css';

export default function BulgeScroll({
  children, paused, curvature = 1.55, perspective = 1400, minimumScale = .42,
  rotation = 38, spacing = 1, smoothing = .085, snapping = true
}) {
  const setup = useCallback((section, stage, items) => {
    section.classList.add('is-cylindrical');

    const clamp = (min, max, x) => Math.max(min, Math.min(max, x));
    let pitch, viewport;
    const trails = items.map(item => item.querySelector('[data-wave]'));
    const layers = items.map(item => item.querySelector('[data-bulge-content]') || item);

    function measure(height) {
      viewport = height;
      stage.style.setProperty('--pitch', 'max-content');
      const tallest = Math.max(...items.map(item => item.offsetHeight));
      pitch = Math.round(Math.max(height * .5, tallest) * spacing);
      stage.style.setProperty('--pitch', pitch + 'px');
      stage.style.setProperty('--depth', Math.max(1200, Math.min(perspective, innerWidth * 1.8)) + 'px');
    }

    function paint(center, pixels) {
      const outside = pixels / pitch;
      items.forEach((item, index) => {
        const offset = index - center;
        const distance = offset + outside;
        // Reveal the existing non-scaling stroke down to 55% of the viewport.
        // A clip stays continuous even when the SVG is stretched on mobile.
        const hidden = clamp(0, 1, .5 + distance - .05 * viewport / pitch);
        if (trails[index]) trails[index].style.clipPath = 'inset(0 0 ' + hidden * 100 + '% 0)';
        const abs = Math.abs(distance);
        const focus = Math.exp(-curvature * distance * distance);
        const scale = minimumScale + (1 - minimumScale) * focus;
        const depth = -225 * (1 - focus);
        const angle = -rotation * Math.tanh(distance * 1.2);
        const arc = Math.sin(clamp(-1.5, 1.5, distance) * .97) / .97;
        // The original wave travels in a straight column. Only its content
        // bends around the cylinder, keeping adjacent SVG endpoints joined.
        const shift = (arc - distance) * pitch;
        const layer = layers[index];
        const base = offset * pitch;
        if (layer !== item) item.style.transform = 'translateY(' + base + 'px)';
        layer.style.transform = 'translate3d(0,' + (shift + (layer === item ? base : 0)) +
          'px,' + depth + 'px) rotateX(' + angle + 'deg) scale(' + scale + ')';
        layer.style.opacity = clamp(0, 1, 1.18 - .47 * abs - .105 * abs * abs);
      });
    }

    return { measure, paint, cleanup() {
      section.classList.remove('is-cylindrical');
      for (const trail of trails) trail?.style.removeProperty('clip-path');
      for (const node of [...items, ...layers]) {
        node.style.removeProperty('transform');
        node.style.removeProperty('opacity');
      }
    }};
  }, [curvature, perspective, minimumScale, rotation, spacing]);
  const root = usePinnedScroll(Children.count(children), paused, setup, smoothing, snapping, 160);
  return <div className="bulge-scroll" ref={root}><div className="bulge-stage">{children}</div></div>;
}
