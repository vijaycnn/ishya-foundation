const express = require('express');
const router = express.Router();
const rateLimit = require("express-rate-limit");
const blogController = require('../src/controller/blog.controller');

// Public "Submit Your Blog" form: limit spam per IP
const blogSubmitLimiter = rateLimit({
    windowMs: 60 * 60 * 1000, // 1 hour
    max: 5,
    message: {
        status: "error",
        message: "Too many submissions. Please try again after some time."
    },
    standardHeaders: true,
    legacyHeaders: false,
});

//////////////////Frontend /////////////////////
// Website posts to /backend-api/blogSubmission/create (website/src/app/backend-api/[resource]/create/route.js)
router.post("/create", blogSubmitLimiter, function (request, response, next) {
    blogController.submit(request, response, next);
});

module.exports = router;
