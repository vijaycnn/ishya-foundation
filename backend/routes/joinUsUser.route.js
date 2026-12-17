const express = require('express');
const router = express.Router();
const rateLimit = require("express-rate-limit");
const joinUsUserController = require('../src/controller/joinUsUser.controller');
const auth = require('../middleware/auth');

// Public form submit: limit spam per IP
const joinUsSubmitLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 10,
    message: {
        status: "error",
        message: "Too many submissions. Please try again after some time."
    },
    standardHeaders: true,
    legacyHeaders: false,
});

//////////////////Frontend /////////////////////
router.post("/create", joinUsSubmitLimiter, function (request, response, next) {
    joinUsUserController.createJoinUsUser(request, response, next);
});

///////////////////////////// Backend (Admin) /////////////////////
router.get('/list', [auth.login], function (request, response, next) {
    joinUsUserController.getJoinUsUserListByFilter(request, response, next);
});
router.post("/changeStatus", [auth.login], function (request, response, next) {
    joinUsUserController.changeJoinUsUserStatus(request, response, next);
});

module.exports = router;
