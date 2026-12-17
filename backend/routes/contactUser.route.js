const express = require('express');
const router = express.Router();
const rateLimit = require("express-rate-limit");
const contactUserController = require('../src/controller/contactUser.controller');
const auth = require('../middleware/auth');

// Public form submit: limit spam per IP
const contactSubmitLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 5,
    message: {
        status: "error",
        message: "Too many submissions. Please try again after some time."
    },
    standardHeaders: true,
    legacyHeaders: false,
});

//////////////////Frontend /////////////////////
router.post("/create", contactSubmitLimiter, function (request, response, next) {
    contactUserController.createContactUser(request, response, next);
});

///////////////////////////// Backend (Admin) /////////////////////
router.get('/list', [auth.login], function (request, response, next) {
    contactUserController.getContactUserListByFilter(request, response, next);
});
router.post("/changeStatus", [auth.login], function (request, response, next) {
    contactUserController.changeContactUserStatus(request, response, next);
});

module.exports = router;
