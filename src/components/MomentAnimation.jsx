import { useEffect, useRef } from 'react';

// A single source tile per character, including the non-WebGL fallback.
const tiles = { team: [2, 0], paper: [1, 1], build: [0, 0] };

export default function MomentAnimation({ id, alt, playing }) {
  const canvas = useRef(null);
  const rig = useRef(null);
  const active = useRef(false);

  useEffect(() => {
    let disposed = false;
    const image = new Image();
    image.onload = () => {
      const tile = document.createElement('canvas');
      tile.width = tile.height = 512;
      const [column, row] = tiles[id];
      tile.getContext('2d').drawImage(image, column * 512, row * 512, 512, 512, 0, 0, 512, 512);
      const element = canvas.current;
      element.style.background = 'url(' + tile.toDataURL() + ') center / cover';
      import('./momentRig.js').then(({ createRig }) => {
        if (disposed) return;
        rig.current = createRig(element, tile, id);
        rig.current?.play(active.current);
      });
    };
    image.src = '/images/moment-' + id + '.webp';
    return () => {
      disposed = true;
      image.onload = null;
      rig.current?.dispose();
      rig.current = null;
    };
  }, [id]);

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    function update() {
      active.current = playing && !reduced.matches;
      rig.current?.play(active.current);
    }
    update();
    reduced.addEventListener('change', update);
    return () => reduced.removeEventListener('change', update);
  }, [playing]);

  return <canvas className="moment-frames" role="img" aria-label={alt} width="512" height="512" ref={canvas}/>;
}
