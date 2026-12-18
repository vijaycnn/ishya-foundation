import { S3Client, PutObjectCommand, GetObjectCommand, DeleteObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import path from "path";
import { randomBytes } from "crypto";

const s3 = new S3Client({
  region: process.env.AWS_REGION,  // Role credentials auto-used
});

export const generateUploadUrl = async (req, res) => {
  try {
    const { fileName, fileType } = req.body;
    const ext = path.extname(fileName);

    // const key = `uploads/${crypto.randomUUID()}${ext}`;
    const key = `uploads/file_${Date.now()}${ext}`;

    const command = new PutObjectCommand({
      Bucket: process.env.S3_BUCKET,
      Key: key,
      ContentType: fileType,
    });

    const uploadUrl = await getSignedUrl(s3, command, { expiresIn: 300 });

    return res.json({
      status: "success",
      uploadUrl,
      key,
      fileUrl: `https://${process.env.S3_BUCKET}.s3.${process.env.AWS_REGION}.amazonaws.com/${key}`
    });

  } catch (err) {
    return res.status(500).json({ status: "error", message: err.message });
  }
};
// ---------- Admin uploads (login required, see enquiry.route.js) ----------
const UPLOAD_FOLDERS = ['gallery', 'News', 'Blog', 'NewsLetters'];
const MB = 1024 * 1024;
// Every type the admin screens accept, with the largest limit any screen uses. The first
// extension is used when the file has none, or one that does not match its type.
const UPLOAD_TYPES = {
  'image/jpeg': { max: 200 * MB, ext: ['jpg', 'jpeg', 'jfif', 'jpe', 'pjpeg', 'pjp'] },
  'image/jpg': { max: 200 * MB, ext: ['jpg', 'jpeg'] },
  'image/png': { max: 200 * MB, ext: ['png'] },
  'image/webp': { max: 200 * MB, ext: ['webp'] },
  'image/gif': { max: 200 * MB, ext: ['gif'] },
  'image/bmp': { max: 200 * MB, ext: ['bmp', 'dib'] },
  'image/tiff': { max: 200 * MB, ext: ['tiff', 'tif'] },
  'image/svg+xml': { max: 200 * MB, ext: ['svg'] },
  'application/pdf': { max: 200 * MB, ext: ['pdf'] },
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': { max: 200 * MB, ext: ['docx'] },
  'audio/mpeg': { max: 500 * MB, ext: ['mp3', 'mpga', 'mpeg'] },
  'video/mp4': { max: 500 * MB, ext: ['mp4', 'm4v', 'mp4v', 'mpg4'] },
  'video/mpeg': { max: 500 * MB, ext: ['mpg', 'mpeg', 'mpe', 'm1v', 'm2v'] },
  'video/webm': { max: 500 * MB, ext: ['webm'] },
  'video/quicktime': { max: 500 * MB, ext: ['mov', 'qt'] },
  'video/x-msvideo': { max: 500 * MB, ext: ['avi'] },
  'video/x-ms-wmv': { max: 500 * MB, ext: ['wmv'] },
  'video/3gpp': { max: 500 * MB, ext: ['3gp', '3gpp'] },
  'video/3gpp2': { max: 500 * MB, ext: ['3g2'] },
};

const badRequest = (res, message) => res.status(400).json({ status: "error", message });

export const generateUrl = async (req, res) => {
  try {
    const { fileName, fileType, fileSize, folderPath } = req.body;

    const folder = folderPath ?? 'gallery';
    if (!UPLOAD_FOLDERS.includes(folder)) return badRequest(res, "Invalid upload folder.");
    if (typeof fileName !== 'string' || !fileName.trim()) return badRequest(res, "Invalid file name.");

    const type = typeof fileType === 'string' && Object.hasOwn(UPLOAD_TYPES, fileType) ? UPLOAD_TYPES[fileType] : null;
    if (!type) return badRequest(res, "This file type is not allowed.");
    if (!Number.isInteger(fileSize) || fileSize <= 0) return badRequest(res, "Invalid file size.");
    if (fileSize > type.max) return badRequest(res, `File size must be less than ${type.max / MB} MB.`);

    const original = path.extname(fileName).slice(1).toLowerCase();
    const extension = type.ext.includes(original) ? original : type.ext[0];

    // Random part: names cannot be guessed, and two uploads in the same millisecond do not overwrite each other
    const key = `uploads/${folder}/file_${Date.now()}_${randomBytes(8).toString('hex')}.${extension}`;

    const command = new PutObjectCommand({
      Bucket: process.env.S3_BUCKET,
      Key: key,
      ContentType: fileType,
      ContentLength: fileSize,
    });

    // Signing these headers makes S3 refuse any other file type or size
    const uploadUrl = await getSignedUrl(s3, command, {
      expiresIn: 900,
      signableHeaders: new Set(['host', 'content-type', 'content-length']),
    });

    return res.json({
      status: "success",
      uploadUrl,
      fileUrl: `https://${process.env.S3_BUCKET}.s3.${process.env.AWS_REGION}.amazonaws.com/${key}`,
      key
    });

  } catch (err) {
    console.error("Generate upload URL error:", err);
    return res.status(500).json({ status: "error", message: "Unable to generate upload URL." });
  }
};

export const getDownloadUrl = async (req, res) => {
  try {
    const { key } = req.body; // example: uploads/12345_video.mp4

    // The bucket is shared: only files of this application can be opened
    if (typeof key !== 'string' || !key.startsWith('uploads/') || key.includes('..')) {
      return badRequest(res, "Invalid file.");
    }

    const command = new GetObjectCommand({
      Bucket: process.env.S3_BUCKET,
      Key: key
    });

    const url = await getSignedUrl(s3, command, { expiresIn: 3600 }); // 1 hour

    return res.json({ downloadUrl: url });
  } catch (err) {
    console.error("Generate download URL error:", err);
    return res.status(500).json({ status: "error", message: "Unable to open the file." });
  }
};

export const deleteS3Object = async (key) => {
    try {
        await s3.send(
            new DeleteObjectCommand({
                Bucket: process.env.S3_BUCKET,
                Key: key,
            })
        );

        return true;
    } catch (err) {
        console.error("S3 Delete Error:", err);
        return false;
    }
};
