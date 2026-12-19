'use client';

import { useEffect, useRef, useState } from 'react';
import { MAGNIFIER_CONFIG } from '../magnifier-config';
import { computeMagnifierGeometry } from '../magnifier-math';
import { cn } from '@/lib/utils';

export interface PdpMagnifierLensProps {
  /** Ref to the stage container wrapping the main product image. */
  stageRef: React.RefObject<HTMLDivElement | null>;
  /** Last known pointer coordinates on the stage, used to position immediately after lazy load. */
  lastPointerRef?: React.RefObject<{ clientX: number; clientY: number } | null>;
  /** Display image URL currently shown in the gallery. */
  imageUrl: string;
  /** High-resolution zoom image URL (preloaded only after first hover). */
  zoomUrl?: string | null;
}

interface LoadedImageMeta {
  key: string;
  src: string;
  naturalWidth: number;
  naturalHeight: number;
}

/**
 * Lazy-loaded hover magnifier lens for the PDP gallery.
 * Mounted only after the first hover-capable pointerenter on the stage,
 * so touch devices and initial page loads pay zero JS/image cost.
 * Uses imperative CSSOM updates (zero inline style tags -> 0 CSP violations).
 */
export function PdpMagnifierLens({
  stageRef,
  lastPointerRef,
  imageUrl,
  zoomUrl,
}: PdpMagnifierLensProps) {
  const lensRef = useRef<HTMLDivElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const [loaded, setLoaded] = useState<LoadedImageMeta | null>(null);
  const [visibility, setVisibility] = useState<{ key: string; visible: boolean }>({
    key: '',
    visible: false,
  });

  const highResSrc = zoomUrl || imageUrl;
  const currentLoaded = loaded && loaded.key === highResSrc ? loaded : null;
  const isLoading = currentLoaded === null;
  const isVisible =
    visibility.key === highResSrc && visibility.visible && currentLoaded !== null;

  // Preload high-res image on mount / active image switch (never before first hover)
  useEffect(() => {
    let cancelled = false;

    const preload = (src: string, fallbackSrc?: string) => {
      const img = new window.Image();
      img.decoding = 'async';
      img.onload = () => {
        if (cancelled) return;
        setLoaded({
          key: highResSrc,
          src,
          naturalWidth: img.naturalWidth,
          naturalHeight: img.naturalHeight,
        });
      };
      img.onerror = () => {
        if (cancelled) return;
        if (fallbackSrc && fallbackSrc !== src) {
          preload(fallbackSrc);
        } else {
          setLoaded(null);
        }
      };
      img.src = src;
    };

    preload(highResSrc, imageUrl);

    return () => {
      cancelled = true;
    };
  }, [highResSrc, imageUrl]);

  // Attach pointer listeners to the stage container
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;

    const updateLens = (clientX: number, clientY: number) => {
      const lens = lensRef.current;
      if (!lens || !currentLoaded) {
        setVisibility({ key: highResSrc, visible: false });
        return;
      }

      const rect = stage.getBoundingClientRect();
      const geom = computeMagnifierGeometry({
        cursorX: clientX - rect.left,
        cursorY: clientY - rect.top,
        containerWidth: rect.width,
        containerHeight: rect.height,
        naturalWidth: currentLoaded.naturalWidth,
        naturalHeight: currentLoaded.naturalHeight,
        lensSize: MAGNIFIER_CONFIG.sizePx,
        configuredZoom: MAGNIFIER_CONFIG.zoom,
        minEffectiveZoom: MAGNIFIER_CONFIG.minEffectiveZoom,
      });

      if (!geom.visible) {
        setVisibility({ key: highResSrc, visible: false });
        return;
      }

      lens.style.width = `${MAGNIFIER_CONFIG.sizePx}px`;
      lens.style.height = `${MAGNIFIER_CONFIG.sizePx}px`;
      lens.style.transform = `translate3d(${geom.lensLeft}px, ${geom.lensTop}px, 0)`;
      lens.style.backgroundImage = `url("${currentLoaded.src.replace(/"/g, '\\"')}")`;
      lens.style.backgroundSize = `${geom.bgWidth}px ${geom.bgHeight}px`;
      lens.style.backgroundPosition = `${geom.bgPosX}px ${geom.bgPosY}px`;
      setVisibility({ key: highResSrc, visible: true });
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') {
        setVisibility({ key: highResSrc, visible: false });
        return;
      }
      // Hide lens while hovering over gallery prev/next controls
      if (e.target instanceof Element && e.target.closest('button')) {
        setVisibility({ key: highResSrc, visible: false });
        return;
      }
      const { clientX, clientY } = e;
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
      }
      rafRef.current = window.requestAnimationFrame(() => {
        rafRef.current = null;
        updateLens(clientX, clientY);
      });
    };

    const handlePointerLeave = () => {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      if (lastPointerRef) {
        lastPointerRef.current = null;
      }
      setVisibility({ key: highResSrc, visible: false });
    };

    stage.addEventListener('pointermove', handlePointerMove, { passive: true });
    stage.addEventListener('pointerleave', handlePointerLeave);

    // If the user is already hovering when the lazy chunk + high-res image finishes loading,
    // position the lens immediately via rAF (not synchronously in the effect body).
    if (currentLoaded && lastPointerRef?.current && stage.matches(':hover')) {
      const { clientX, clientY } = lastPointerRef.current;
      rafRef.current = window.requestAnimationFrame(() => {
        rafRef.current = null;
        updateLens(clientX, clientY);
      });
    }

    return () => {
      stage.removeEventListener('pointermove', handlePointerMove);
      stage.removeEventListener('pointerleave', handlePointerLeave);
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [stageRef, lastPointerRef, currentLoaded, highResSrc]);

  return (
    <div
      ref={lensRef}
      data-pdp-magnifier-lens
      data-magnifier-visible={isVisible ? 'true' : 'false'}
      data-magnifier-loading={isLoading ? 'true' : 'false'}
      aria-hidden="true"
      className={cn(
        'pointer-events-none absolute top-0 left-0 z-10 border-2 border-card bg-surface bg-no-repeat shadow-lg ring-1 ring-border/80 transition-opacity duration-150',
        MAGNIFIER_CONFIG.shape === 'circle' ? 'rounded-full' : 'rounded-md',
        isVisible ? 'opacity-100' : 'opacity-0'
      )}
    />
  );
}
