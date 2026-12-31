import { Children, useCallback } from 'react';
import usePinnedScroll from './usePinnedScroll';
import './HelixScroll.css';

export default function HelixScroll({
  children, className = '', paused = false, radius = .34, verticalSpacing = .45,
  depth = 380, perspective = 1450, rotationX = 13, rotationY = 42, rotationZ = 7,
  minimumScale = .65, angularSpacing = 1.15, smoothness = 9.5, snapDelay = 200,
  enableSnapping = true, enableDimming = true, direction = 'right-to-left'
}) {
  const setup = useCallback((section, stage, items) => {
    section.classList.add('is-helical');
    const sign = direction === 'right-to-left' ? 1 : -1;
    let width, pitch, turn;
    function measure(height) {
      const mobile = stage.clientWidth <= 650;
      const tablet = stage.clientWidth <= 1024;
      const limit = (value, small, medium) =>
        mobile ? Math.min(value, small) : tablet ? Math.min(value, medium) : value;
      width = stage.clientWidth * limit(radius, .2, .28);
      turn = limit(rotationY, 25, 35);
      stage.style.perspective = limit(perspective, 1000, 1200) + 'px';
      // Leave enough room for the existing copy, including wrapped mobile text.
      const tallest = Math.max(...items.map(item => item.offsetHeight));
      pitch = Math.max(height * limit(verticalSpacing, .4, .42), tallest * .96);
    }
    function paint(center, outside) {
      items.forEach((item, index) => {
        const distance = index - center + outside / pitch;
        const abs = Math.abs(distance);
        const angle = distance * angularSpacing;
        const sine = Math.sin(angle);
        const focus = Math.exp(-1.5 * distance * distance);
        const scale = minimumScale + (1 - minimumScale) * focus;
        const x = sign * sine * width;
        const y = distance * pitch - outside;
        const z = (Math.cos(angle) - 1) * depth;
        item.style.transform = 'translate(-50%,-50%) translate3d(' + x + 'px,' + y + 'px,' + z +
          'px) rotateX(' + (-sine * rotationX) + 'deg) rotateY(' + (-sign * sine * turn) +
          'deg) rotateZ(' + (sign * sine * rotationZ) + 'deg) scale(' + scale + ')';
        // Stacking changes only when the nearest card changes.
        const order = String(1000 - Math.round(abs));
        if (item.style.zIndex !== order) item.style.zIndex = order;
        item.style.opacity = Math.max(0, Math.min(1, 1.3 - abs * .6));
        item.style.filter = enableDimming && abs > .01 ? 'brightness(' + (.65 + .35 * focus) + ')' : 'none';
        item.style.pointerEvents = abs > .65 ? 'none' : '';
      });
    }
    function cleanup() {
      section.classList.remove('is-helical');
      stage.style.removeProperty('perspective');
      for (const item of items) {
        for (const key of ['transform','opacity','filter','pointer-events','z-index']) item.style.removeProperty(key);
      }
    }
    return { measure, paint, cleanup };
  }, [radius, verticalSpacing, depth, perspective, rotationX, rotationY, rotationZ,
    minimumScale, angularSpacing, enableDimming, direction]);

  const root = usePinnedScroll(Children.count(children), paused, setup, 1 / smoothness, enableSnapping, snapDelay);
  return <div ref={root} className="helix-scroll"><div className={className}>{children}</div></div>;
}
