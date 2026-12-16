// Single source of donation categories and their payment-gateway (Razorpay) links.
// Used by the Donate page dropdown and the Join Us "Donor" form.
// `key` is what the backend stores; keep the keys in sync with
// backend/src/validation/joinUsUser.validate.js (DONATION_PURPOSES).

export const DONATION_CATEGORIES = [
  { key: "school", label: "Send a Child to School", url: "https://rzp.io/rzp/donateforschool" },
  { key: "women", label: "Help Women Gain Skills", url: "https://rzp.io/rzp/donateforwomen" },
  { key: "higher_education", label: "Sponsor Higher Education", url: "https://rzp.io/rzp/donateforhigheredu" },
  { key: "healthcare", label: "Support Healthcare Access", url: "https://rzp.io/rzp/donateforhealthcare" },
];

// general donation form, used when no category is chosen on the Donate page
export const DEFAULT_DONATION_URL = "https://rzp.io/rzp/4QiMoMC";

/**
 * Payment link for a category key, or null for an unknown key.
 * Redirects only ever go to these fixed links, never to a URL taken from user input or an API reply.
 */
export function getDonationUrl(key) {
  const category = DONATION_CATEGORIES.find((item) => item.key === key);
  return category ? category.url : null;
}
