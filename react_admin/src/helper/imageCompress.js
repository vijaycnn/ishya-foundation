// In-browser image compression (no extra library).
//
// compressImage(): used for every image uploaded from admin.
//  - Up to SKIP_COMPRESS_BYTES (500 KB): uploaded as is.
//  - Bigger: resized to at most MAX_DIMENSION px on the longest side and re-encoded with
//    high quality. JPEG stays JPEG and WebP stays WebP; PNG / BMP become WebP, which keeps
//    transparency. The original is kept if the result is not at least 10% smaller.
//  - GIF, SVG, TIFF and animated PNG / WebP are never re-encoded.
//
// prepareBannerImage(): the same, plus the banner limits:
//  - The result must fit in MAX_UPLOAD_BYTES (5 MB); quality is lowered step by step only
//    until it does.
//  - Above MAX_INPUT_BYTES (25 MB), or cannot be brought under 5 MB: rejected with a message.

export const SKIP_COMPRESS_BYTES = 500 * 1024;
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

const OUTPUT_TYPES = {
  "image/jpeg": "image/jpeg",
  "image/jpg": "image/jpeg",
  "image/webp": "image/webp",
  "image/png": "image/webp",
  "image/bmp": "image/webp",
};
const OUTPUT_QUALITY = { "image/jpeg": 0.85, "image/webp": 0.88 };

// Animated PNG / WebP: a canvas would keep only the first frame
const isAnimated = async (file) => {
  if (!["image/png", "image/webp"].includes(file.type)) return false;
  const start = new TextDecoder("latin1").decode(await file.slice(0, 64 * 1024).arrayBuffer());
  return start.includes(file.type === "image/png" ? "acTL" : "ANIM");
};

/**
 * Returns a smaller copy of the image, or the same `file` when it is small already, cannot
 * be re-encoded safely, or would not get smaller. Never throws.
 */
export async function compressImage(file) {
  const type = OUTPUT_TYPES[file.type];
  if (!type || file.size <= SKIP_COMPRESS_BYTES) return file;

  try {
    if (await isAnimated(file)) return file;

    const img = await loadImage(file);
    const longest = Math.max(img.naturalWidth, img.naturalHeight);
    const shortest = Math.min(img.naturalWidth, img.naturalHeight);
    // Very long or wide images (infographics, panoramas) keep their size to stay readable
    const scale = longest / shortest > 3 ? 1 : Math.min(1, MAX_DIMENSION / longest);

    const canvas = document.createElement("canvas");
    canvas.width = Math.round(img.naturalWidth * scale);
    canvas.height = Math.round(img.naturalHeight * scale);
    const ctx = canvas.getContext("2d");
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

    const blob = await canvasToBlob(canvas, type, OUTPUT_QUALITY[type]);
    // Browsers that cannot encode `type` return another one
    if (!blob || blob.type !== type || blob.size >= file.size * 0.9) return file;
    return new File([blob], renameFile(file.name, type), { type, lastModified: Date.now() });
  } catch (err) {
    console.warn("Image not compressed, original is used:", err?.message);
    return file;
  }
}

/**
 * Returns { file, compressed, originalSize } or throws an Error with a
 * user-facing message.
 */
export async function prepareBannerImage(file) {
  if (!file) throw new Error("Please select an image.");

  if (!BANNER_IMAGE_TYPES.includes(file.type)) {
    throw new Error("Only JPG, PNG, WEBP or GIF images are allowed.");
  }

  if (file.size <= MAX_INPUT_BYTES) {
    const ready = await compressImage(file);
    if (ready.size <= MAX_UPLOAD_BYTES) {
      return { file: ready, compressed: ready !== file, originalSize: file.size };
    }
  }

  if (NOT_COMPRESSIBLE.includes(file.type)) {
    throw new Error(
      `This ${file.type === "image/gif" ? "GIF" : "SVG"} is ${formatBytes(file.size)}. The limit is 5 MB and GIF/SVG files cannot be compressed.`
    );
  }

  if (file.size > MAX_INPUT_BYTES) {
    throw new Error(
      `File is too large (${formatBytes(file.size)}). Maximum allowed is ${formatBytes(MAX_INPUT_BYTES)}; images above 500 KB are compressed automatically.`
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
