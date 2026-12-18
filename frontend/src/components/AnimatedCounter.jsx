import { useEffect, useRef } from 'react';
import { animate, motion, useInView, useMotionValue, useTransform } from 'framer-motion';

const AnimatedCounter = ({ value, suffix = '', decimals = 0, className = '' }) => {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, amount: 0.6 });
  const count = useMotionValue(0);
  const formattedCount = useTransform(count, (current) => (
    decimals ? current.toFixed(decimals) : Math.round(current).toLocaleString()
  ));

  useEffect(() => {
    if (value === null || value === undefined || !isInView) return undefined;
    const controls = animate(count, value, { duration: 2.2, ease: 'easeOut' });
    return () => controls.stop();
  }, [count, isInView, value]);

  return (
    <motion.span ref={ref} className={className}>
      {value === null || value === undefined ? '—' : <><motion.span>{formattedCount}</motion.span>{suffix}</>}
    </motion.span>
  );
};

export default AnimatedCounter;
