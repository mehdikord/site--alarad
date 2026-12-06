'use client';

import * as React from 'react';
import Image from 'next/image';
import { motion, useReducedMotion } from 'framer-motion';

const EASE = [0.22, 1, 0.36, 1] as const;

/**
 * Cinematic category banner: large rounded image that opens from a soft inset (clip-path)
 * while the photo settles from a slight zoom. Overlay content is passed as children.
 */
export function CategoryHero({
  image,
  blur,
  alt,
  children,
}: {
  image: string;
  blur?: string;
  alt: string;
  children: React.ReactNode;
}) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      initial={{ clipPath: 'inset(6% 5% 6% 5% round 36px)' }}
      animate={{ clipPath: 'inset(0% 0% 0% 0% round 28px)' }}
      transition={reduce ? { duration: 0 } : { duration: 1.1, ease: EASE }}
      className="grain relative isolate overflow-hidden rounded-[28px] bg-night-900"
    >
      <div className="relative aspect-square w-full min-[420px]:aspect-[5/4] sm:aspect-[16/8] lg:aspect-[16/6.4]">
        <motion.div
          initial={{ scale: 1.14 }}
          animate={{ scale: 1 }}
          transition={reduce ? { duration: 0 } : { duration: 1.6, ease: EASE }}
          className="absolute inset-0"
        >
          <Image
            src={image}
            alt={alt}
            fill
            priority
            sizes="(max-width: 1280px) 100vw, 1216px"
            placeholder={blur ? 'blur' : 'empty'}
            blurDataURL={blur || undefined}
            className="object-cover"
          />
        </motion.div>
        {/* legibility veils */}
        <div className="absolute inset-0 bg-gradient-to-t from-night-950/85 via-night-950/25 to-transparent" aria-hidden />
        <div className="absolute inset-0 bg-gradient-to-l from-night-950/45 via-transparent to-transparent max-sm:hidden" aria-hidden />
        <div className="absolute inset-x-0 bottom-0 p-5 sm:p-9 lg:p-12">{children}</div>
      </div>
    </motion.div>
  );
}
