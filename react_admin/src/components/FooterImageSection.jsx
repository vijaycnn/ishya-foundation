import React, { useEffect, useRef, useState } from "react";
import { Card, Button, Form, Alert, Badge, Spinner } from "react-bootstrap";
import { useNavigate } from "react-router-dom";
import axiosInstance from "../helper/constants/axiosInstance";
import {
  prepareBannerImage,
  formatBytes,
  BANNER_IMAGE_TYPES,
  MAX_INPUT_BYTES,
} from "../helper/imageCompress";

const adminAlias = import.meta.env.VITE_API_ADMIN_ALIAS;
const EMPTY = { hasImage: false, status: 0, fileViewUrl: null };

// Image shown just above the website footer. `page`: page name in "PageMasters" (home, about).
const FooterImageSection = ({ page, emptyNote = "Nothing is shown on the website until you upload one." }) => {
  const navigate = useNavigate();
  const api = `/page/${page}/footerImage`;

  const [image, setImage] = useState(EMPTY);
  const [loaded, setLoaded] = useState(false);
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState("");
  const [fileInfo, setFileInfo] = useState("");
  const [action, setAction] = useState(""); // "" | "load" | "prepare" | "save" | "status"
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const inputRef = useRef(null);
  const busyRef = useRef(false); // blocks double clicks before the buttons re-render as disabled
  const timerRef = useRef(null);

  // Runs one action at a time; repeated clicks meanwhile are ignored
  const run = async (name, task, fallback) => {
    if (busyRef.current) return;
    busyRef.current = true;
    setAction(name);
    setError("");
    setSuccessMsg("");
    try {
      await task();
    } catch (err) {
      if (err?.response?.status === 401 || err?.response?.status === 403) {
        sessionStorage.removeItem("isAuthenticated");
        localStorage.clear();
        navigate(adminAlias);
        return;
      }
      setError(err?.response?.data?.message || err?.userMessage || fallback);
    } finally {
      busyRef.current = false;
      setAction("");
    }
  };

  // Returns the response data, or throws with the message sent by the API
  const call = async (request) => {
    const res = await request;
    if (res.data.status !== "success") {
      throw Object.assign(new Error(res.data.message), { userMessage: res.data.message });
    }
    return res.data;
  };

  const showSuccess = (message) => {
    clearTimeout(timerRef.current);
    setSuccessMsg(message);
    timerRef.current = setTimeout(() => setSuccessMsg(""), 3000);
  };

  const load = () =>
    run("load", async () => {
      const { data } = await call(axiosInstance.get(api));
      setImage(data);
      setLoaded(true);
    }, "Unable to load the footer image.");

  useEffect(() => {
    load();
    return () => clearTimeout(timerRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => () => preview && URL.revokeObjectURL(preview), [preview]);

  const clearFile = () => {
    setFile(null);
    setPreview("");
    setFileInfo("");
    if (inputRef.current) inputRef.current.value = "";
  };

  const handleFileChange = (e) => {
    const picked = e.target.files?.[0];
    if (!picked) {
      clearFile();
      return;
    }
    run("prepare", async () => {
      setFile(null);
      setPreview("");
      setFileInfo("");
      try {
        const { file: ready, compressed, originalSize } = await prepareBannerImage(picked);
        setFile(ready);
        setPreview(URL.createObjectURL(ready));
        setFileInfo(
          compressed
            ? `Compressed from ${formatBytes(originalSize)} to ${formatBytes(ready.size)}.`
            : `Size: ${formatBytes(ready.size)}`
        );
      } catch (err) {
        clearFile();
        throw Object.assign(err, { userMessage: err.message });
      }
    }, "This image could not be read. Please try another file.");
  };

  const handleSave = () => {
    if (!file) return;
    run("save", async () => {
      const { data: upload } = await call(
        axiosInstance.post(`${api}/uploadUrl`, { fileType: file.type, fileSize: file.size })
      );
      const put = await fetch(upload.uploadUrl, {
        method: "PUT",
        headers: { "Content-Type": file.type },
        body: file,
      });
      if (!put.ok) throw new Error("Image upload failed");
      const { data, message } = await call(axiosInstance.post(api, { key: upload.key }));
      setImage(data);
      clearFile();
      showSuccess(message);
    }, "Unable to upload the image. Please try again.");
  };

  const handleToggle = () =>
    run("status", async () => {
      const { data, message } = await call(
        axiosInstance.post(`${api}/status`, { status: image.status === 1 ? 0 : 1 })
      );
      setImage(data);
      showSuccess(message);
    }, "Unable to change the status.");

  const busy = action !== "";
  const active = image.status === 1;

  return (
    <Card>
      <Card.Body>
        {error && <Alert variant="danger" onClose={() => setError("")} dismissible>⚠️ {error}</Alert>}
        {successMsg && <Alert variant="success">{successMsg}</Alert>}

        {!loaded ? (
          <div className="text-center p-4">
            {busy ? (
              <Spinner animation="border" />
            ) : (
              <Button variant="outline-primary" size="sm" onClick={load}>Try again</Button>
            )}
          </div>
        ) : (
          <>
            <div className="d-flex justify-content-between align-items-start mb-2">
              <h6 className="mb-0">Image above the footer</h6>
              {image.hasImage && (
                <Form.Check
                  type="switch"
                  id={`footer-image-status-${page}`}
                  checked={active}
                  onChange={handleToggle}
                  disabled={busy}
                  label={active ? <Badge bg="success">Active</Badge> : <Badge bg="secondary">Inactive</Badge>}
                />
              )}
            </div>
            <p className="text-muted mb-3">
              <small>
                Shown full width, just above the website footer, only while <b>Active</b>.
                Recommended: a wide image, 1920 px across. JPG, PNG, WEBP or GIF. Images over 500 KB are
                compressed automatically (max. {formatBytes(MAX_INPUT_BYTES)}); GIFs must be 5 MB or less.
              </small>
            </p>

            {preview || image.fileViewUrl ? (
              <div className="mb-3">
                <small className="text-muted d-block mb-1">{preview ? "New image (not saved yet)" : "Current image"}</small>
                <img
                  src={preview || image.fileViewUrl}
                  alt="Footer preview"
                  style={{ maxWidth: "100%", maxHeight: 220, borderRadius: 6, opacity: preview || active ? 1 : 0.5 }}
                />
              </div>
            ) : (
              <p className="text-muted">
                {image.hasImage ? "Preview is not available." : `No image uploaded yet. ${emptyNote}`}
              </p>
            )}

            <Form.Group controlId={`footer-image-file-${page}`}>
              <Form.Label className="fw-medium">{image.hasImage ? "Replace image" : "Upload image"}</Form.Label>
              <Form.Control
                ref={inputRef}
                type="file"
                accept={BANNER_IMAGE_TYPES.join(",")}
                onChange={handleFileChange}
                disabled={busy}
              />
              {action === "prepare" && (
                <small className="text-muted d-block mt-1">
                  <Spinner size="sm" animation="border" /> Checking / compressing image…
                </small>
              )}
              {fileInfo && <small className="text-success d-block mt-1">{fileInfo}</small>}
            </Form.Group>

            <div className="text-end mt-3">
              {file && (
                <Button variant="outline-secondary" className="me-2" onClick={clearFile} disabled={busy}>
                  Cancel
                </Button>
              )}
              <Button variant="primary" onClick={handleSave} disabled={!file || busy}>
                {action === "save" ? "Uploading…" : "Save Image"}
              </Button>
            </div>
          </>
        )}
      </Card.Body>
    </Card>
  );
};

export default FooterImageSection;
