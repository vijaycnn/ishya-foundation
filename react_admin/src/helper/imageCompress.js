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

// ---------------------------------------------------------------------
// Common image preparation for upload forms (first used by Programs).
//
//  - Above 20 MB: rejected.
//  - Less than 1 MB: uploaded exactly as selected.
//  - 1 MB to 20 MB: re-encoded at high quality. Quality is lowered only as far
//    as needed to get within 3 MB, never below the last value in `qualities`.
//  - Never uploads more than 3 MB: rejected with a message instead.
//  - GIF / SVG are never re-encoded: they are uploaded as is up to 3 MB.
//
// To use it for another feature: <ImageUploadField /> for the input + preview and
// uploadImage() (helper/uploadImage.js) on save. Different limits can be passed as `rules`.
// ---------------------------------------------------------------------

const MB = 1024 * 1024;

export const IMAGE_RULES = {
  maxInputBytes: 20 * MB,
  compressFromBytes: 1 * MB,
  maxUploadBytes: 3 * MB,
  dimensions: [2560, 2048, 1920], // longest side in px, tried in this order
  qualities: [0.92, 0.88, 0.84, 0.8],
  tooBigText: "Image is too huge",
};

// Gallery: same process, but up to 5 MB after compression
export const GALLERY_IMAGE_RULES = {
  ...IMAGE_RULES,
  maxUploadBytes: 5 * MB,
  tooBigText: "Heavy image size",
};

// TIFF is not listed: browsers (admin preview and website visitors) cannot display it.
export const IMAGE_TYPES = [
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/svg+xml",
  "image/bmp",
];

/**
 * Validates and, when needed, compresses an image selected by the user.
 * Returns { file, compressed, originalSize } or throws an Error with a
 * user-facing message.
 */
export async function prepareImage(file, rules = IMAGE_RULES) {
  if (!file) throw new Error("Please select an image.");

  if (!IMAGE_TYPES.includes(file.type)) {
    throw new Error("Only JPG, PNG, WEBP, GIF, SVG and BMP images are allowed.");
  }
  if (file.size > rules.maxInputBytes) {
    throw new Error(
      `${rules.tooBigText} (${formatBytes(file.size)}). Maximum allowed size is ${rules.maxInputBytes / MB} MB.`
    );
  }

  const img = await loadImage(file); // also rejects damaged files
  const original = { file, compressed: false, originalSize: file.size };
  const fits = file.size <= rules.maxUploadBytes;

  if (file.size < rules.compressFromBytes) return original;

  if (NOT_COMPRESSIBLE.includes(file.type)) {
    if (fits) return original;
    throw new Error(
      `${rules.tooBigText} (${formatBytes(file.size)}). GIF and SVG files cannot be compressed, so they must be ${rules.maxUploadBytes / MB} MB or less.`
    );
  }

  const longest = Math.max(img.naturalWidth, img.naturalHeight);
  // Never enlarge; skip repeated sizes for images smaller than the limits
  const sizes = [...new Set(rules.dimensions.map((d) => Math.min(d, longest)))];

  for (const size of sizes) {
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round((img.naturalWidth * size) / longest));
    canvas.height = Math.max(1, Math.round((img.naturalHeight * size) / longest));
    const ctx = canvas.getContext("2d");
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

    for (const quality of rules.qualities) {
      let blob = await canvasToBlob(canvas, "image/webp", quality);
      if (blob?.type !== "image/webp") {
        // Browser cannot write WebP: use JPEG, with white instead of black behind transparency
        ctx.globalCompositeOperation = "destination-over";
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.globalCompositeOperation = "source-over";
        blob = await canvasToBlob(canvas, "image/jpeg", quality);
      }
      if (!blob || blob.size > rules.maxUploadBytes) continue;

      // Already well compressed: re-encoding would only lose quality
      if (fits && blob.size >= file.size) return original;

      return {
        file: new File([blob], renameFile(file.name, blob.type), {
          type: blob.type,
          lastModified: Date.now(),
        }),
        compressed: true,
        originalSize: file.size,
      };
    }
  }

  if (fits) return original;
  throw new Error(
    `${rules.tooBigText}. It cannot be reduced to ${rules.maxUploadBytes / MB} MB without losing quality. Please upload a smaller image.`
  );
}
