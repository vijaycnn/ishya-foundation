// Image shown just above the website footer, one per page.
// Stored in "PageMasters" ("footerImgfileUrl", "footerImgStatus"), so it is managed page wise.
const { randomUUID } = require('crypto');
const { S3Client, PutObjectCommand, GetObjectCommand, HeadObjectCommand } = require('@aws-sdk/client-s3');
const { getSignedUrl } = require('@aws-sdk/s3-request-presigner');
const responder = require('../utils/responder');
const pageService = require('../services/page.service');

// To enable another page later: it needs a "PageMasters" row, its name here, the admin
// <FooterImageSection page="..."/> and the website <FooterImage/> on that page.
const FOOTER_IMAGE_PAGES = ['home', 'about'];
const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB (admin UI compresses larger images first)
const EXTENSIONS = { 'image/jpeg': 'jpg', 'image/jpg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif' };
// Only keys created by getUploadUrl below are accepted on save
const KEY_PATTERN = /^uploads\/footer\/[0-9a-f-]{36}\.(jpg|png|webp|gif)$/;

const region = process.env.AWS_REGION || 'ap-south-1';
const s3 = new S3Client({ region, requestChecksumCalculation: 'WHEN_REQUIRED' });

const fail = (response, message) => responder.sendResponse(response, 200, 'error', '', message);

// Real file type from its first bytes (file name and content type can be faked)
const detectExtension = (bytes) => {
    const ascii = (from, to) => String.fromCharCode(...bytes.slice(from, to));
    if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'jpg';
    if (bytes[0] === 0x89 && ascii(1, 4) === 'PNG') return 'png';
    if (ascii(0, 4) === 'GIF8') return 'gif';
    if (ascii(0, 4) === 'RIFF' && ascii(8, 12) === 'WEBP') return 'webp';
    return null;
};

// The browser uploads straight to S3, so the stored object is checked before it is used.
const verifyUploadedImage = async (key) => {
    const object = { Bucket: process.env.S3_BUCKET, Key: key };
    try {
        const head = await s3.send(new HeadObjectCommand(object));
        if (!head.ContentLength) return 'Uploaded file is empty. Please upload again.';
        if (head.ContentLength > MAX_IMAGE_BYTES) return 'Image is larger than 5 MB. Please upload a smaller image.';
        const start = await s3.send(new GetObjectCommand({ ...object, Range: 'bytes=0-11' }));
        const bytes = await start.Body.transformToByteArray();
        if (!EXTENSIONS[head.ContentType] || detectExtension(bytes) !== key.split('.').pop()) {
            return 'This file is not a valid image. Only JPG, PNG, WEBP or GIF images are allowed.';
        }
        return null;
    } catch (err) {
        console.error('Footer image check error:', err.message);
        return 'Uploaded file not found. Please upload again.';
    }
};

const signViewUrl = async (fileUrl) => {
    if (!fileUrl) return null;
    try {
        const Key = decodeURIComponent(new URL(fileUrl).pathname.slice(1));
        return await getSignedUrl(s3, new GetObjectCommand({ Bucket: process.env.S3_BUCKET, Key }), { expiresIn: 900 });
    } catch (err) {
        console.error('Footer image signed URL error:', err.message);
        return null;
    }
};

const toAdminData = async (page) => ({
    hasImage: !!page.footerImgfileUrl,
    status: page.footerImgfileUrl && page.footerImgStatus === 1 ? 1 : 0,
    fileViewUrl: await signViewUrl(page.footerImgfileUrl),
});

// Sends the error itself and returns null when the page is not allowed / not found
const resolvePage = async (request, response) => {
    const pageName = request.params.pageName.toLowerCase();
    const page = FOOTER_IMAGE_PAGES.includes(pageName) ? await pageService.getPageFooterImage(pageName) : null;
    if (!page) fail(response, 'Footer image is not available for this page.');
    return page;
};

const handle = (action) => async (request, response, next) => {
    try {
        const page = await resolvePage(request, response);
        if (!page) return;
        return await action(page, request, response);
    } catch (error) {
        return next(error);
    }
};

const saveAndReply = async (page, changes, request, response, message) => {
    await pageService.updatePageMaster({ ...changes, updatedBy: request.user.userId, updatedAt: new Date() }, page.id);
    return responder.sendResponse(response, 200, 'success', await toAdminData({ ...page, ...changes }), message);
};

module.exports = {
    // Website: "configured" tells "never uploaded" apart from "switched off in admin".
    // The image link is sent only when the section is active.
    getWebsiteFooterImage: async (page) => ({
        configured: !!page.footerImgfileUrl,
        fileViewUrl: page.footerImgStatus === 1 ? await signViewUrl(page.footerImgfileUrl) : null,
    }),

    //////////////////// Admin ////////////////////
    getFooterImage: handle(async (page, request, response) =>
        responder.sendResponse(response, 200, 'success', await toAdminData(page), 'Footer image retrieved successfully.')),

    // Short-lived upload link, valid only for the declared type and exact size
    getUploadUrl: handle(async (page, request, response) => {
        const { fileType, fileSize } = request.body;
        const extension = Object.hasOwn(EXTENSIONS, String(fileType)) ? EXTENSIONS[fileType] : null;
        if (!extension) return fail(response, 'Only JPG, PNG, WEBP or GIF images are allowed.');
        if (!Number.isInteger(fileSize) || fileSize <= 0) return fail(response, 'Invalid file size.');
        if (fileSize > MAX_IMAGE_BYTES) return fail(response, 'Image is larger than 5 MB. Please upload a smaller image.');

        const key = `uploads/footer/${randomUUID()}.${extension}`;
        const command = new PutObjectCommand({
            Bucket: process.env.S3_BUCKET, Key: key, ContentType: fileType, ContentLength: fileSize,
        });
        const uploadUrl = await getSignedUrl(s3, command, { expiresIn: 300, signableHeaders: new Set(['content-type', 'content-length', 'host']) });
        return responder.sendResponse(response, 200, 'success', { uploadUrl, key }, 'Upload URL created.');
    }),

    saveFooterImage: handle(async (page, request, response) => {
        const { key } = request.body;
        if (typeof key !== 'string' || !KEY_PATTERN.test(key)) return fail(response, 'Please upload an image.');
        const fileError = await verifyUploadedImage(key);
        if (fileError) return fail(response, fileError);

        const changes = { footerImgfileUrl: `https://${process.env.S3_BUCKET}.s3.${region}.amazonaws.com/${key}` };
        // First image goes live straight away; replacing it keeps the current status
        if (!page.footerImgfileUrl) changes.footerImgStatus = 1;
        return saveAndReply(page, changes, request, response, 'Footer image saved successfully.');
    }),

    changeFooterImageStatus: handle(async (page, request, response) => {
        const { status } = request.body;
        if (status !== 0 && status !== 1) return fail(response, 'Invalid status.');
        if (!page.footerImgfileUrl) return fail(response, 'Please upload an image first.');
        return saveAndReply(page, { footerImgStatus: status }, request, response,
            status ? 'Footer image is now shown on the website.' : 'Footer image is now hidden on the website.');
    }),
};
