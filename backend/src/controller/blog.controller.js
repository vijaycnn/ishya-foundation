var momentz = require('moment-timezone');
const responder = require('../utils/responder');
const blogService = require('../services/blog.service');
const { getPagination } = require('../utils/pagination');
const moment = require('moment');

const { S3Client,  GetObjectCommand } = require("@aws-sdk/client-s3");
const { getSignedUrl } = require("@aws-sdk/s3-request-presigner");
const s3 = new S3Client({ region: "ap-south-1" });

const crypto = require('crypto');
const { formattedType } = require("../utils/helper");
const { blogSchemas, BLOG_STATUS, BLOG_CATEGORY } = require('../validation/blog.validate');

const firstErrorMessage = (error) =>
    (error && error.details && error.details[0] && error.details[0].message) || 'Invalid request.';

const SUBMIT_SUCCESS_MESSAGE =
    "Thank you for sharing your blog. Our team will review it and publish it on the website once approved.";
const SUBMIT_FAILED_MESSAGE =
    "Unable to submit your blog right now. Please try again later.";

// Visitor text is stored as safe HTML: every character escaped, blank lines -> paragraphs,
// single line breaks -> <br>. The website shows blog content as HTML, so nothing a visitor
// types can run as markup or script.
const escapeHtml = (text) => String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const plainTextToHtml = (text) => String(text)
    .replace(/\r\n?/g, '\n')
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter(Boolean)
    .map((block) => `<p>${escapeHtml(block).replace(/\n/g, '<br>')}</p>`)
    .join('');

const toSlug = (value) => String(value || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 80);

// slug from the title plus a short random part, so two visitors' blogs never clash
const uniqueVisitorSlug = async (title) => {
    const base = toSlug(title) || 'blog';
    for (let attempt = 0; attempt < 5; attempt++) {
        const slug = `${base}-${crypto.randomBytes(3).toString('hex')}`;
        if (!(await blogService.slugExists(slug))) return slug;
    }
    return `${base}-${Date.now()}`;
};

// '' / invalid -> null, so the DB never gets an empty string for a date.
// The admin form sends the time without a zone ("2026-12-19T13:01"): it is Indian time,
// whatever the time zone of the server.
const toDateOrNull = (value) => {
    if (!value) return null;
    const date = momentz.tz(value, momentz.ISO_8601, 'Asia/Kolkata');
    return date.isValid() ? date.toDate() : null;
};

let BlogController = {

    //////////////// Frontend: "Submit Your Blog" form ////////////////
    // Saved as a visitor blog, "Under review": it is not shown on the website until an admin approves it.
    submit: async (request, response, next) => {
        try {
            const { error, value } = blogSchemas.submit.validate(request.body || {}, { abortEarly: true });
            if (error) {
                return responder.sendResponse(response, 422, "error", null, firstErrorMessage(error));
            }

            // Honeypot filled in: a bot. Answer as if it worked, save nothing.
            if (value.website) {
                return responder.sendResponse(response, 200, "success", null, SUBMIT_SUCCESS_MESSAGE);
            }

            const title = value.blog_title.replace(/\s+/g, ' ');

            // Same blog sent again (double click, resend) while still under review: don't save a copy
            const pending = await blogService.findPendingSubmission(value.email, title);
            if (pending) {
                return responder.sendResponse(
                    response, 409, "error", null,
                    "You have already submitted a blog with this title. It is under review."
                );
            }

            const created = await blogService.create({
                title,
                slug: await uniqueVisitorSlug(title),
                fileUrl: null,
                remarks: plainTextToHtml(value.blog_content),
                publishAt: null,
                publishBy: value.full_name.replace(/\s+/g, ' '),
                authorEmail: value.email,
                categoryType: BLOG_CATEGORY.USER,
                status: BLOG_STATUS.UNDER_REVIEW,
                createdBy: 0,
                createdAt: new Date(),
            });

            return responder.sendResponse(response, 200, "success", { id: created.id }, SUBMIT_SUCCESS_MESSAGE);
        } catch (error) {
            console.error('blog submit error:', error);
            return responder.sendResponse(response, 500, "error", null, SUBMIT_FAILED_MESSAGE);
        }
    },
    
    //use this for frontend list
    getFrontList: async (request, response, next) => {
        try {
            let data = await blogService.getList();
            const rows = data.rows.map((r) => r.get({ plain: true }));
            const mentors = await Promise.all(
                rows.map(async (row) => {
                    if(row.fileUrl && row.fileUrl.trim() != ''){
                        let filePath = row.fileUrl.trim();
                        let key = filePath.split(".amazonaws.com/")[1]

                        const command = new GetObjectCommand({
                        Bucket: process.env.S3_BUCKET,
                        Key: key,
                        });
                        let signedUrl = await getSignedUrl(s3, command, { expiresIn: 3600 });

                        // console.log('>>>', signedUrl);
                        row.image = signedUrl;
                    }else{
                        row.image = '';
                    }
                    return row;
                })
            );                
            // console.log('lit >>>>>>>:::', mentors);
            let dataList =  { 'totalRecord': data.count, 'list': mentors };
            return responder.sendFilterResponse(response, 200, "success", dataList, `Blogs retrieved successfully.`);
        } catch (error) {
            return next(error);
        }
    },
    generateSignedUrl: async (fileUrl) => {
        if (!fileUrl) {
            return null;
        }

        try {

            let key = "";

            const filePath = fileUrl.trim();

            // If complete S3 URL is stored
            if (filePath.includes(".amazonaws.com/")) {

                const url = new URL(filePath);

                key = decodeURIComponent(
                    url.pathname.replace(/^\/+/, "")
                );

            } else {

                // If only S3 key/path is stored
                key = filePath.replace(/^\/+/, "");
            }

            if (!key) {
                return null;
            }

            const command = new GetObjectCommand({
                Bucket: process.env.S3_BUCKET,
                Key: key,
            });

            return await getSignedUrl(
                s3,
                command,
                {
                    expiresIn: 900
                }
            );

        } catch (error) {

            console.error(
                "Generate S3 signed URL error:",
                error
            );

            return null;
        }
    },
    //use this for backend list
    getList: async (request, response, next) => {
        try {
            let data = await blogService.getList(true, request.query || {}, getPagination(request.query));
            const rows = data.rows.map((r) => r.get({ plain: true }));
            const mentors = await Promise.all(
                rows.map(async (row) => {
                    const [
                        fileUrl,
                    ] = await Promise.all([
                        row?.fileUrl ? BlogController.generateSignedUrl(row.fileUrl): null,
                    ]);
                    if (fileUrl) { row.fileUrl = fileUrl; }
                    return row;
                })
            );                
            // console.log('lit >>>>>>>:::', mentors);
            let dataList =  { 'totalRecord': data.count, 'list': mentors };
            return responder.sendFilterResponse(response, 200, "success", dataList, `Blogs retrieved successfully.`);
        } catch (error) {
            return next(error);
        }
    },
    checkValid: async (request, response, next) => {
        try {
            console.log('validate controller reached', request.body);
            let checkIfExist = false;
            let blogId = request.body.blogId ? request.body.blogId : 0;
            let slug = request.body.slug;
            checkIfExist = await blogService.checkExist(slug, request.body.title, blogId);
            if (checkIfExist == true) {
                return responder.sendResponse(response, 200, "error", '', `Blog Already Exist for this Title`);
            } else {
                return responder.sendResponse(response, 200, "success", '', "No match found");
            }
        } catch (error) {
            return next(error);
        }
    },  
    create: async (request, response, next) => {
        try {
            // console.log('create controller reached', request.body, request.user);
            if(request.body.slug?.trim() == '' || request.body.title?.trim() == ''){
                return responder.sendResponse(response, 200, "error", '', "Missing Required!");
            }
            let slug = request.body.slug;
            let checkIfExist = false;
            checkIfExist = await blogService.checkExist(slug, request.body.title);
            if (checkIfExist == true) {
                return responder.sendResponse(response, 200, "error", '', `Blog Already Exist`);
            } else {
                const data = {
                    title: request.body.title ? request.body.title.trim() : '',
                    slug: request.body.slug.trim(),
                    fileUrl: request.body.fileUrl,
                    remarks: request.body.remarks ? request.body.remarks.trim() : '',
                    publishAt: toDateOrNull(request.body?.publishAt) || new Date(), // a published blog always has a publish date
                    publishBy: request.body?.publishBy ?? '',
                    categoryType: BLOG_CATEGORY.ADMIN,
                    createdBy: request.user.userId
                };
                let created = await blogService.create(data);
                return responder.sendResponse(response, 200, "success", created, `Blog created successfully.`);                
            }
        } catch (error) {
            return next(error);
        }
    },
    getById:async(request, response, next) =>{
        try {
            let blogId = request.params.blogId;
            console.log('getById controller reached', request.params, request.user);

            const dataList = await blogService.getById(blogId);
            if(dataList){
                const [
                    fileUrl,
                ] = await Promise.all([
                    dataList?.fileUrl ? BlogController.generateSignedUrl(dataList.fileUrl): null,
                ]);
                if (fileUrl) { dataList.fileUrl = fileUrl; }

                return responder.sendResponse(response, 200, "success", dataList, `Blog retrieved successfully.`);
            }else{
                return responder.sendResponse(response, 200, "error", {}, "No Record found");
            }
        } catch (error) {
            return next(error);
        }
    },
    getBySlug:async(request, response, next) =>{
        try {
            let slug = request.params.slug;
            // console.log('getById controller reached', request.params, request.user);

            const dataList = await blogService.getBySlug(slug);
            if(dataList){
                const [
                    fileUrl,
                ] = await Promise.all([
                    dataList?.fileUrl ? BlogController.generateSignedUrl(dataList.fileUrl): null,
                ]);
                if (fileUrl) { dataList.image = fileUrl; }

                return responder.sendResponse(response, 200, "success", dataList, `Blog retrieved successfully.`);
            }else{
                return responder.sendResponse(response, 200, "error", {}, "No Record found");
            }
        } catch (error) {
            return next(error);
        }
    },
    update: async (request, response, next) => {
        try {
            // console.log('update controller reached', request.body, request.user);
            if(!request.body.blogId || request.body.slug?.trim() == '' || request.body.title?.trim() == ''){
                return responder.sendResponse(response, 200, "error", '', "Missing Required!");
            }
            
            let checkIfExist = false;
            checkIfExist = await blogService.checkExist(request.body.slug?.trim(), request.body.title, request.body.blogId);
            if (checkIfExist == true) {
                return responder.sendResponse(response, 200, "error", '', `Blog Already Exist`);
            } else {
                const data = {
                    title: request.body.title ? request.body.title.trim() : '',
                    slug: request.body.slug.trim(),
                    fileUrl: request.body.fileUrl || null,
                    remarks: request.body.remarks ? request.body.remarks.trim() : '',
                    publishAt: toDateOrNull(request.body?.publishAt),
                    publishBy: request.body?.publishBy ?? '',
                    updatedBy: request.user.userId,
                    updatedAt: new Date(),
                };
                // optional status from the edit form (e.g. approving a visitor blog)
                if (request.body.status !== undefined && request.body.status !== '') {
                    const status = parseInt(request.body.status);
                    if (![BLOG_STATUS.INACTIVE, BLOG_STATUS.ACTIVE, BLOG_STATUS.UNDER_REVIEW].includes(status)) {
                        return responder.sendResponse(response, 200, "error", '', "Invalid status.");
                    }
                    data.status = status;
                }
                // a published blog always has a publish date
                if (data.status === BLOG_STATUS.ACTIVE && !data.publishAt) {
                    data.publishAt = new Date();
                }
                let updated = await blogService.update(data, request.body.blogId);
                return responder.sendResponse(response, 200, "success", updated, `Blog updated successfully.`);
                
            }
        } catch (error) {
            return next(error);
        }
    },
    changeStatus: async (request, response, next) => {
        try {
            const { error, value } = blogSchemas.changeStatus.validate(request.body || {});
            if (error) {
                return responder.sendResponse(response, 422, "error", null, firstErrorMessage(error));
            }
            const existing = await blogService.findStatusById(value.blogId);
            if (!existing) {
                return responder.sendResponse(response, 404, "error", null, "Blog not found.");
            }
            const body = {
                status: value.status,
                blogId: value.blogId,
                updatedBy: request.user && request.user.userId ? request.user.userId : null,
            };
            // approving a visitor blog that has no publish date yet: publish it now
            if (value.status === BLOG_STATUS.ACTIVE && !existing.publishAt) {
                body.publishAt = new Date();
            }
            let updated = await blogService.changeStatus(body);
            const messages = {
                [BLOG_STATUS.ACTIVE]: "Blog is now active and shown on the website.",
                [BLOG_STATUS.INACTIVE]: "Blog is now in-active and hidden from the website.",
                [BLOG_STATUS.UNDER_REVIEW]: "Blog moved back to review.",
            };
            return responder.sendResponse(
                response, 200, "success",
                { id: value.blogId, status: value.status, publishAt: body.publishAt || existing.publishAt, updated },
                messages[value.status]
            );
        } catch (error) {
            return next(error);
        }
    },


};

module.exports = BlogController;
