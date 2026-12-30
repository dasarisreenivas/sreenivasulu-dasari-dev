import { useEffect, useRef } from 'react';
import { DiscreteInterpolant, MathUtils } from 'three';

// Each sheet has six complete poses. Hold each pose until the next beat:
// interpolating individual body parts exposes seams in the original artwork.
function createScene(beats) {
  let duration = 0;
  const times = beats.map(ms => {
    const start = duration;
    duration += ms;
    return start;
  });
  const poses = new DiscreteInterpolant(times, beats.map((_, i) => i), 1);
  return { duration, poses };
}

const scenes = {
  team: createScene([820, 880, 960, 980, 1050, 760]),
  paper: createScene([750, 910, 990, 720, 1260, 990]),
  build: createScene([840, 780, 650, 560, 880, 680])
};

export default function MomentAnimation({ id, alt, playing }) {
  const canvas = useRef(null);
  const elapsed = useRef(0);
  const source = useRef(null);

  useEffect(() => {
    const ctx = canvas.current.getContext('2d');
    const { duration, poses } = scenes[id];
    const url = '/images/moment-' + id + '.webp';
    if (source.current?.getAttribute('src') !== url) {
      source.current = new Image();
      source.current.src = url;
      elapsed.current = 0;
    }
    const image = source.current;
    let frame, previous, lastPose, lastInset;
    function tick(now) {
      if (previous !== undefined) {
        elapsed.current = (elapsed.current + Math.min(64, now - previous)) % duration;
      }
      previous = now;
      const pose = poses.evaluate(elapsed.current)[0];
      const progress = elapsed.current / duration;
      const inset = Math.round(6 * MathUtils.smootherstep(1 - Math.abs(2 * progress - 1), 0, 1));
      if (pose !== lastPose || inset !== lastInset) {
        const width = image.naturalWidth / 3;
        const height = image.naturalHeight / 2;
        const size = ctx.canvas.width;
        ctx.fillStyle = '#101112';
        ctx.fillRect(0, 0, size, size);
        ctx.drawImage(image, pose % 3 * width, Math.floor(pose / 3) * height,
          width, height, -inset, -inset, size + 2 * inset, size + 2 * inset);
        lastPose = pose;
        lastInset = inset;
      }
      if (playing) frame = requestAnimationFrame(tick);
    }

    function start() { frame = requestAnimationFrame(tick); }
    if (image.complete && image.naturalWidth) start();
    else image.addEventListener('load', start, { once: true });
    return () => {
      image.removeEventListener('load', start);
      cancelAnimationFrame(frame);
    };
  }, [id, playing]);

  return <canvas className="moment-frames" role="img" aria-label={alt} width="512" height="512" ref={canvas}/>;
}
