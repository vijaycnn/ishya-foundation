// In-browser video compression (WebCodecs, through the "mediabunny" library, which is
// downloaded only when a video is actually compressed).
//
//  - MP4 / MOV only. Other formats are left as they are.
//  - Output: MP4 (H.264), at most 1920 px on the longest side, same frame rate, original
//    audio copied without any change.
//  - The original is kept whenever compression is not clearly safe and useful: the video is
//    already at a web bitrate, is HDR, the browser cannot encode it, it takes too long, or
//    the result is not at least 10% smaller.

const MAX_SIDE = 1920;
const BITS_PER_PIXEL = 0.08; // about 5 Mbps for 1080p at 30 fps
const MAX_TIME_MS = 5 * 60 * 1000;

const even = (n) => Math.max(2, Math.round(n / 2) * 2); // H.264 needs even dimensions

const describe = async (lib, blob) => {
  const input = new lib.Input({ source: new lib.BlobSource(blob), formats: [lib.MP4, lib.QTFF] });
  const track = await input.getPrimaryVideoTrack();
  if (!track) return null;
  return {
    input,
    track,
    duration: await input.computeDuration(),
    width: await track.getDisplayWidth(),
    height: await track.getDisplayHeight(),
  };
};

/**
 * @param {File} file
 * @returns {Promise<File>} smaller MP4, or the same `file` when it is better left alone
 */
export async function compressVideo(file) {
  if (!["video/mp4", "video/quicktime"].includes(file.type) || typeof VideoEncoder === "undefined") {
    return file;
  }

  let timer;
  try {
    const lib = await import("mediabunny");
    const source = await describe(lib, file);
    if (!source || !source.duration || (await source.track.hasHighDynamicRange())) return file;

    const scale = Math.min(1, MAX_SIDE / Math.max(source.width, source.height));
    const width = even(source.width * scale);
    const height = even(source.height * scale);
    const { averagePacketRate } = await source.track.computePacketStats(200);
    const bitrate = Math.round(width * height * Math.min(averagePacketRate || 30, 60) * BITS_PER_PIXEL);

    // Already compressed well: encoding it again would only cost quality
    if ((file.size * 8) / source.duration < bitrate * 1.25) return file;

    const output = new lib.Output({
      format: new lib.Mp4OutputFormat({ fastStart: "in-memory" }), // starts playing while downloading
      target: new lib.BufferTarget(),
    });
    const conversion = await lib.Conversion.init({
      input: source.input,
      output,
      video: { codec: "avc", width, height, fit: "fill", bitrate, forceTranscode: true },
      showWarnings: false,
    });
    // A track (e.g. the sound) that cannot be kept means the result would be incomplete
    if (!conversion.isValid || conversion.discardedTracks.length > 0) return file;

    timer = setTimeout(() => conversion.cancel(), MAX_TIME_MS);
    await conversion.execute();

    const name = `${file.name.replace(/\.[^.]+$/, "") || "video"}.mp4`;
    const result = new File([output.target.buffer], name, { type: "video/mp4", lastModified: Date.now() });
    if (result.size >= file.size * 0.9) return file;

    // Make sure the new file is readable and complete before it replaces the original
    const check = await describe(lib, result);
    return check && Math.abs(check.duration - source.duration) < 0.5 ? result : file;
  } catch (err) {
    console.warn("Video not compressed, original is used:", err?.message);
    return file;
  } finally {
    clearTimeout(timer);
  }
}
