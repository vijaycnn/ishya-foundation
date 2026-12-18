import axiosInstance from "./constants/axiosInstance";

const homeRoute = import.meta.env.VITE_API_HOME_ROUTE + import.meta.env.VITE_API_ADMIN_ALIAS;

// Posts with the logged-in user's token. An expired session goes back to login, as on every
// admin screen; other failures throw an Error with the message sent by the API.
const securePost = async (url, body, fallback) => {
  try {
    const { data } = await axiosInstance.post(url, body);
    return data;
  } catch (err) {
    const status = err?.response?.status;
    if (status === 401 || status === 403) {
      sessionStorage.removeItem("isAuthenticated");
      localStorage.clear();
      window.location.href = homeRoute;
      throw new Error("Your session has expired. Please login again.");
    }
    throw new Error(err?.response?.data?.message || fallback);
  }
};

// S3 upload link for `file`: { uploadUrl, fileUrl, key }. The link works only for this file's
// type and size, so upload it with the header "Content-Type": file.type.
// `folderPath` must be one of UPLOAD_FOLDERS in backend upload.controller.js.
export const requestUploadUrl = (file, folderPath) =>
  securePost(
    "/enquiry/generateUrl",
    { fileName: file.name, fileType: file.type, fileSize: file.size, folderPath },
    "Unable to generate upload URL."
  );

// Temporary link to view an uploaded file: { downloadUrl }
export const requestDownloadUrl = (key) =>
  securePost("/enquiry/download-url", { key }, "Unable to open the file.");
