import { describe, expect, it } from 'vitest';
import { computeContainedImageRect, computeMagnifierGeometry } from './magnifier-math';

describe('PDP magnifier pure math', () => {
  it('computes centered lens and background position at image center', () => {
    const geom = computeMagnifierGeometry({
      cursorX: 200,
      cursorY: 300,
      containerWidth: 400,
      containerHeight: 600,
      naturalWidth: 1200,
      naturalHeight: 1800,
      lensSize: 160,
      configuredZoom: 2.5,
      minEffectiveZoom: 1.2,
    });

    expect(geom.visible).toBe(true);
    expect(geom.effectiveZoom).toBe(2.5);
    expect(geom.lensLeft).toBe(120);
    expect(geom.lensTop).toBe(220);
    expect(geom.bgWidth).toBe(1000);
    expect(geom.bgHeight).toBe(1500);
    // Center of 1000x1500 zoomed image minus halfLens (80)
    expect(geom.bgPosX).toBe(-420);
    expect(geom.bgPosY).toBe(-670);
  });

  it('clamps lens strictly inside image bounds on all 4 corners', () => {
    const base = {
      containerWidth: 400,
      containerHeight: 600,
      naturalWidth: 1200,
      naturalHeight: 1800,
      lensSize: 160,
      configuredZoom: 2.5,
      minEffectiveZoom: 1.2,
    };

    const topLeft = computeMagnifierGeometry({ ...base, cursorX: 5, cursorY: 5 });
    expect(topLeft.visible).toBe(true);
    expect(topLeft.lensLeft).toBe(0);
    expect(topLeft.lensTop).toBe(0);

    const topRight = computeMagnifierGeometry({ ...base, cursorX: 395, cursorY: 5 });
    expect(topRight.visible).toBe(true);
    expect(topRight.lensLeft).toBe(240);
    expect(topRight.lensTop).toBe(0);

    const bottomLeft = computeMagnifierGeometry({ ...base, cursorX: 5, cursorY: 595 });
    expect(bottomLeft.visible).toBe(true);
    expect(bottomLeft.lensLeft).toBe(0);
    expect(bottomLeft.lensTop).toBe(440);

    const bottomRight = computeMagnifierGeometry({ ...base, cursorX: 395, cursorY: 595 });
    expect(bottomRight.visible).toBe(true);
    expect(bottomRight.lensLeft).toBe(240);
    expect(bottomRight.lensTop).toBe(440);
  });

  it('caps effective zoom by natural image resolution', () => {
    const geom = computeMagnifierGeometry({
      cursorX: 200,
      cursorY: 300,
      containerWidth: 400,
      containerHeight: 600,
      naturalWidth: 640, // 640 / 400 = 1.6x max
      naturalHeight: 960,
      lensSize: 160,
      configuredZoom: 2.5,
      minEffectiveZoom: 1.2,
    });

    expect(geom.visible).toBe(true);
    expect(geom.effectiveZoom).toBeCloseTo(1.6, 5);
  });

  it('hides lens when effective zoom falls below minEffectiveZoom (1.2)', () => {
    const geom = computeMagnifierGeometry({
      cursorX: 200,
      cursorY: 300,
      containerWidth: 400,
      containerHeight: 600,
      naturalWidth: 440, // 1.1x < 1.2
      naturalHeight: 660,
      lensSize: 160,
      configuredZoom: 2.5,
      minEffectiveZoom: 1.2,
    });

    expect(geom.visible).toBe(false);
  });

  it('handles object-contain letterboxing and hides lens in empty margin', () => {
    // 600x600 container holding a 3:4 portrait image (rendered 450x600, left margin 75px)
    const rect = computeContainedImageRect(600, 600, 900, 1200);
    expect(rect).toEqual({ left: 75, top: 0, width: 450, height: 600 });

    const inMargin = computeMagnifierGeometry({
      cursorX: 30,
      cursorY: 300,
      containerWidth: 600,
      containerHeight: 600,
      naturalWidth: 900,
      naturalHeight: 1200,
      lensSize: 160,
      configuredZoom: 2.5,
      minEffectiveZoom: 1.2,
    });
    expect(inMargin.visible).toBe(false);

    const onImageLeftEdge = computeMagnifierGeometry({
      cursorX: 80,
      cursorY: 300,
      containerWidth: 600,
      containerHeight: 600,
      naturalWidth: 900,
      naturalHeight: 1200,
      lensSize: 160,
      configuredZoom: 2.5,
      minEffectiveZoom: 1.2,
    });
    expect(onImageLeftEdge.visible).toBe(true);
    expect(onImageLeftEdge.lensLeft).toBe(75);
    expect(onImageLeftEdge.effectiveZoom).toBe(2);
  });

  it('hides lens when container or image dimensions are invalid', () => {
    const geom = computeMagnifierGeometry({
      cursorX: 10,
      cursorY: 10,
      containerWidth: 0,
      containerHeight: 0,
      naturalWidth: 1000,
      naturalHeight: 1000,
      lensSize: 160,
      configuredZoom: 2.5,
      minEffectiveZoom: 1.2,
    });

    expect(geom.visible).toBe(false);
  });
});
