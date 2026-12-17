// Banner image size rules + in-browser compression (no extra library).
//
//  - Up to MAX_UPLOAD_BYTES (5 MB): uploaded as is.
//  - Bigger than 5 MB but not above MAX_INPUT_BYTES (25 MB): resized to at most
//    MAX_DIMENSION px on the longest side and re-encoded (WebP, or JPEG where the
//    browser cannot encode WebP) with high quality first, lowering quality step
//    by step only until it fits in 5 MB.
//  - Above 25 MB, or cannot be brought under 5 MB: rejected with a message.
//  - GIF (animation would be lost) and SVG are never re-encoded: they must
//    already be 5 MB or less.

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
export const MAX_INPUT_BYTES = 25 * 1024 * 1024;
export const MAX_DIMENSION = 2560; // enough for full-width banners on large/retina screens
const MIN_DIMENSION = 1600;
const QUALITY_STEPS = [0.9, 0.85, 0.8, 0.75, 0.7];

export const BANNER_IMAGE_TYPES = ["image/jpeg", "image/jpg", "image/png", "image/webp", "image/gif"];
const NOT_COMPRESSIBLE = ["image/gif", "image/svg+xml"];

export const formatBytes = (bytes) => {
  if (!bytes && bytes !== 0) return "";
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

const loadImage = (file) =>
  new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("This image could not be read. Please try another file."));
    };
    img.src = url;
  });

const canvasToBlob = (canvas, type, quality) =>
  new Promise((resolve) => canvas.toBlob(resolve, type, quality));

const renameFile = (name, mime) => {
  const ext = mime === "image/webp" ? "webp" : "jpg";
  const base = name.replace(/\.[^.]+$/, "") || "banner";
  return `${base}.${ext}`;
};

/**
 * Returns { file, compressed, originalSize } or throws an Error with a
 * user-facing message.
 */
export async function prepareBannerImage(file) {
  if (!file) throw new Error("Please select an image.");

  if (!BANNER_IMAGE_TYPES.includes(file.type)) {
    throw new Error("Only JPG, PNG, WEBP or GIF images are allowed.");
  }

  if (file.size <= MAX_UPLOAD_BYTES) {
    return { file, compressed: false, originalSize: file.size };
  }

  if (NOT_COMPRESSIBLE.includes(file.type)) {
    throw new Error(
      `This ${file.type === "image/gif" ? "GIF" : "SVG"} is ${formatBytes(file.size)}. The limit is 5 MB and GIF/SVG files cannot be compressed.`
    );
  }

  if (file.size > MAX_INPUT_BYTES) {
    throw new Error(
      `File is too large (${formatBytes(file.size)}). Maximum allowed is ${formatBytes(MAX_INPUT_BYTES)}; images above 5 MB are compressed automatically.`
    );
  }

  const img = await loadImage(file);
  const longest = Math.max(img.naturalWidth, img.naturalHeight);
  let dimension = Math.min(longest, MAX_DIMENSION);

  // Prefer WebP (keeps transparency, smaller); fall back to JPEG.
  const probe = document.createElement("canvas");
  probe.width = probe.height = 1;
  const probeBlob = await canvasToBlob(probe, "image/webp", 0.9);
  const outType = probeBlob && probeBlob.type === "image/webp" ? "image/webp" : "image/jpeg";

  // Try high quality at full size first; shrink only if quality steps are not enough.
  for (;;) {
    const scale = dimension / longest;
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(img.naturalWidth * scale);
    canvas.height = Math.round(img.naturalHeight * scale);
    const ctx = canvas.getContext("2d");
    if (outType === "image/jpeg") {
      // JPEG has no transparency: paint white instead of black
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

    for (const quality of QUALITY_STEPS) {
      const blob = await canvasToBlob(canvas, outType, quality);
      if (blob && blob.size <= MAX_UPLOAD_BYTES) {
        return {
          file: new File([blob], renameFile(file.name, outType), { type: outType, lastModified: Date.now() }),
          compressed: true,
          originalSize: file.size,
        };
      }
    }

    if (dimension <= MIN_DIMENSION) break;
    dimension = Math.max(MIN_DIMENSION, Math.round(dimension * 0.85));
  }

  throw new Error(
    "This image cannot be compressed below 5 MB without visible quality loss. Please upload a smaller image."
  );
}
