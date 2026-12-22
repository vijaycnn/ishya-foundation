import { decode } from "he";

// Blogs are published in Indian time
export const BLOG_TIME_ZONE = "Asia/Kolkata";

export function formatDate(date, timeZone = "UTC") {
    if (!date) return "";

    return new Date(date).toLocaleDateString("en-US", {
        month: "short",
        day: "2-digit",
        year: "numeric",
        timeZone,
    });
}

function htmlToText(html) {
    // Decode HTML entities
    let text = decode(String(html));

    // Remove HTML tags
    text = text.replace(/<[^>]*>/g, " ");

    // Decode entities again
    text = decode(text);

    // Normalize whitespace
    return text
        .replace(/[\s\u00A0]+/g, " ")
        .trim();
}

// Text pasted into the admin editor often has non-breaking spaces between all its words. The
// browser then sees one endless word and cuts it in the middle of a word at the end of each
// line. Turns them into normal spaces; a paragraph holding nothing else stays a blank line.
// Also the narrow (U+202F) and figure (U+2007) no-break spaces some apps copy (Mac, Excel, PDF).
const NO_BREAK_SPACE = "&nbsp;|&#160;|&#xa0;|\\u00a0|&#8239;|&#x202f;|\\u202f|&#8199;|&#x2007;|\\u2007";
const NO_BREAK_SPACES = new RegExp(
    `<p[^>]*>[ \\n]*(?:(?:${NO_BREAK_SPACE})[ \\n]*)+<\\/p>|${NO_BREAK_SPACE}`,
    "gi"
);

export function normalizeSpaces(html) {
    return String(html || "").replace(
        NO_BREAK_SPACES,
        (match) => (match.startsWith("<") ? "<p><br></p>" : " ")
    );
}

// Reading time of a blog at an average of 200 words a minute, e.g. "7 min"
export function readingTime(html) {
    if (!html) return "";

    const words = htmlToText(html).split(" ").filter(Boolean).length;
    return `${Math.max(1, Math.ceil(words / 200))} min`;
}

export function truncateHtml(html, maxLength = 100) {
    if (!html) return "";

    const cleanText = htmlToText(html);

    if (cleanText.length <= maxLength) {
        return cleanText;
    }

    return cleanText.substring(0, maxLength).trim() + "...";
}