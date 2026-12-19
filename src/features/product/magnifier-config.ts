export type MagnifierShape = 'circle' | 'square';

/**
 * Single-source configuration for the PDP hover magnifier lens.
 */
export const MAGNIFIER_CONFIG = {
  shape: 'circle' as MagnifierShape,
  sizePx: 160,
  zoom: 2.5,
  minEffectiveZoom: 1.2,
} as const;
