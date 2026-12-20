'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, LazyMotion, domAnimation, m, useReducedMotion } from 'framer-motion';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { HomeBannerDto } from '@/features/home/types';
import { HeroSlide } from './hero-slide';

export interface HeroCarouselEmblaProps {
  banners: HomeBannerDto[];
}

const AUTOPLAY_INTERVAL_MS = 5500;
const SHATTER_DURATION_MS = 900;

interface GlassShard {
  id: string;
  clipPath: string;
  exitX: number;
  exitY: number;
  exitRotate: number;
  delay: number;
}

/**
 * 6 seamless polygonal mirror-glass facets covering 100% of the banner rectangle.
 * On slide transition, each facet fractures outward with a mirror-glint reflection
 * to reveal the incoming banner beneath.
 */
const GLASS_SHARDS: readonly GlassShard[] = [
  {
    id: 'tl',
    clipPath: 'polygon(0% 0%, 38% 0%, 26% 52%, 0% 46%)',
    exitX: -72,
    exitY: -54,
    exitRotate: -7,
    delay: 0,
  },
  {
    id: 'tc',
    clipPath: 'polygon(38% 0%, 72% 0%, 62% 48%, 26% 52%)',
    exitX: -12,
    exitY: -68,
    exitRotate: 4,
    delay: 0.03,
  },
  {
    id: 'tr',
    clipPath: 'polygon(72% 0%, 100% 0%, 100% 54%, 62% 48%)',
    exitX: 76,
    exitY: -48,
    exitRotate: 8,
    delay: 0.06,
  },
  {
    id: 'bl',
    clipPath: 'polygon(0% 46%, 26% 52%, 34% 100%, 0% 100%)',
    exitX: -68,
    exitY: 58,
    exitRotate: 6,
    delay: 0.04,
  },
  {
    id: 'bc',
    clipPath: 'polygon(26% 52%, 62% 48%, 70% 100%, 34% 100%)',
    exitX: 14,
    exitY: 72,
    exitRotate: -5,
    delay: 0.07,
  },
  {
    id: 'br',
    clipPath: 'polygon(62% 48%, 100% 54%, 100% 100%, 70% 100%)',
    exitX: 78,
    exitY: 60,
    exitRotate: -8,
    delay: 0.09,
  },
] as const;

export function HeroCarouselEmbla({ banners }: HeroCarouselEmblaProps) {
  const prefersReducedMotion = useReducedMotion();
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [shattering, setShattering] = useState<{
    banner: HomeBannerDto;
    transitionId: number;
    direction: 1 | -1;
  } | null>(null);
  const [isPaused, setIsPaused] = useState(false);

  const transitionSeqRef = useRef(0);
  const shatterTimerRef = useRef<number | null>(null);
  const touchStartXRef = useRef<number | null>(null);

  const total = banners.length;

  const goTo = useCallback(
    (nextIdx: number, direction: 1 | -1 = 1) => {
      if (total <= 1) return;
      const normalized = ((nextIdx % total) + total) % total;
      if (normalized === selectedIndex) return;

      const outgoing = banners[selectedIndex];
      if (outgoing && !prefersReducedMotion) {
        transitionSeqRef.current += 1;
        setShattering({
          banner: outgoing,
          transitionId: transitionSeqRef.current,
          direction,
        });
        if (shatterTimerRef.current !== null) {
          window.clearTimeout(shatterTimerRef.current);
        }
        shatterTimerRef.current = window.setTimeout(() => {
          setShattering(null);
          shatterTimerRef.current = null;
        }, SHATTER_DURATION_MS);
      } else {
        setShattering(null);
      }

      setSelectedIndex(normalized);
    },
    [banners, prefersReducedMotion, selectedIndex, total]
  );

  const goNext = useCallback(() => goTo(selectedIndex + 1, 1), [goTo, selectedIndex]);
  const goPrev = useCallback(() => goTo(selectedIndex - 1, -1), [goTo, selectedIndex]);

  // Automatic slideshow rotation (pauses on hover/focus/hidden tab)
  useEffect(() => {
    if (total <= 1 || isPaused) return;

    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        goNext();
      }
    }, AUTOPLAY_INTERVAL_MS);

    return () => window.clearInterval(timer);
  }, [goNext, isPaused, total]);

  useEffect(() => {
    return () => {
      if (shatterTimerRef.current !== null) {
        window.clearTimeout(shatterTimerRef.current);
      }
    };
  }, []);

  const currentBanner = banners[selectedIndex] ?? banners[0];
  if (!currentBanner) return null;

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    touchStartXRef.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    if (touchStartXRef.current === null) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartXRef.current;
    const delta = endX - touchStartXRef.current;
    touchStartXRef.current = null;
    if (Math.abs(delta) > 45) {
      if (delta < 0) goNext();
      else goPrev();
    }
  };

  return (
    <LazyMotion features={domAnimation}>
      <div
        className="relative overflow-hidden"
        role="region"
        aria-roledescription="carousel"
        aria-label="Featured campaigns"
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
        onFocusCapture={() => setIsPaused(true)}
        onBlurCapture={() => setIsPaused(false)}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        {/* Incoming / active slide with subtle depth zoom-settle */}
        <div className="relative">
          <m.div
            key={currentBanner.id}
            initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0.55, scale: 1.04 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{
              duration: prefersReducedMotion ? 0.2 : 0.75,
              ease: [0.22, 1, 0.36, 1],
            }}
          >
            <HeroSlide banner={currentBanner} isFirst={selectedIndex === 0} />
          </m.div>

          {/* Mirror-glass shatter overlay of the outgoing slide */}
          <AnimatePresence>
            {shattering && !prefersReducedMotion ? (
              <div
                key={`shatter-${shattering.transitionId}`}
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 z-10 overflow-hidden"
              >
                {GLASS_SHARDS.map((shard) => {
                  const dir = shattering.direction;
                  return (
                    <m.div
                      key={shard.id}
                      initial={{ opacity: 1, x: 0, y: 0, rotate: 0, scale: 1 }}
                      animate={{
                        opacity: 0,
                        x: shard.exitX * dir,
                        y: shard.exitY,
                        rotate: shard.exitRotate * dir,
                        scale: 0.92,
                      }}
                      transition={{
                        duration: 0.78,
                        delay: shard.delay,
                        ease: [0.32, 0.72, 0, 1],
                      }}
                      style={{ clipPath: shard.clipPath }}
                      className="absolute inset-0 will-change-transform"
                    >
                      <HeroSlide banner={shattering.banner} isFirst={false} />
                      {/* Mirror-glass reflective edge sheen on each fractured shard */}
                      <div className="absolute inset-0 bg-gradient-to-br from-white/35 via-transparent to-black/15 mix-blend-overlay" />
                    </m.div>
                  );
                })}

                {/* Fast prism mirror-light reflection sweep */}
                <m.div
                  initial={{ x: '-110%', opacity: 0.75 }}
                  animate={{ x: '130%', opacity: 0 }}
                  transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
                  className="absolute inset-y-0 left-0 w-1/2 -skew-x-12 bg-gradient-to-r from-transparent via-white/40 to-transparent"
                />
              </div>
            ) : null}
          </AnimatePresence>
        </div>

        <button
          type="button"
          onClick={goPrev}
          aria-label="Previous slide"
          className="absolute top-1/2 left-4 z-20 hidden h-11 w-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-border bg-background/85 text-foreground shadow-sm backdrop-blur-xs transition-colors hover:bg-background sm:inline-flex"
        >
          <ChevronLeft className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={goNext}
          aria-label="Next slide"
          className="absolute top-1/2 right-4 z-20 hidden h-11 w-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-border bg-background/85 text-foreground shadow-sm backdrop-blur-xs transition-colors hover:bg-background sm:inline-flex"
        >
          <ChevronRight className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
        </button>

        <div className="absolute inset-x-0 bottom-4 z-20 flex items-center justify-center gap-2">
          {banners.map((banner, idx) => (
            <button
              key={banner.id}
              type="button"
              onClick={() => goTo(idx, idx > selectedIndex ? 1 : -1)}
              aria-label={`Go to slide ${idx + 1}`}
              aria-current={idx === selectedIndex ? 'true' : undefined}
              className={`h-2 cursor-pointer rounded-full transition-all ${
                idx === selectedIndex ? 'w-6 bg-foreground' : 'w-2 bg-foreground/35'
              }`}
            />
          ))}
        </div>
      </div>
    </LazyMotion>
  );
}
