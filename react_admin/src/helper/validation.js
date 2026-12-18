/**
 * Check whether a ReactQuill HTML value is empty.
 *
 * Handles values like:
 * <p><br></p>
 * <p></p>
 * <p>&nbsp;</p>
 * <p>   </p>
 *
 * @param {string} value
 * @returns {boolean}
 */
export const isQuillEmpty = (value) => {
  if (!value) {
    return true;
  }

  const temp = document.createElement("div");
  temp.innerHTML = value;

  const text = temp.textContent || temp.innerText || "";

  return !text.replace(/\u00a0/g, " ").trim();
};

export const MAX_LINK_LENGTH = 500;

/**
 * Validate an optional link: a full http(s) URL or a page of the website ("/donate").
 * Same rules as backend/src/utils/linkUrl.js.
 *
 * @param {string} input
 * @returns {string} error message, or "" when valid or blank
 */
export const getLinkUrlError = (input) => {
  const value = (input || "").trim();
  if (!value) return "";
  if (value.length > MAX_LINK_LENGTH) {
    return `Link can be up to ${MAX_LINK_LENGTH} characters.`;
  }

  const message = "Enter a full URL (https://example.com) or a site page (/donate).";
  if (/[\s<>"\\]/.test(value)) return message;
  try {
    decodeURI(value); // throws on broken escapes such as "/%zz"
    if (value.startsWith("/")) {
      return value.startsWith("//") || /[[\]]/.test(value) ? message : "";
    }
    if (!/^https?:\/\/[^/]/i.test(value)) return message;
    return /^[^.]+(\.[^.]+)+$/.test(new URL(value).hostname) ? "" : message;
  } catch {
    return message;
  }
};
