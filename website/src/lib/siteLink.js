// Links typed in admin (button links etc.) can be external ("https://...") or a page of this
// site. A site link without a leading "/" (e.g. "contactus") would be resolved relative to the
// current page (/about-us/contactus -> 404), so it is always made absolute here.

export const isExternalLink = (link) =>
  /^(https?:)?\/\//i.test(link) || /^(mailto|tel):/i.test(link);

// "contactus" -> "/contactus"; external links and "/..." are returned as they are; empty -> ""
export const toSiteHref = (link) => {
  const value = String(link || "").trim();
  if (!value) return "";
  if (isExternalLink(value) || value.startsWith("/") || value.startsWith("#")) return value;
  return `/${value}`;
};

// Follows an admin-entered link: external ones open in a new tab, site pages use the router.
export const openSiteLink = (link, router) => {
  const href = toSiteHref(link);
  if (!href) return;
  if (/^https?:\/\//i.test(href) || href.startsWith("//")) {
    window.open(href, "_blank", "noopener,noreferrer");
  } else if (isExternalLink(href)) {
    window.location.href = href; // mailto: / tel:
  } else {
    router.push(href);
  }
};

// Strict check for optional links (home banners): returns the link when it is a full http(s)
// URL or a "/page" of this site, otherwise "" so the caller can render without a link.
// Same rules as backend/src/utils/linkUrl.js.
export const toSafeHref = (link) => {
  const value = typeof link === "string" ? link.trim() : "";
  if (!value || /[\s<>"\\]/.test(value)) return "";
  try {
    decodeURI(value); // throws on broken escapes such as "/%zz"
    if (value.startsWith("/")) {
      return value.startsWith("//") || /[[\]]/.test(value) ? "" : value;
    }
    if (!/^https?:\/\/[^/]/i.test(value)) return "";
    return /^[^.]+(\.[^.]+)+$/.test(new URL(value).hostname) ? value : "";
  } catch {
    return "";
  }
};
