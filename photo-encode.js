// Photo sizing for Firestore-stored images (Spark plan: no Cloud Storage).
// Each verification photo is saved twice: a small preview inside the
// submission document (what lists load) and a full image in its own
// document, read only when someone opens it.

export const FULL_MAX_SIDE = 1280;
export const FULL_MAX_CHARS = 380000;
export const PREVIEW_MAX_SIDE = 720;
export const PREVIEW_MAX_CHARS = 110000;
const QUALITIES = [0.72, 0.62, 0.52, 0.42, 0.34];

export function scaledSize(width, height, maxSide) {
  const scale = Math.min(1, maxSide / Math.max(width, height));
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
}

// encode(type, quality) returns a data URL. WebP is smaller at the same
// quality; browsers that cannot encode it (they return PNG) use JPEG.
// Steps quality down until the result fits, and throws if it never does.
export function encodeWithin(encode, maxChars) {
  const webp = encode("image/webp", QUALITIES[0]).startsWith("data:image/webp");
  const type = webp ? "image/webp" : "image/jpeg";
  for (const quality of QUALITIES) {
    const value = encode(type, quality);
    if (value.length <= maxChars) return value;
  }
  throw new Error("image-too-large");
}

function canvasFrom(source, width, height, maxSide) {
  const size = scaledSize(width, height, maxSide);
  const canvas = document.createElement("canvas");
  canvas.width = size.width;
  canvas.height = size.height;
  canvas.getContext("2d").drawImage(source, 0, 0, size.width, size.height);
  return canvas;
}

// Returns { full, preview } data URLs from a drawn canvas (already watermarked).
export function encodePhoto(canvas) {
  const full = canvasFrom(canvas, canvas.width, canvas.height, FULL_MAX_SIDE);
  const preview = canvasFrom(canvas, canvas.width, canvas.height, PREVIEW_MAX_SIDE);
  return {
    full: encodeWithin((type, quality) => full.toDataURL(type, quality), FULL_MAX_CHARS),
    preview: encodeWithin((type, quality) => preview.toDataURL(type, quality), PREVIEW_MAX_CHARS),
  };
}

// Picks what to show in a list: the preview, or the single image older
// submissions stored.
export function listImage(post) {
  return post?.previewDataUrl || post?.imageDataUrl || "";
}
