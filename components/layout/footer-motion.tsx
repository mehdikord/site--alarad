'use client';

import * as React from 'react';
import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import { ArrowUp } from 'lucide-react';

const EASE = [0.22, 1, 0.36, 1] as const;

/** Giant ALARAD wordmark: letters rise in, then drift apart with scroll. */
export function FooterWordmark() {
  const ref = React.useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end end'] });
  const spread = useTransform(scrollYProgress, [0, 1], ['-0.04em', '0.06em']);
  const letters = 'ALARAD'.split('');

  return (
    <div ref={ref} className="pointer-events-none relative select-none overflow-hidden" aria-hidden dir="ltr">
      <motion.div
        style={{ letterSpacing: spread }}
        className="flex justify-center whitespace-nowrap text-[23vw] font-black leading-[0.78] [mask-image:linear-gradient(180deg,#000_15%,transparent_92%)] sm:text-[21vw] lg:text-[19.5vw]"
      >
        {letters.map((l, i) => (
          <motion.span
            key={i}
            initial={{ y: '60%', opacity: 0 }}
            whileInView={{ y: '0%', opacity: 1 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={reduce ? { duration: 0 } : { duration: 1.1, delay: i * 0.07, ease: EASE }}
            className="inline-block text-cream-50/[0.09] [-webkit-text-stroke:1px_rgba(255,252,249,0.16)]"
          >
            {l}
          </motion.span>
        ))}
      </motion.div>
    </div>
  );
}

export function BackToTop() {
  return (
    <button
      type="button"
      onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      className="group flex h-10 items-center gap-2 rounded-full border border-white/12 px-4 text-[0.75rem] text-cream-200/80 transition-all duration-300 hover:border-white/30 hover:text-cream-50"
    >
      بازگشت به بالا
      <span className="flex size-6 items-center justify-center rounded-full bg-white/10 transition-transform duration-500 ease-silk group-hover:-translate-y-0.5">
        <ArrowUp className="size-3.5" strokeWidth={2} />
      </span>
    </button>
  );
}
