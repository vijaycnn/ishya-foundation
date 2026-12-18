const baseURL = import.meta.env.VITE_API_BASE_URL_BACKEND + "/api";

// Files already uploaded: saving again after a failed save does not upload them twice
const uploaded = new WeakMap();

/**
 * Uploads a file (from prepareImage) to S3 and returns its URL.
 * Throws an Error with a user-facing message.
 */
export async function uploadImage(file) {
  if (uploaded.has(file)) return uploaded.get(file);

  const failed = `Unable to upload image "${file.name}". Please check your internet connection and try again.`;
  try {
    const res = await fetch(`${baseURL}/enquiry/generateUrl`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ fileName: file.name, fileType: file.type }),
    });
    const { uploadUrl, fileUrl } = await res.json();
    if (!res.ok || !uploadUrl) throw new Error("No upload URL");

    const put = await fetch(uploadUrl, {
      method: "PUT",
      headers: { "Content-Type": file.type },
      body: file,
    });
    if (!put.ok) throw new Error(`S3 responded ${put.status}`);

    uploaded.set(file, fileUrl.trim());
    return uploaded.get(file);
  } catch (err) {
    console.error("Image upload error:", err);
    throw new Error(failed);
  }
}
