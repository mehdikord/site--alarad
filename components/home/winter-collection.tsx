'use client';

import * as React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import { ArrowLeft, Snowflake, Thermometer, Wind } from 'lucide-react';
import { blurOf } from '@/lib/images';

const EASE = [0.22, 1, 0.36, 1] as const;

/* ─────────────────────────── snowfall canvas ─────────────────────────── */
function Snowfall({ className }: { className?: string }) {
  const ref = React.useRef<HTMLCanvasElement>(null);
  const reduce = useReducedMotion();

  React.useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let w = 0;
    let h = 0;
    let raf = 0;
    let running = false;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    type Flake = { x: number; y: number; r: number; vy: number; vx: number; phase: number; a: number };
    let flakes: Flake[] = [];

    const make = (anyY: boolean): Flake => {
      const layer = Math.random();
      const r = layer < 0.6 ? 0.6 + Math.random() * 1.1 : layer < 0.9 ? 1.6 + Math.random() * 1.4 : 3 + Math.random() * 2.4;
      return {
        x: Math.random() * w,
        y: anyY ? Math.random() * h : -10,
        r,
        vy: 0.25 + r * 0.22,
        vx: (Math.random() - 0.5) * 0.3,
        phase: Math.random() * Math.PI * 2,
        a: 0.35 + Math.min(r / 5, 1) * 0.55,
      };
    };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      w = rect.width;
      h = rect.height;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.round(Math.min(160, (w * h) / 9000));
      flakes = Array.from({ length: count }, () => make(true));
    };

    const draw = (t: number) => {
      ctx.clearRect(0, 0, w, h);
      for (const f of flakes) {
        f.y += f.vy;
        f.x += f.vx + Math.sin(t / 1400 + f.phase) * 0.35 * (f.r / 3);
        if (f.y > h + 10) Object.assign(f, make(false));
        if (f.x > w + 10) f.x = -10;
        if (f.x < -10) f.x = w + 10;
        ctx.beginPath();
        ctx.fillStyle = `rgba(239, 246, 248, ${f.a})`;
        if (f.r > 3) {
          ctx.shadowBlur = 8;
          ctx.shadowColor = 'rgba(227, 238, 242, .8)';
        } else ctx.shadowBlur = 0;
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const loop = (t: number) => {
      draw(t);
      raf = requestAnimationFrame(loop);
    };

    resize();
    if (reduce) {
      draw(0);
      return;
    }

    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !running) {
        running = true;
        raf = requestAnimationFrame(loop);
      } else if (!e.isIntersecting && running) {
        running = false;
        cancelAnimationFrame(raf);
      }
    });
    io.observe(canvas);
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    return () => {
      io.disconnect();
      ro.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [reduce]);

  return <canvas ref={ref} aria-hidden className={className} />;
}

/* ─────────────────────────────── section ─────────────────────────────── */
export function WinterCollection() {
  const ref = React.useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] });
  const imgY = useTransform(scrollYProgress, [0, 1], ['-8%', '8%']);
  const chipY = useTransform(scrollYProgress, [0, 1], [40, -40]);

  const rise = (d: number) => ({
    initial: { opacity: 0, y: 28, filter: 'blur(8px)' },
    whileInView: { opacity: 1, y: 0, filter: 'blur(0px)' },
    viewport: { once: true, amount: 0.4 },
    transition: { duration: 0.9, delay: d, ease: EASE },
  });

  return (
    <section ref={ref} className="px-2 py-6 sm:px-4 sm:py-10" aria-labelledby="winter-heading">
      <div className="grain relative isolate overflow-hidden rounded-[32px] bg-frost-950 text-frost-100 sm:rounded-[44px]">
        {/* aurora + snow */}
        <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
          <span className="absolute -top-40 start-[20%] h-[28rem] w-[60rem] -rotate-12 animate-drift rounded-full bg-frost-800/80 blur-[120px]" />
          <span className="absolute bottom-[-12rem] end-[-10%] size-[30rem] animate-drift-slow rounded-full bg-sage-600/25 blur-[110px]" />
          <span className="absolute top-1/3 start-[-8%] size-[22rem] animate-drift rounded-full bg-frost-300/15 blur-[90px]" style={{ animationDelay: '-7s' }} />
        </div>
        <Snowfall className="pointer-events-none absolute inset-0 z-10 size-full" />

        <div className="container-x relative z-20 grid items-center gap-12 py-14 sm:py-20 lg:grid-cols-[1.05fr_1fr] lg:gap-16 lg:py-24">
          {/* copy */}
          <div className="order-2 lg:order-1">
            <motion.p {...rise(0)} className="kicker !text-frost-300">
              <Snowflake className="size-3.5 animate-spin-slow" strokeWidth={1.8} />
              کالکشن زمستان ۱۴۰۵
            </motion.p>
            <motion.h2 {...rise(0.08)} id="winter-heading" className="display-lg mt-5 max-w-[14ch] text-white">
              گرما، بدون <span className="relative inline-block text-frost-300">ضخامت.</span>
            </motion.h2>
            <motion.p {...rise(0.16)} className="mt-5 max-w-[44ch] text-[0.9375rem] leading-[2.05] text-frost-100/70">
              جوراب‌های بافت پشم مرینوس و جوراب‌شلواری‌های مخملی که زیر لباس دیده نمی‌شوند، اما سرمای زمستان را هم حس نمی‌کنید. نرم،
              نفس‌کشنده و ماندگار.
            </motion.p>

            <motion.ul {...rise(0.24)} className="mt-7 flex flex-wrap gap-2">
              {[
                { icon: Thermometer, label: 'پشم مرینوس گرم' },
                { icon: Wind, label: 'نفس‌کشنده، بدون عرق' },
                { icon: Snowflake, label: 'بافت مخملی ضدسرما' },
              ].map(({ icon: Icon, label }) => (
                <li key={label} className="flex h-9 items-center gap-2 rounded-full border border-white/10 bg-white/[0.05] px-3.5 text-[0.75rem] text-frost-100/85 backdrop-blur-sm">
                  <Icon className="size-3.5 text-frost-300" strokeWidth={1.7} />
                  {label}
                </li>
              ))}
            </motion.ul>

            <motion.div {...rise(0.32)} className="mt-9 flex flex-wrap items-center gap-3">
              <Link
                href="/shop?tag=winter"
                className="group relative inline-flex h-[52px] items-center gap-3 overflow-hidden rounded-full bg-white pe-2 ps-6 text-[0.875rem] font-medium text-frost-950 shadow-[0_18px_40px_-16px_rgba(169,196,207,.55)] transition-transform duration-500 ease-silk hover:-translate-y-0.5"
              >
                مجموعهٔ زمستانی
                <span className="flex size-9 items-center justify-center rounded-full bg-frost-950 text-white transition-transform duration-500 ease-silk group-hover:-rotate-45">
                  <ArrowLeft className="size-4" strokeWidth={2} />
                </span>
                <span className="sheen" />
              </Link>
              <Link
                href="/shop/tights"
                className="inline-flex h-[52px] items-center rounded-full border border-white/20 px-6 text-[0.875rem] text-white transition-colors duration-300 hover:border-white/50 hover:bg-white/[0.06]"
              >
                جوراب‌شلواری گرم
              </Link>
            </motion.div>
          </div>

          {/* media */}
          <motion.div
            initial="hidden"
            whileInView="shown"
            viewport={{ once: true, amount: 0.25 }}
            className="relative order-1 mx-auto w-full max-w-[34rem] lg:order-2"
          >
            <motion.div
              variants={{ hidden: { clipPath: 'inset(100% 0% 0% 0%)' }, shown: { clipPath: 'inset(0% 0% 0% 0%)' } }}
              transition={{ duration: 1.3, ease: EASE }}
              className="relative aspect-[4/5] overflow-hidden rounded-t-full rounded-b-[32px] bg-frost-900"
            >
              <motion.div style={{ y: imgY }} className="absolute -inset-y-[10%] inset-x-0">
                <Image
                  src="/images/editorial-tights.webp"
                  alt="جوراب‌شلواری مخملی و جوراب شفاف الارادشاپ برای زمستان"
                  fill
                  sizes="(max-width: 1024px) 92vw, 34rem"
                  placeholder="blur"
                  blurDataURL={blurOf('editorial-tights')}
                  className="object-cover saturate-[.8]"
                />
              </motion.div>
              {/* cold tint + condensation at the bottom */}
              <span className="absolute inset-0 bg-gradient-to-b from-frost-800/10 via-transparent to-frost-950/70 mix-blend-multiply" />
              <span className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-white/25 to-transparent backdrop-blur-[2px] [mask-image:linear-gradient(to_top,#000,transparent)]" />
            </motion.div>

            {/* warmth gauge */}
            <motion.div
              style={{ y: chipY }}
              className="glass-dark absolute -start-3 bottom-[12%] w-[13.5rem] rounded-[22px] p-4 shadow-float sm:-start-10"
            >
              <p className="text-[0.625rem] tracking-wide text-frost-300">دمای بیرون ← دمای پا</p>
              <div className="mt-1.5 flex items-baseline justify-between" dir="ltr">
                <span className="text-[1.5rem] font-extrabold text-frost-300">−۴°</span>
                <ArrowLeft className="size-4 rotate-180 text-frost-100/40" strokeWidth={1.6} />
                <span className="text-[1.5rem] font-extrabold text-white">۳۲°</span>
              </div>
              <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/10" dir="ltr">
                <motion.span
                  initial={{ scaleX: 0 }}
                  whileInView={{ scaleX: 1 }}
                  viewport={{ once: true }}
                  transition={{ duration: 1.6, delay: 0.4, ease: EASE }}
                  className="block h-full origin-left rounded-full bg-gradient-to-r from-frost-300 via-cream-200 to-blush-300"
                />
              </div>
              <p className="mt-2.5 text-[0.6875rem] leading-5 text-frost-100/65">گرمای پشم مرینوس، با ضخامت یک جوراب معمولی</p>
            </motion.div>

            <span className="absolute -end-2 top-[14%] flex size-16 animate-float items-center justify-center rounded-full border border-white/15 bg-white/[0.06] text-frost-100 backdrop-blur-md sm:-end-6 sm:size-20">
              <Snowflake className="size-7 animate-spin-slow sm:size-8" strokeWidth={1.2} />
            </span>
          </motion.div>
        </div>

        {/* slow outline ticker */}
        <div aria-hidden className="mask-x relative z-20 overflow-hidden border-t border-white/[0.07] py-5">
          <div className="flex w-max animate-marquee-reverse gap-12 whitespace-nowrap text-[2.25rem] font-black text-frost-100/20 sm:text-[3.25rem]">
            {Array.from({ length: 4 }).flatMap((_, k) =>
              ['پشم مرینوس', 'بافت مخملی', 'گرمای نرم', 'زمستان ۱۴۰۵'].map((w) => (
                <span key={`${k}-${w}`} className="text-outline flex items-center gap-12">
                  {w}
                  <Snowflake className="size-6 text-frost-300/40" strokeWidth={1.4} />
                </span>
              )),
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
