// Join Us form: form definitions + submit call.
// Backend: POST /backend-api/joinUsUser/create (same-origin, passed on to the API by src/app/backend-api/[resource]/create/route.js) -> { status, data: { userType, donationPurpose }, message }
// Field names and limits must stay in sync with backend/src/validation/joinUsUser.validate.js

import { DONATION_CATEGORIES } from "@/constants/donationCategories";

export const SUCCESS_MESSAGE_TIMEOUT = 30 * 1000;
const REQUEST_TIMEOUT = 15 * 1000;

export const NAME_MAX_LENGTH = 100;
export const EMAIL_MAX_LENGTH = 150;
export const TEXT_MAX_LENGTH = 2000;

export const JOIN_US_MESSAGES = {
  generic: "Error submitting the form. Please try again.",
  network: "Unable to connect to the server. Please check your internet connection and try again.",
  // online, but the request was blocked (e.g. browser permission prompt answered "Block") or the API is down
  unreachable: "Unable to reach the server right now. Please try again later.",
  timeout: "The request timed out. Please try again.",
  framed: "Please open this page directly to submit the form.",
  invalidDonation: "Please select a valid purpose of donation.",
};

// tab order on the page; `key` is the userType sent to the backend
export const USER_TYPES = [
  { key: "volunteer", label: "Volunteer" },
  { key: "teacher", label: "Teacher" },
  { key: "donor", label: "Donor" },
  { key: "partner", label: "Partner" },
];

const fullName = { name: "full_name", label: "Full Name", type: "text", maxLength: NAME_MAX_LENGTH, kind: "name" };
const email = { name: "email", label: "Email", type: "email", maxLength: EMAIL_MAX_LENGTH };
const phone = { name: "phone_number", label: "Phone Number", type: "tel", maxLength: 10, kind: "phone" };

export const FORM_FIELDS = {
  volunteer: {
    fields: [
      fullName,
      email,
      phone,
      { name: "volunteer_reason", label: "Why do you want to volunteer?", type: "textarea", maxLength: TEXT_MAX_LENGTH },
    ],
    submitText: "Become a Volunteer",
  },
  teacher: {
    fields: [
      fullName,
      email,
      phone,
      { name: "teaching_experience", label: "Teaching Experience (in years)", type: "number", min: 0, max: 60 },
      { name: "subjects", label: "Subjects you can teach", type: "text", maxLength: 255 },
    ],
    submitText: "Apply as a Teacher",
  },
  donor: {
    fields: [
      fullName,
      email,
      {
        name: "donation_purpose",
        label: "Purpose of Donation",
        type: "select",
        options: DONATION_CATEGORIES.map(({ key, label }) => ({ value: key, label })),
      },
    ],
    submitText: "Donate Now",
  },
  partner: {
    fields: [
      { name: "organization_name", label: "Organization Name", type: "text", maxLength: 150 },
      { name: "contact_person", label: "Contact Person", type: "text", maxLength: NAME_MAX_LENGTH, kind: "name" },
      email,
      { name: "partnership_details", label: "How can you partner with us?", type: "textarea", maxLength: TEXT_MAX_LENGTH },
    ],
    submitText: "Join as a Partner",
  },
};

export function emptyForm(userType) {
  const values = {};
  FORM_FIELDS[userType].fields.forEach((field) => {
    values[field.name] = "";
  });
  return values;
}

/** Returns an error message, or null when the form looks valid. The backend checks everything again. */
export function validateJoinUsForm(userType, values) {
  const nameRegex = /^[A-Za-z]+(?: [A-Za-z]+)*$/;
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const phoneRegex = /^[0-9]{10}$/;

  for (const field of FORM_FIELDS[userType].fields) {
    const value = String(values[field.name] ?? "").trim();
    if (!value) return `${field.label} is required.`;
    if (field.kind === "name" && !nameRegex.test(value)) return `${field.label} can contain letters and spaces only.`;
    if (field.kind === "phone" && !phoneRegex.test(value)) return "Phone number must be exactly 10 digits.";
    if (field.type === "email" && (value.length > EMAIL_MAX_LENGTH || !emailRegex.test(value))) {
      return "Please enter a valid email address.";
    }
    if (field.type === "textarea" && value.length < 2) return `${field.label} is too short.`;
    if (field.maxLength && value.length > field.maxLength) {
      return `${field.label} must not exceed ${field.maxLength} characters.`;
    }
    if (field.type === "number") {
      const years = Number(value);
      if (!Number.isInteger(years) || years < field.min || years > field.max) {
        return `${field.label} must be a whole number between ${field.min} and ${field.max}.`;
      }
    }
    if (field.type === "select" && !field.options.some((option) => option.value === value)) {
      return JOIN_US_MESSAGES.invalidDonation;
    }
  }
  return null;
}

/**
 * Sends the form. Never throws.
 * @param {string} userType volunteer | teacher | donor | partner
 * @param {object} values   fields of that form only
 * @param {string} website  honeypot value (empty for real users)
 * @returns {Promise<{ ok: boolean, message: string, data?: object }>}
 */
export async function submitJoinUs(userType, values, website = "") {
  const controller = new AbortController();
  const abortTimer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT);

  const payload = { userType, website };
  FORM_FIELDS[userType].fields.forEach((field) => {
    const value = String(values[field.name] ?? "").trim();
    payload[field.name] = field.type === "number" ? Number(value) : value;
  });

  try {
    const response = await fetch("/backend-api/joinUsUser/create", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
    const data = await response.json().catch(() => null);

    if (response.ok && data?.status === "success") {
      return { ok: true, message: data.message, data: data.data };
    }
    // server messages are plain text; callers render them as text (never as HTML)
    return { ok: false, message: data?.message || JOIN_US_MESSAGES.generic };
  } catch (error) {
    return {
      ok: false,
      message:
        error?.name === "AbortError"
          ? JOIN_US_MESSAGES.timeout
          : navigator.onLine === false
            ? JOIN_US_MESSAGES.network
            : JOIN_US_MESSAGES.unreachable,
    };
  } finally {
    clearTimeout(abortTimer);
  }
}
