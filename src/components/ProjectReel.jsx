import { useEffect, useRef } from 'react';

export default function ProjectReel({ kind, paused }) {
  const frame = useRef(null);
  useEffect(() => {
    const video = frame.current;
    if (paused) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.intersectionRatio < 0.25) video.pause();
      else video.play().catch(() => {
        // Autoplay can be blocked by the browser. Keep the poster visible.
      });
    }, { threshold: 0.25 });
    observer.observe(video);
    return () => {
      observer.disconnect();
      video.pause();
    };
  }, [paused]);

  return <div className="project-visual">
    <video ref={frame} src={'/reels/' + kind + '.mp4'} poster={'/reels/' + kind + '.webp'}
      muted playsInline loop preload="none" aria-hidden="true" />
    <span className="concept-label">Concept demo</span>
  </div>;
}
