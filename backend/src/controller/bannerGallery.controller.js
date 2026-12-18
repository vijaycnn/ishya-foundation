const responder = require('../utils/responder');
const bannerGalleryService = require('../services/bannerGallery.service');
const { parseLinkUrl } = require('../utils/linkUrl');
// const moment = require('moment');
const { S3Client,  GetObjectCommand, HeadObjectCommand } = require("@aws-sdk/client-s3");
const { getSignedUrl } = require("@aws-sdk/s3-request-presigner");
const s3 = new S3Client({ region: "ap-south-1" });

// ---------- Page banners (home page carousel) ----------
// Pages allowed to have multiple banners. Add 'about' here if ever needed.
const MULTI_BANNER_PAGES = ['home'];
const MAX_BANNERS_PER_PAGE = 10;
const MAX_BANNER_BYTES = 5 * 1024 * 1024; // 5 MB (admin UI compresses larger images first)
const ALLOWED_BANNER_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif'];

const s3KeyFromUrl = (fileUrl) => {
    const filePath = (fileUrl || '').trim();
    if (!filePath) return '';
    if (filePath.includes('.amazonaws.com/')) {
        return decodeURIComponent(new URL(filePath).pathname.replace(/^\/+/, ''));
    }
    return filePath.replace(/^\/+/, '');
};

const signUrl = async (fileUrl, expiresIn = 900) => {
    const key = s3KeyFromUrl(fileUrl);
    if (!key) return null;
    try {
        const command = new GetObjectCommand({ Bucket: process.env.S3_BUCKET, Key: key });
        return await getSignedUrl(s3, command, { expiresIn });
    } catch (err) {
        console.error('Banner signed URL error:', err.message);
        return null;
    }
};

// The browser uploads straight to S3, so check the stored object here:
// it must be in our bucket, be an allowed image type and not exceed the size limit.
const verifyUploadedBanner = async (fileUrl, type) => {
    if (!ALLOWED_BANNER_TYPES.includes((type || '').toLowerCase())) {
        return 'Only JPG, PNG, WEBP or GIF images are allowed.';
    }
    const bucketPrefix = `https://${process.env.S3_BUCKET}.s3.`;
    if (!fileUrl || !fileUrl.startsWith(bucketPrefix)) {
        return 'Invalid file location.';
    }
    try {
        const head = await s3.send(new HeadObjectCommand({
            Bucket: process.env.S3_BUCKET,
            Key: s3KeyFromUrl(fileUrl),
        }));
        if (head.ContentLength > MAX_BANNER_BYTES) {
            return 'Image is larger than 5 MB. Please upload a smaller image.';
        }
    } catch (err) {
        console.error('Banner HeadObject error:', err.message);
        return 'Uploaded file not found. Please upload again.';
    }
    return null;
};

const resolvePage = async (request, response) => {
    const pageName = (request.params.pageName || '').toLowerCase();
    if (!MULTI_BANNER_PAGES.includes(pageName)) {
        responder.sendResponse(response, 200, 'error', '', 'Multiple banners are not enabled for this page.');
        return null;
    }
    const pageId = await bannerGalleryService.getPageIdByName(pageName);
    if (!pageId) {
        responder.sendResponse(response, 200, 'error', '', 'Page not found.');
        return null;
    }
    return pageId;
};

const withViewUrl = async (row) => ({ ...row, fileViewUrl: await signUrl(row.fileUrl) });

let BannerGalleryController = {

    // Used by the website (home page): active banners only, in display order.
    getActivePageBanners: async (pageId) => {
        const rows = await bannerGalleryService.getPageBannerList(pageId, true);
        return Promise.all(rows.map(withViewUrl));
    },

    //////////////////// Admin: page banners ////////////////////
    getPageBanners: async (request, response, next) => {
        try {
            const pageId = await resolvePage(request, response);
            if (!pageId) return;
            const rows = await bannerGalleryService.getPageBannerList(pageId, false);
            const list = await Promise.all(rows.map(withViewUrl));
            return responder.sendFilterResponse(response, 200, 'success', { totalRecord: list.length, list }, 'Banners retrieved successfully.');
        } catch (error) {
            return next(error);
        }
    },
    createPageBanner: async (request, response, next) => {
        try {
            const pageId = await resolvePage(request, response);
            if (!pageId) return;
            const type = (request.body.type || '').trim();
            const fileUrl = (request.body.fileUrl || '').trim();
            if (!type || !fileUrl) {
                return responder.sendResponse(response, 200, 'error', '', 'Missing Required!');
            }
            const link = parseLinkUrl(request.body.linkUrl);
            if (link.error) {
                return responder.sendResponse(response, 200, 'error', '', link.error);
            }
            if (await bannerGalleryService.countPageBanners(pageId) >= MAX_BANNERS_PER_PAGE) {
                return responder.sendResponse(response, 200, 'error', '', `You can add up to ${MAX_BANNERS_PER_PAGE} banners. Delete one to add another.`);
            }
            const fileErr = await verifyUploadedBanner(fileUrl, type);
            if (fileErr) {
                return responder.sendResponse(response, 200, 'error', '', fileErr);
            }
            const created = await bannerGalleryService.createPageBanner({
                pageId,
                type,
                fileUrl,
                title: (request.body.title || '').trim().slice(0, 155),
                description: (request.body.description || '').trim().slice(0, 155),
                linkUrl: link.value,
                createdBy: request.user.userId,
            });
            const data = await withViewUrl(created.get({ plain: true }));
            return responder.sendResponse(response, 200, 'success', data, 'Banner added successfully.');
        } catch (error) {
            return next(error);
        }
    },
    updatePageBanner: async (request, response, next) => {
        try {
            const pageId = await resolvePage(request, response);
            if (!pageId) return;
            const bannerId = parseInt(request.body.bannerId, 10);
            if (!bannerId) {
                return responder.sendResponse(response, 200, 'error', '', 'Missing Required!');
            }
            const existing = await bannerGalleryService.getPageBannerById(pageId, bannerId);
            if (!existing) {
                return responder.sendResponse(response, 200, 'error', '', 'Banner not found.');
            }
            const data = {
                title: (request.body.title || '').trim().slice(0, 155),
                description: (request.body.description || '').trim().slice(0, 155),
                updatedBy: request.user.userId,
                updatedAt: new Date(),
            };
            // Not sent = keep the current link; blank = remove it
            if (request.body.linkUrl !== undefined) {
                const link = parseLinkUrl(request.body.linkUrl);
                if (link.error) {
                    return responder.sendResponse(response, 200, 'error', '', link.error);
                }
                data.linkUrl = link.value;
            }
            // Image replacement is optional
            const fileUrl = (request.body.fileUrl || '').trim();
            if (fileUrl && fileUrl !== existing.fileUrl) {
                const type = (request.body.type || '').trim();
                const fileErr = await verifyUploadedBanner(fileUrl, type);
                if (fileErr) {
                    return responder.sendResponse(response, 200, 'error', '', fileErr);
                }
                data.fileUrl = fileUrl;
                data.type = type;
            }
            await bannerGalleryService.updatePageBanner(pageId, bannerId, data);
            const updated = await bannerGalleryService.getPageBannerById(pageId, bannerId);
            return responder.sendResponse(response, 200, 'success', await withViewUrl(updated), 'Banner updated successfully.');
        } catch (error) {
            return next(error);
        }
    },
    changePageBannerStatus: async (request, response, next) => {
        try {
            const pageId = await resolvePage(request, response);
            if (!pageId) return;
            const bannerId = parseInt(request.body.bannerId, 10);
            const status = Number(request.body.status) === 1 ? 1 : 0;
            if (!bannerId) {
                return responder.sendResponse(response, 200, 'error', '', 'Missing Required!');
            }
            const [count] = await bannerGalleryService.updatePageBanner(pageId, bannerId, {
                status, updatedBy: request.user.userId, updatedAt: new Date(),
            });
            if (!count) {
                return responder.sendResponse(response, 200, 'error', '', 'Banner not found.');
            }
            return responder.sendResponse(response, 200, 'success', { id: bannerId, status }, status ? 'Banner activated.' : 'Banner deactivated.');
        } catch (error) {
            return next(error);
        }
    },
    deletePageBanner: async (request, response, next) => {
        try {
            const pageId = await resolvePage(request, response);
            if (!pageId) return;
            const bannerId = parseInt(request.body.bannerId, 10);
            if (!bannerId) {
                return responder.sendResponse(response, 200, 'error', '', 'Missing Required!');
            }
            const [count] = await bannerGalleryService.deletePageBanner(pageId, bannerId, request.user.userId);
            if (!count) {
                return responder.sendResponse(response, 200, 'error', '', 'Banner not found.');
            }
            return responder.sendResponse(response, 200, 'success', { id: bannerId }, 'Banner deleted successfully.');
        } catch (error) {
            return next(error);
        }
    },
    sortPageBanners: async (request, response, next) => {
        try {
            const pageId = await resolvePage(request, response);
            if (!pageId) return;
            const ids = Array.isArray(request.body.ids)
                ? request.body.ids.map((id) => parseInt(id, 10)).filter(Boolean)
                : [];
            if (!ids.length) {
                return responder.sendResponse(response, 200, 'error', '', 'Missing Required!');
            }
            await bannerGalleryService.sortPageBanners(pageId, ids, request.user.userId);
            return responder.sendResponse(response, 200, 'success', { ids }, 'Banner order saved.');
        } catch (error) {
            return next(error);
        }
    },

    //////////////////// Legacy "Banner" menu ////////////////////

    getList: async (request, response, next) => {
        try {
            let data = await bannerGalleryService.getBannerGalleryList(request);
            const rows = data.rows.map((r) => r.get({ plain: true }));
            const bannerImages = await Promise.all(
                rows.map(async (row) => {
                    if(row.fileUrl != ''){
                        let filePath = row.fileUrl.trim();
                        let key = filePath.split(".amazonaws.com/")[1]

                        const command = new GetObjectCommand({
                        Bucket: process.env.S3_BUCKET,
                        Key: key,
                        });
                        let signedUrl = await getSignedUrl(s3, command, { expiresIn: 3600 });

                        // console.log('>>>', signedUrl);
                        row.image = signedUrl.trim();
                    }else{
                        row.image = '';
                    }
                    return row;
                })
            ); 
            let dataList =  { 'totalRecord': data.count, 'list': bannerImages };
            return responder.sendFilterResponse(response, 200, "success", dataList, "Banner-Gallery List retrieved successfully.");
        } catch (error) {
            return next(error);
        }
    },
    getBannerGalleryList: async (request, response, next) => {
        try {
            let data = await bannerGalleryService.getBannerGalleryList(request, true);
            // console.log('rows', data.rows);
            const rows = data.rows.map((r) => r.get({ plain: true }));
            const bannerImages = await Promise.all(
                rows.map(async (row) => {
                    if(row.fileUrl != ''){
                        let filePath = row.fileUrl.trim();
                        let key = filePath.split(".amazonaws.com/")[1]

                        const command = new GetObjectCommand({
                        Bucket: process.env.S3_BUCKET,
                        Key: key,
                        });
                        let signedUrl = await getSignedUrl(s3, command, { expiresIn: 900 });

                        // console.log('>>>', signedUrl);
                        row.fileUrl = signedUrl;
                    }else{
                        row.fileUrl = '';
                    }
                    return row;
                })
            );   

            let dataList =  { 'totalRecord': data.count, 'list': bannerImages };
            // console.log('lit', dataList);

            return responder.sendFilterResponse(response, 200, "success", dataList, "Banner-Gallery List retrieved successfully.");
        } catch (error) {
            return next(error);
        }
    },
    createBannerGallery: async (request, response, next) => {
        try {
            // console.log('create controller reached', request.body, request.user);
            if(request.body.type.trim() == '' || request.body.fileUrl.trim() == ''){
                return responder.sendResponse(response, 200, "error", '', "Missing Required!");
            }
            {
                const categoryData = {
                    type: request.body.type,
                    title: request.body.title.trim(),
                    description: request.body.description.trim(),
                    fileUrl: request.body.fileUrl,
                    createdBy: request.user.userId
                };
                let categoryCreate = await bannerGalleryService.createBannerGallery(categoryData);
                return responder.sendResponse(response, 200, "success", categoryCreate, "Banner-Gallery created successfully.");
                
            }
        } catch (error) {
            return next(error);
        }
    },
    getBannerGalleryById:async(request, response, next) =>{
        try {
            let categoryId = request.params.categoryId;
            // console.log('getById controller reached', request.params, request.user);

            const dataList = await bannerGalleryService.getBannerCategoryById(categoryId);
            if(dataList){
                if(dataList.fileUrl != ''){
                    let filePath = dataList.fileUrl.trim();
                    let key = filePath.split(".amazonaws.com/")[1];
                    const command = new GetObjectCommand({
                        Bucket: process.env.S3_BUCKET,
                        Key: key,
                    });
                    let signedUrl = await getSignedUrl(s3, command, { expiresIn: 900 });
                    // console.log('>>>', signedUrl);
                    dataList.fileUrl = signedUrl;
                }
                return responder.sendResponse(response, 200, "success", dataList, "Banner-Gallery retrieved successfully.");
            }else{
                return responder.sendResponse(response, 200, "error", {}, "No Category found");
            }
        } catch (error) {
            return next(error);
        }
    },
    updateBannerGallery: async (request, response, next) => {
        try {
            // console.log('update controller reached', request.body, request.user);
            if(request.body.type.trim() == '' || request.body.fileUrl.trim() == '' || request.body.categoryId == '' || !request.body.categoryId){
                return responder.sendResponse(response, 200, "error", '', "Missing Required!");
            }
            {
                const categoryData = {
                    type: request.body.type,
                    title: request.body.title.trim(),
                    description: request.body.description.trim(),
                    fileUrl: request.body.fileUrl,
                    updatedBy: request.user.userId,
                    updatedAt: new Date(),
                };
                let categoryUpdate = await bannerGalleryService.updateBannerGallery(categoryData, request.body.categoryId);
                return responder.sendResponse(response, 200, "success", categoryUpdate, "Banner-Gallery updated successfully.");
                
            }
        } catch (error) {
            return next(error);
        }
    },
    changeBannerGalleryStatus: async (request, response, next) => {
        try {
            // console.log('changeCategoryStatus reached', request.body, request.user);        
            const categoryData = {
                status: request.body.status,
                categoryId: request.body.categoryId,
            };
            let categoryUpdate = await bannerGalleryService.changeBannerGalleryStatus(categoryData);
            return responder.sendResponse(response, 200, "success", categoryUpdate, "Banner-Gallery updated successfully.");            
        } catch (error) {
            return next(error);
        }
    },


};

module.exports = BannerGalleryController;
