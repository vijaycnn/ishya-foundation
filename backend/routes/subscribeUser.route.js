const express = require('express');
const router = express.Router();
const rateLimit = require("express-rate-limit");
const subscribeUserController = require('../src/controller/subscribeUser.controller');
const auth = require('../middleware/auth');

// Public subscribe: limit spam / email-probing per IP
const subscribeLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 5,
    message: {
        status: "error",
        message: "Too many attempts. Please try again after some time."
    },
    standardHeaders: true,
    legacyHeaders: false,
});

//////////////////Frontend /////////////////////
router.post("/create", subscribeLimiter, function (request, response, next) {
    subscribeUserController.createSubscribeUser(request, response, next);
});

///////////////////////////// Backend (Admin) /////////////////////
router.get('/list', [auth.login], function (request, response, next) {
    subscribeUserController.getSubscribeUserListByFilter(request, response, next);
});
router.post("/changeStatus", [auth.login], function (request, response, next) {
    subscribeUserController.changeSubscribeUserStatus(request, response, next);
});

module.exports = router;
