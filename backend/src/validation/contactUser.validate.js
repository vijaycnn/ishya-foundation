const Joi = require('joi');

// Field names match the payload sent by the website "Get in touch" form.
const contactUserSchemas = {
  create: Joi.object({
    first_name: Joi.string().trim().max(100).pattern(/^[A-Za-z ]+$/).required()
      .messages({
        'string.empty': 'First name is required.',
        'any.required': 'First name is required.',
        'string.max': 'First name must not exceed 100 characters.',
        'string.pattern.base': 'First name can contain letters only.',
      }),
    last_name: Joi.string().trim().max(100).pattern(/^[A-Za-z ]+$/).required()
      .messages({
        'string.empty': 'Last name is required.',
        'any.required': 'Last name is required.',
        'string.max': 'Last name must not exceed 100 characters.',
        'string.pattern.base': 'Last name can contain letters only.',
      }),
    email: Joi.string().trim().lowercase().email({ tlds: { allow: false } }).max(150).required()
      .messages({
        'string.empty': 'Email is required.',
        'any.required': 'Email is required.',
        'string.email': 'Please enter a valid email address.',
        'string.max': 'Email must not exceed 150 characters.',
      }),
    phone_number: Joi.string().trim().pattern(/^[0-9]{10}$/).required()
      .messages({
        'string.empty': 'Phone number is required.',
        'any.required': 'Phone number is required.',
        'string.pattern.base': 'Phone number must be exactly 10 digits.',
      }),
    message: Joi.string().trim().min(2).max(2000).required()
      .messages({
        'string.empty': 'Message is required.',
        'any.required': 'Message is required.',
        'string.min': 'Message is too short.',
        'string.max': 'Message must not exceed 2000 characters.',
      }),
  }).unknown(false).messages({
    'object.unknown': 'Invalid field: {#label}.',
  }),

  changeStatus: Joi.object({
    contactUserId: Joi.number().integer().positive().required()
      .messages({ 'any.required': 'Contact id is required.', 'number.base': 'Invalid contact id.' }),
    status: Joi.number().valid(0, 1).required()
      .messages({ 'any.required': 'Status is required.', 'any.only': 'Status must be 0 or 1.' }),
  }),
};

module.exports = contactUserSchemas;
