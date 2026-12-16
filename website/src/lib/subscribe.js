// Shared newsletter subscribe logic (used by SubscribePopup and Footer).
// Backend: POST /backend-api/subscribeUser/create (same-origin, passed on to the API by src/app/backend-api/[resource]/create/route.js) -> { status, message }

export const EMAIL_MAX_LENGTH = 150;            // keep in sync with backend validation
export const SUCCESS_MESSAGE_TIMEOUT = 30 * 1000;
const REQUEST_TIMEOUT = 15 * 1000;

export const SUBSCRIBE_MESSAGES = {
  emptyEmail: 'Please enter your email address.',
  invalidEmail: 'Please enter a valid email address.',
  success: 'Thank you for subscribing! You will now receive our latest updates.',
  generic: 'Something went wrong. Please try again later.',
  network: 'Unable to connect to the server. Please check your internet connection and try again.',
  timeout: 'The request timed out. Please try again.',
  framed: 'Please open this page directly to subscribe.',
};

/** Returns an error message, or null when the email looks valid. */
export function validateSubscribeEmail(email) {
  const value = (email || '').trim();
  if (!value) return SUBSCRIBE_MESSAGES.emptyEmail;
  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (value.length > EMAIL_MAX_LENGTH || !emailPattern.test(value)) {
    return SUBSCRIBE_MESSAGES.invalidEmail;
  }
  return null;
}

/** Click-jacking guard: true when this page is displayed inside another page's frame. */
export function isFramed() {
  try {
    return window.top !== window.self;
  } catch {
    return true; // cross-origin parent blocks access to window.top
  }
}

/**
 * Sends the subscription. Never throws.
 * @param {string} email
 * @param {string} website honeypot value (empty for real users)
 * @returns {Promise<{ ok: boolean, message: string }>}
 */
export async function subscribeEmail(email, website = '') {
  const controller = new AbortController();
  const abortTimer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT);

  try {
    const response = await fetch("/backend-api/subscribeUser/create", {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: (email || '').trim(), website }),
      signal: controller.signal,
    });
    const data = await response.json().catch(() => null);

    if (response.ok && data?.status === 'success') {
      return { ok: true, message: data.message || SUBSCRIBE_MESSAGES.success };
    }
    // server messages are plain text; callers render them as text (never as HTML)
    return { ok: false, message: data?.message || SUBSCRIBE_MESSAGES.generic };
  } catch (error) {
    return {
      ok: false,
      message: error?.name === 'AbortError' ? SUBSCRIBE_MESSAGES.timeout : SUBSCRIBE_MESSAGES.network,
    };
  } finally {
    clearTimeout(abortTimer);
  }
}
