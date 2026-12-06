'use client';

import * as React from 'react';
import Image from 'next/image';
import { animate, motion, useInView, useReducedMotion, useScroll, useTransform, type MotionValue } from 'framer-motion';
import { cn } from '@/lib/utils';

/* Small animation islands for the editorial content pages (about / contact / terms). */

const SILK = [0.22, 1, 0.36, 1] as const;
const EXPO = [0.16, 1, 0.3, 1] as const;

/**
 * Headline that rises word by word from behind a mask.
 * Splits on spaces only, so Persian letters keep their joins.
 */
export function WordsReveal({
  text,
  as = 'h1',
  className,
  delay = 0,
  stagger = 0.055,
  inView = false,
}: {
  text: string;
  as?: 'h1' | 'h2' | 'p';
  className?: string;
  delay?: number;
  stagger?: number;
  /** wait until scrolled into view (default: animate on mount) */
  inView?: boolean;
}) {
  const Tag = motion[as];
  const words = text.split(/\s+/).filter(Boolean);
  const trigger = inView ? { whileInView: 'show', viewport: { once: true, amount: 0.5 } } : { animate: 'show' };
  return (
    <Tag className={className} initial="hidden" {...trigger} transition={{ staggerChildren: stagger, delayChildren: delay }} aria-label={text}>
      {words.map((w, i) => (
        <React.Fragment key={i}>
          <span aria-hidden className="inline-block overflow-hidden py-[0.16em] -my-[0.16em] align-bottom">
            <motion.span
              className="inline-block will-change-transform"
              variants={{
                hidden: { y: '105%', opacity: 0 },
                show: { y: '0%', opacity: 1, transition: { duration: 0.9, ease: EXPO } },
              }}
            >
              {w}
            </motion.span>
          </span>
          {i < words.length - 1 && ' '}
        </React.Fragment>
      ))}
    </Tag>
  );
}

/**
 * Image that unveils with a clip-path wipe, then drifts slowly against the scroll (parallax).
 * Local paths use next/image; absolute URLs fall back to a plain <img>.
 */
export function RevealImage({
  src,
  alt,
  sizes,
  priority,
  blurDataURL,
  className,
  imgClassName,
  children,
  drift = 9,
}: {
  src: string;
  alt: string;
  sizes: string;
  priority?: boolean;
  blurDataURL?: string;
  className?: string;
  imgClassName?: string;
  children?: React.ReactNode;
  /** parallax travel in % of the frame */
  drift?: number;
}) {
  const ref = React.useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] });
  const y = useTransform(scrollYProgress, [0, 1], [`-${drift}%`, `${drift}%`]);
  const local = src.startsWith('/') && !src.startsWith('//');

  return (
    <motion.div
      ref={ref}
      className={cn('relative overflow-hidden', className)}
      initial={{ clipPath: 'inset(12% 9% 12% 9%)', opacity: 0.4 }}
      whileInView={{ clipPath: 'inset(0% 0% 0% 0%)', opacity: 1 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 1.5, ease: EXPO, delay: 0.1 }}
    >
      <motion.div className="absolute inset-x-0 -inset-y-[10%]" style={{ y: reduce ? 0 : y }}>
        {local ? (
          <Image
            src={src}
            alt={alt}
            fill
            priority={priority}
            sizes={sizes}
            placeholder={blurDataURL ? 'blur' : 'empty'}
            blurDataURL={blurDataURL}
            className={cn('object-cover', imgClassName)}
          />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={src} alt={alt} className={cn('absolute inset-0 size-full object-cover', imgClassName)} />
        )}
      </motion.div>
      {children}
    </motion.div>
  );
}

/* ───────────── counters ───────────── */

const NUM_RE = /\d[\d٬,]*(?:[٫.]\d+)?/;
const FA = '۰۱۲۳۴۵۶۷۸۹';
const toLatin = (s: string) => s.replace(/[۰-۹]/g, (c) => String(FA.indexOf(c))).replace(/[٠-٩]/g, (c) => String(c.charCodeAt(0) - 0x0660));
const toFa = (s: string) => s.replace(/\d/g, (d) => FA[+d]);

function parseStat(value: string) {
  const latin = toLatin(value);
  const m = latin.match(NUM_RE);
  if (!m || m.index === undefined) return null;
  const raw = m[0];
  const [, frac = ''] = raw.split(/[٫.]/);
  const target = Number(raw.replace(/[٬,]/g, '').replace('٫', '.'));
  if (!Number.isFinite(target)) return null;
  const fmt = new Intl.NumberFormat('fa-IR', {
    minimumFractionDigits: frac.length,
    maximumFractionDigits: frac.length,
    useGrouping: /[٬,]/.test(raw),
  });
  return { prefix: toFa(latin.slice(0, m.index)), suffix: toFa(latin.slice(m.index + raw.length)), target, fmt };
}

/** «۱۸٬۰۰۰+» counts up from zero the first time it scrolls into view; non-numeric values render as-is. */
export function CountUp({ value, className }: { value: string; className?: string }) {
  const ref = React.useRef<HTMLSpanElement>(null);
  const numRef = React.useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.6 });
  const reduce = useReducedMotion();
  const stat = React.useMemo(() => parseStat(value), [value]);
  const armed = React.useRef(false);

  // hide the final number until the count starts (only when it will actually animate)
  React.useLayoutEffect(() => {
    if (!stat || reduce || !numRef.current || inView) return;
    numRef.current.textContent = stat.fmt.format(0);
    armed.current = true;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  React.useEffect(() => {
    if (!stat || !inView || !armed.current || !numRef.current) return;
    const node = numRef.current;
    const controls = animate(0, stat.target, {
      duration: 1.8,
      ease: EXPO,
      onUpdate: (v) => (node.textContent = stat.fmt.format(v)),
    });
    return () => controls.stop();
  }, [inView, stat]);

  if (!stat) return <span className={className}>{value}</span>;
  return (
    <span ref={ref} className={className} aria-label={value}>
      <span aria-hidden>
        {stat.prefix}
        <span ref={numRef} className="tabular-nums">
          {stat.fmt.format(stat.target)}
        </span>
        {stat.suffix}
      </span>
    </span>
  );
}

/* ───────────── scroll-lit quote ───────────── */

function LitWord({ children, progress, range }: { children: string; progress: MotionValue<number>; range: [number, number] }) {
  const opacity = useTransform(progress, range, [0.16, 1]);
  const y = useTransform(progress, range, [6, 0]);
  return (
    <motion.span className="inline-block" style={{ opacity, y }}>
      {children}
    </motion.span>
  );
}

/** Large quote whose words light up one after another as it scrolls through the viewport. */
export function ScrollLitText({ text, className }: { text: string; className?: string }) {
  const ref = React.useRef<HTMLParagraphElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 0.88', 'end 0.5'] });
  const words = text.split(/\s+/).filter(Boolean);
  if (reduce)
    return (
      <p ref={ref} className={className}>
        {text}
      </p>
    );
  return (
    <p ref={ref} className={className} aria-label={text}>
      {words.map((w, i) => (
        <React.Fragment key={i}>
          <span aria-hidden>
            <LitWord progress={scrollYProgress} range={[i / words.length, Math.min(1, (i + 1.6) / words.length)]}>
              {w}
            </LitWord>
          </span>
          {i < words.length - 1 && ' '}
        </React.Fragment>
      ))}
    </p>
  );
}

/* ───────────── simple entrances ───────────── */

/** fade + rise on mount (hero copy) */
export function Rise({ children, delay = 0, className, as = 'div' }: { children: React.ReactNode; delay?: number; className?: string; as?: 'div' | 'p' }) {
  const Comp = motion[as];
  return (
    <Comp
      className={className}
      initial={{ opacity: 0, y: 18, filter: 'blur(6px)' }}
      animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
      transition={{ duration: 0.85, delay, ease: SILK }}
    >
      {children}
    </Comp>
  );
}

/** card that lifts slightly on hover and presses on tap */
export function LiftCard({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <motion.div className={className} whileHover={{ y: -4 }} whileTap={{ scale: 0.985 }} transition={{ type: 'spring', stiffness: 380, damping: 28 }}>
      {children}
    </motion.div>
  );
}
