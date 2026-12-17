const express = require('express');
const router = express.Router();
const bannerGalleryController = require('../src/controller/bannerGallery.controller');
const auth = require('../middleware/auth');  

// const uservalidate = require('../middleware/validate.middelware');

///////////////////////////// BANNER-GALLERY /////////////////////
//use this for frontend list
router.get('/getList', function (request, response, next) {
    bannerGalleryController.getList(request, response, next);
});
//use this for backend list
router.get('/list',  [auth.login], function (request, response, next) {
    // console.log('list route reached', request.body);
    bannerGalleryController.getBannerGalleryList(request, response, next);
});
router.post("/create", [auth.login], function (request, response, next) {
    bannerGalleryController.createBannerGallery(request, response, next)
});
router.get("/getById/:categoryId", [auth.login], function (request, response, next) {
    bannerGalleryController.getBannerGalleryById(request, response, next)
});
router.post("/update", [auth.login], function (request, response, next) {
    bannerGalleryController.updateBannerGallery(request, response, next)
});
router.post("/changeStatus", [auth.login], function (request, response, next) {
    bannerGalleryController.changeBannerGalleryStatus(request, response, next)
});

///////////////////////////// PAGE BANNERS (home page carousel) /////////////////////
// :pageName is checked against an allow-list in the controller (currently only "home")
router.get('/page/:pageName/list', [auth.login], function (request, response, next) {
    bannerGalleryController.getPageBanners(request, response, next);
});
router.post('/page/:pageName/create', [auth.login], function (request, response, next) {
    bannerGalleryController.createPageBanner(request, response, next);
});
router.post('/page/:pageName/update', [auth.login], function (request, response, next) {
    bannerGalleryController.updatePageBanner(request, response, next);
});
router.post('/page/:pageName/changeStatus', [auth.login], function (request, response, next) {
    bannerGalleryController.changePageBannerStatus(request, response, next);
});
router.post('/page/:pageName/delete', [auth.login], function (request, response, next) {
    bannerGalleryController.deletePageBanner(request, response, next);
});
router.post('/page/:pageName/sort', [auth.login], function (request, response, next) {
    bannerGalleryController.sortPageBanners(request, response, next);
});

module.exports = router;
