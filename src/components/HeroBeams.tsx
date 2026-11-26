import { useRef, useSyncExternalStore } from 'react';
import { AnimatedBeam } from '@/components/ui/animated-beam';

const motionQuery = '(prefers-reduced-motion: reduce)';
const subscribeToMotion = (onChange: () => void) => {
  const media = window.matchMedia(motionQuery);
  media.addEventListener('change', onChange);
  return () => media.removeEventListener('change', onChange);
};
const prefersReducedMotion = () => window.matchMedia(motionQuery).matches;

export function HeroBeams() {
  const containerRef = useRef<HTMLDivElement>(null);
  const leftTop = useRef<HTMLSpanElement>(null);
  const leftBottom = useRef<HTMLSpanElement>(null);
  const rightTop = useRef<HTMLSpanElement>(null);
  const rightBottom = useRef<HTMLSpanElement>(null);
  const centerTop = useRef<HTMLSpanElement>(null);
  const centerBottom = useRef<HTMLSpanElement>(null);
  const reduceMotion = useSyncExternalStore(subscribeToMotion, prefersReducedMotion, () => false);

  return (
    <div ref={containerRef} aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      <span ref={leftTop} className="absolute left-[-5%] top-[12%]" />
      <span ref={leftBottom} className="absolute left-[-5%] top-[43%]" />
      <span ref={rightTop} className="absolute right-[-5%] top-[15%]" />
      <span ref={rightBottom} className="absolute right-[-5%] top-[46%]" />
      <span ref={centerTop} className="absolute left-1/2 top-[28%]" />
      <span ref={centerBottom} className="absolute left-1/2 top-[60%]" />
      {!reduceMotion && (
        <div className="opacity-60">
          <AnimatedBeam containerRef={containerRef} fromRef={leftTop} toRef={centerTop} curvature={75} pathColor="#a78bfa" gradientStartColor="#a78bfa" gradientStopColor="#6366f1" duration={6} />
          <AnimatedBeam containerRef={containerRef} fromRef={rightTop} toRef={centerTop} curvature={90} pathColor="#a78bfa" gradientStartColor="#818cf8" gradientStopColor="#c084fc" duration={7} delay={1} reverse />
          <AnimatedBeam containerRef={containerRef} fromRef={leftBottom} toRef={centerBottom} curvature={-80} pathColor="#a78bfa" gradientStartColor="#c084fc" gradientStopColor="#818cf8" duration={8} delay={2} />
          <AnimatedBeam containerRef={containerRef} fromRef={rightBottom} toRef={centerBottom} curvature={-70} pathColor="#a78bfa" gradientStartColor="#818cf8" gradientStopColor="#a78bfa" duration={7} delay={3} reverse />
        </div>
      )}
    </div>
  );
}
