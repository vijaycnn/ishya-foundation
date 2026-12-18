// Same-origin endpoint for the public website forms (Join Us, Contact Us, Subscribe, Submit Blog).
//
// The browser posts to this website's own address, e.g. /backend-api/joinUsUser/create, and this
// handler passes the request on to the backend API (API_BASE_URL) from the Next server.
// The browser therefore never calls the API's host/port directly: no cross-origin request and
// no browser "wants to access other apps and services on this device" permission prompt.
// Nothing third-party is involved; it is only our own website server talking to our own API.

// keep in sync with the website forms; anything else (e.g. admin endpoints) is not passed on
const ALLOWED_RESOURCES = new Set(["joinUsUser", "contactUser", "subscribeUser", "blogSubmission"]);

const MAX_BODY_BYTES = 20 * 1024; // the largest form (2 x 2000-character text) is far below this
// Submit Blog carries up to 10,000 characters of content (up to 3 bytes each in UTF-8)
const MAX_BODY_BYTES_BY_RESOURCE = { blogSubmission: 64 * 1024 };
const API_TIMEOUT = 15 * 1000;

const UNREACHABLE_MESSAGE = "Unable to reach the server right now. Please try again later.";

const jsonError = (status, message) =>
  Response.json({ status: "error", message }, { status, headers: { "Cache-Control": "no-store" } });

export async function POST(request, { params }) {
  const { resource } = await params;
  if (!ALLOWED_RESOURCES.has(resource)) {
    return jsonError(404, "Not found.");
  }

  const apiBaseUrl = (process.env.API_BASE_URL || process.env.NEXT_PUBLIC_API_URL || "").replace(/\/+$/, "");
  if (!apiBaseUrl) {
    console.error("backend-api: API_BASE_URL is not configured");
    return jsonError(500, UNREACHABLE_MESSAGE);
  }

  if (!(request.headers.get("content-type") || "").toLowerCase().startsWith("application/json")) {
    return jsonError(415, "Invalid request.");
  }
  const maxBodyBytes = MAX_BODY_BYTES_BY_RESOURCE[resource] || MAX_BODY_BYTES;
  if (Number(request.headers.get("content-length") || 0) > maxBodyBytes) {
    return jsonError(413, "Invalid request.");
  }
  const body = await request.text();
  if (Buffer.byteLength(body) > maxBodyBytes) {
    return jsonError(413, "Invalid request.");
  }

  const headers = { "Content-Type": "application/json" };
  // visitor's address, so the API's per-IP submit limits count visitors, not this server
  const forwardedFor = request.headers.get("x-forwarded-for");
  if (forwardedFor) headers["X-Forwarded-For"] = forwardedFor;

  try {
    const apiResponse = await fetch(`${apiBaseUrl}/${resource}/create`, {
      method: "POST",
      headers,
      body,
      cache: "no-store",
      signal: AbortSignal.timeout(API_TIMEOUT),
    });
    return new Response(await apiResponse.text(), {
      status: apiResponse.status,
      headers: {
        "Content-Type": apiResponse.headers.get("content-type") || "application/json",
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error(`backend-api: ${resource}/create failed:`, error?.name || error);
    return jsonError(error?.name === "TimeoutError" ? 504 : 502, UNREACHABLE_MESSAGE);
  }
}
