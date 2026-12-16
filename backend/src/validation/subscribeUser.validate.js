const Joi = require('joi');

const subscribeUserSchemas = {
  // website subscribe popup
  create: Joi.object({
    email: Joi.string().trim().lowercase().email({ tlds: { allow: false } }).max(150).required()
      .messages({
        'string.base': 'Please enter a valid email address.',
        'string.empty': 'Please enter your email address.',
        'any.required': 'Please enter your email address.',
        'string.email': 'Please enter a valid email address.',
        'string.max': 'Email must not exceed 150 characters.',
      }),
    // honeypot: hidden field that real users never fill; bots usually do
    website: Joi.string().allow('').max(200).optional(),
  }).unknown(false).messages({
    'object.unknown': 'Invalid request.',
  }),

  changeStatus: Joi.object({
    subscribeUserId: Joi.number().integer().positive().required()
      .messages({ 'any.required': 'Subscriber id is required.', 'number.base': 'Invalid subscriber id.' }),
    status: Joi.number().valid(0, 1).required()
      .messages({ 'any.required': 'Status is required.', 'any.only': 'Status must be 0 or 1.' }),
  }),
};

module.exports = subscribeUserSchemas;
