/**
 * Fit the largest crop box of a given aspect ratio inside an image, anchored
 * at the top-left corner.
 *
 * Naively clamping one dimension (the previous behaviour) breaks the requested
 * ratio: a 1:1 crop of a 900x600 image produced 900x600 because the width was
 * never reduced once the height hit the image edge. Always derive the second
 * dimension from the clamped one so the result keeps the exact ratio.
 */
export function fitAspectRatio(
  imageWidth: number,
  imageHeight: number,
  ratio: number
): { width: number; height: number } {
  if (!(imageWidth > 0) || !(imageHeight > 0) || !(ratio > 0)) {
    return { width: 0, height: 0 };
  }

  let width = Math.round(imageWidth);
  let height = Math.round(width / ratio);

  if (height > imageHeight) {
    height = Math.round(imageHeight);
    width = Math.round(height * ratio);
  }

  return {
    width: Math.min(Math.max(width, 1), imageWidth),
    height: Math.min(Math.max(height, 1), imageHeight),
  };
}
