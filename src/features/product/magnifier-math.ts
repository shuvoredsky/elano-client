export interface ContainedImageRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface MagnifierInput {
  /** Cursor X relative to the stage container left edge (px). */
  cursorX: number;
  /** Cursor Y relative to the stage container top edge (px). */
  cursorY: number;
  /** Stage container width (px). */
  containerWidth: number;
  /** Stage container height (px). */
  containerHeight: number;
  /** Natural pixel width of the loaded high-res image. */
  naturalWidth: number;
  /** Natural pixel height of the loaded high-res image. */
  naturalHeight: number;
  /** Lens diameter / side length (px). */
  lensSize: number;
  /** Configured target zoom multiplier (e.g. 2.5). */
  configuredZoom: number;
  /** Minimum effective zoom required to show the lens (e.g. 1.2). */
  minEffectiveZoom: number;
}

export interface MagnifierGeometry {
  visible: boolean;
  effectiveZoom: number;
  lensLeft: number;
  lensTop: number;
  bgWidth: number;
  bgHeight: number;
  bgPosX: number;
  bgPosY: number;
}

const HIDDEN_GEOMETRY: MagnifierGeometry = {
  visible: false,
  effectiveZoom: 1,
  lensLeft: 0,
  lensTop: 0,
  bgWidth: 0,
  bgHeight: 0,
  bgPosX: 0,
  bgPosY: 0,
};

function clamp(value: number, min: number, max: number): number {
  if (max < min) return min;
  return Math.min(Math.max(value, min), max);
}

/**
 * Computes the rendered image rectangle for an `object-contain object-center` image
 * inside a container of size `containerWidth × containerHeight`.
 */
export function computeContainedImageRect(
  containerWidth: number,
  containerHeight: number,
  naturalWidth: number,
  naturalHeight: number
): ContainedImageRect | null {
  if (
    containerWidth <= 0 ||
    containerHeight <= 0 ||
    naturalWidth <= 0 ||
    naturalHeight <= 0
  ) {
    return null;
  }

  const containerRatio = containerWidth / containerHeight;
  const imageRatio = naturalWidth / naturalHeight;

  let width: number;
  let height: number;

  if (imageRatio > containerRatio) {
    width = containerWidth;
    height = containerWidth / imageRatio;
  } else {
    height = containerHeight;
    width = containerHeight * imageRatio;
  }

  return {
    left: (containerWidth - width) / 2,
    top: (containerHeight - height) / 2,
    width,
    height,
  };
}

/**
 * Pure geometry calculation for the PDP hover magnifier lens.
 * Clamps the lens strictly inside the rendered image bounds and caps zoom to
 * native image resolution so low-resolution images are never over-magnified.
 */
export function computeMagnifierGeometry(input: MagnifierInput): MagnifierGeometry {
  const {
    cursorX,
    cursorY,
    containerWidth,
    containerHeight,
    naturalWidth,
    naturalHeight,
    lensSize,
    configuredZoom,
    minEffectiveZoom,
  } = input;

  if (lensSize <= 0 || configuredZoom <= 1) {
    return HIDDEN_GEOMETRY;
  }

  const imgRect = computeContainedImageRect(
    containerWidth,
    containerHeight,
    naturalWidth,
    naturalHeight
  );

  if (!imgRect || imgRect.width < lensSize * 0.5 || imgRect.height < lensSize * 0.5) {
    return HIDDEN_GEOMETRY;
  }

  // Cursor must be over the actual visible image area (not letterbox margins)
  if (
    cursorX < imgRect.left ||
    cursorX > imgRect.left + imgRect.width ||
    cursorY < imgRect.top ||
    cursorY > imgRect.top + imgRect.height
  ) {
    return HIDDEN_GEOMETRY;
  }

  const maxNativeZoom = Math.min(naturalWidth / imgRect.width, naturalHeight / imgRect.height);
  const effectiveZoom = Math.min(configuredZoom, maxNativeZoom);

  if (effectiveZoom < minEffectiveZoom) {
    return HIDDEN_GEOMETRY;
  }

  const halfLens = lensSize / 2;

  const lensLeft =
    imgRect.width <= lensSize
      ? imgRect.left + (imgRect.width - lensSize) / 2
      : clamp(cursorX - halfLens, imgRect.left, imgRect.left + imgRect.width - lensSize);

  const lensTop =
    imgRect.height <= lensSize
      ? imgRect.top + (imgRect.height - lensSize) / 2
      : clamp(cursorY - halfLens, imgRect.top, imgRect.top + imgRect.height - lensSize);

  const relX = cursorX - imgRect.left;
  const relY = cursorY - imgRect.top;

  const bgWidth = imgRect.width * effectiveZoom;
  const bgHeight = imgRect.height * effectiveZoom;

  const bgPosX = -(relX * effectiveZoom - halfLens);
  const bgPosY = -(relY * effectiveZoom - halfLens);

  return {
    visible: true,
    effectiveZoom,
    lensLeft,
    lensTop,
    bgWidth,
    bgHeight,
    bgPosX,
    bgPosY,
  };
}
