const Joi = require('joi');

// Keep in sync with website/src/constants/joinUs.js and website/src/constants/donationCategories.js
const USER_TYPES = ['volunteer', 'teacher', 'donor', 'partner'];
const DONATION_PURPOSES = ['school', 'women', 'higher_education', 'healthcare'];

const TEXT_MIN = 2;
const TEXT_MAX = 2000;

// letters with single spaces between words, e.g. "Mary Ann"
const NAME_PATTERN = /^[A-Za-z]+(?: [A-Za-z]+)*$/;
const ORGANIZATION_PATTERN = /^[A-Za-z0-9][A-Za-z0-9 .,&'()\/-]*$/;
const PHONE_PATTERN = /^[0-9]{10}$/;

const name = (label) =>
  Joi.string().trim().max(100).pattern(NAME_PATTERN).required().messages({
    'string.base': `${label} is required.`,
    'string.empty': `${label} is required.`,
    'any.required': `${label} is required.`,
    'string.max': `${label} must not exceed 100 characters.`,
    'string.pattern.base': `${label} can contain letters and spaces only.`,
  });

const email = Joi.string().trim().lowercase().email({ tlds: { allow: false } }).max(150).required()
  .messages({
    'string.base': 'Please enter a valid email address.',
    'string.empty': 'Email is required.',
    'any.required': 'Email is required.',
    'string.email': 'Please enter a valid email address.',
    'string.max': 'Email must not exceed 150 characters.',
  });

const phone = Joi.string().trim().pattern(PHONE_PATTERN).required()
  .messages({
    'string.base': 'Phone number is required.',
    'string.empty': 'Phone number is required.',
    'any.required': 'Phone number is required.',
    'string.pattern.base': 'Phone number must be exactly 10 digits.',
  });

const longText = (label) =>
  Joi.string().trim().min(TEXT_MIN).max(TEXT_MAX).required().messages({
    'string.base': `${label} is required.`,
    'string.empty': `${label} is required.`,
    'any.required': `${label} is required.`,
    'string.min': `${label} is too short.`,
    'string.max': `${label} must not exceed ${TEXT_MAX} characters.`,
  });

// fields every form sends
const common = {
  userType: Joi.string().valid(...USER_TYPES).required(),
  // honeypot: hidden field that real users never fill; bots usually do
  website: Joi.string().allow('').max(200).optional(),
};

const strict = (shape) =>
  Joi.object({ ...common, ...shape }).unknown(false).messages({
    'object.unknown': 'Invalid request.',
  });

const joinUsUserSchemas = {
  USER_TYPES,
  DONATION_PURPOSES,

  // only checks the type, so the matching form schema below can be picked
  userType: Joi.object({
    userType: Joi.string().valid(...USER_TYPES).required()
      .messages({
        'any.required': 'Please select how you want to join.',
        'any.only': 'Please select how you want to join.',
        'string.base': 'Please select how you want to join.',
      }),
  }).unknown(true),

  // one schema per form; payload field names match the website Join Us form
  create: {
    volunteer: strict({
      full_name: name('Full name'),
      email,
      phone_number: phone,
      volunteer_reason: longText('Reason to volunteer'),
    }),

    teacher: strict({
      full_name: name('Full name'),
      email,
      phone_number: phone,
      teaching_experience: Joi.number().integer().min(0).max(60).required()
        .messages({
          'number.base': 'Teaching experience must be a number of years.',
          'number.integer': 'Teaching experience must be a whole number of years.',
          'number.min': 'Teaching experience cannot be negative.',
          'number.max': 'Teaching experience must not exceed 60 years.',
          'any.required': 'Teaching experience is required.',
        }),
      subjects: Joi.string().trim().min(TEXT_MIN).max(255).required()
        .messages({
          'string.base': 'Subjects are required.',
          'string.empty': 'Subjects are required.',
          'any.required': 'Subjects are required.',
          'string.min': 'Subjects is too short.',
          'string.max': 'Subjects must not exceed 255 characters.',
        }),
    }),

    donor: strict({
      full_name: name('Full name'),
      email,
      donation_purpose: Joi.string().valid(...DONATION_PURPOSES).required()
        .messages({
          'string.base': 'Please select a purpose of donation.',
          'string.empty': 'Please select a purpose of donation.',
          'any.required': 'Please select a purpose of donation.',
          'any.only': 'Please select a valid purpose of donation.',
        }),
    }),

    partner: strict({
      organization_name: Joi.string().trim().min(TEXT_MIN).max(150).pattern(ORGANIZATION_PATTERN).required()
        .messages({
          'string.base': 'Organization name is required.',
          'string.empty': 'Organization name is required.',
          'any.required': 'Organization name is required.',
          'string.min': 'Organization name is too short.',
          'string.max': 'Organization name must not exceed 150 characters.',
          'string.pattern.base': 'Organization name contains invalid characters.',
        }),
      contact_person: name('Contact person'),
      email,
      partnership_details: longText('Partnership details'),
    }),
  },

  changeStatus: Joi.object({
    joinUsUserId: Joi.number().integer().positive().required()
      .messages({ 'any.required': 'Record id is required.', 'number.base': 'Invalid record id.' }),
    status: Joi.number().valid(0, 1).required()
      .messages({ 'any.required': 'Status is required.', 'any.only': 'Status must be 0 or 1.' }),
  }),
};

module.exports = joinUsUserSchemas;
