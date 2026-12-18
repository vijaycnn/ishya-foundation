// Optional link typed in admin: a full http(s) URL or a page of this site ("/donate").
// Same rules in react_admin/src/helper/validation.js and website/src/lib/siteLink.js.
const MAX_LINK_LENGTH = 500;

const isValidLinkUrl = (value) => {
    if (value.length > MAX_LINK_LENGTH || /[\s<>"\\]/.test(value)) return false;
    try {
        decodeURI(value); // throws on broken escapes such as "/%zz"
        if (value.startsWith('/')) return !value.startsWith('//') && !/[[\]]/.test(value);
        if (!/^https?:\/\/[^/]/i.test(value)) return false;
        return /^[^.]+(\.[^.]+)+$/.test(new URL(value).hostname);
    } catch {
        return false;
    }
};

// Returns { value } (null when blank) or { error }
const parseLinkUrl = (input) => {
    if (input === undefined || input === null) return { value: null };
    const value = typeof input === 'string' ? input.trim() : null;
    if (value === '') return { value: null };
    if (value === null || !isValidLinkUrl(value)) {
        return { error: `Invalid link URL. Use a full URL (https://example.com) or a site page (/donate), max. ${MAX_LINK_LENGTH} characters.` };
    }
    return { value };
};

module.exports = { parseLinkUrl };
