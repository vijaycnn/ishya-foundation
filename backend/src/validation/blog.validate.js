const Joi = require('joi');

// Keep in sync with website/src/views/SubmitBlog.js
const BLOG_STATUS = { INACTIVE: 0, ACTIVE: 1, UNDER_REVIEW: 2 };
const BLOG_CATEGORY = { ADMIN: 'admin', USER: 'user' };

const NAME_MAX = 100;
const EMAIL_MAX = 150;
const TITLE_MIN = 5;
const TITLE_MAX = 150;
const CONTENT_MIN = 100;
const CONTENT_MAX = 10000;

// letters with single spaces between words, e.g. "Mary Ann"
const NAME_PATTERN = /^[A-Za-z]+(?: [A-Za-z]+)*$/;
// no HTML-like markup or control characters in a title
const TITLE_PATTERN = /^[^<>\u0000-\u001F\u007F]+$/;
// no control characters except tab / new line in the content
const CONTENT_PATTERN = /^[^\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]+$/;

const blogSchemas = {
  // Website "Submit Your Blog" form
  submit: Joi.object({
    full_name: Joi.string().trim().max(NAME_MAX).pattern(NAME_PATTERN).required()
      .messages({
        'string.base': 'Full name is required.',
        'string.empty': 'Full name is required.',
        'any.required': 'Full name is required.',
        'string.max': `Full name must not exceed ${NAME_MAX} characters.`,
        'string.pattern.base': 'Full name can contain letters and spaces only.',
      }),
    email: Joi.string().trim().lowercase().email({ tlds: { allow: false } }).max(EMAIL_MAX).required()
      .messages({
        'string.base': 'Please enter a valid email address.',
        'string.empty': 'Email is required.',
        'any.required': 'Email is required.',
        'string.email': 'Please enter a valid email address.',
        'string.max': `Email must not exceed ${EMAIL_MAX} characters.`,
      }),
    blog_title: Joi.string().trim().min(TITLE_MIN).max(TITLE_MAX).pattern(TITLE_PATTERN).required()
      .messages({
        'string.base': 'Blog title is required.',
        'string.empty': 'Blog title is required.',
        'any.required': 'Blog title is required.',
        'string.min': `Blog title must be at least ${TITLE_MIN} characters.`,
        'string.max': `Blog title must not exceed ${TITLE_MAX} characters.`,
        'string.pattern.base': 'Blog title contains characters that are not allowed.',
      }),
    blog_content: Joi.string().trim().min(CONTENT_MIN).max(CONTENT_MAX).pattern(CONTENT_PATTERN).required()
      .messages({
        'string.base': 'Blog content is required.',
        'string.empty': 'Blog content is required.',
        'any.required': 'Blog content is required.',
        'string.min': `Blog content must be at least ${CONTENT_MIN} characters.`,
        'string.max': `Blog content must not exceed ${CONTENT_MAX} characters.`,
        'string.pattern.base': 'Blog content contains characters that are not allowed.',
      }),
    // hidden "honeypot" field: real visitors leave it empty, bots fill it in
    website: Joi.string().allow('').max(200).optional(),
  }).unknown(false).messages({
    'object.unknown': 'Invalid field: {#label}.',
  }),

  // Admin: change status from the list
  changeStatus: Joi.object({
    blogId: Joi.number().integer().positive().required()
      .messages({ 'any.required': 'Blog id is required.', 'number.base': 'Invalid blog id.' }),
    status: Joi.number().valid(BLOG_STATUS.INACTIVE, BLOG_STATUS.ACTIVE, BLOG_STATUS.UNDER_REVIEW).required()
      .messages({ 'any.required': 'Status is required.', 'any.only': 'Invalid status.' }),
  }).unknown(true),
};

module.exports = { blogSchemas, BLOG_STATUS, BLOG_CATEGORY };
