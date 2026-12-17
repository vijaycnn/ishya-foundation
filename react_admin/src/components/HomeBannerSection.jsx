import React, { useEffect, useRef, useState } from "react";
import { Card, Button, Form, Alert, Table, Badge, Spinner } from "react-bootstrap";
import { useNavigate } from "react-router-dom";
import { BiUpArrowAlt, BiDownArrowAlt, BiTrash, BiImageAdd, BiSave } from "react-icons/bi";
import axiosInstance from "../helper/constants/axiosInstance";
import {
  prepareBannerImage,
  formatBytes,
  BANNER_IMAGE_TYPES,
  MAX_INPUT_BYTES,
} from "../helper/imageCompress";

const adminAlias = import.meta.env.VITE_API_ADMIN_ALIAS;
const baseURL = import.meta.env.VITE_API_BASE_URL_BACKEND + "/api";

// Home page carousel banners (table "BannerGalleries", pageId = home page)
const PAGE = "home";
const API = `/banner/page/${PAGE}`;
const MAX_BANNERS = 10;
const ACCEPT = BANNER_IMAGE_TYPES.join(",");

const HomeBannerSection = () => {
  const navigate = useNavigate();

  const [banners, setBanners] = useState([]);
  const [titles, setTitles] = useState({}); // edited titles by banner id
  const [loading, setLoading] = useState(false);
  const [busyId, setBusyId] = useState(null); // row currently saving
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  // "Add banner" form
  const [newFile, setNewFile] = useState(null);
  const [newPreview, setNewPreview] = useState("");
  const [newTitle, setNewTitle] = useState("");
  const [fileInfo, setFileInfo] = useState("");
  const [fileError, setFileError] = useState("");
  const [preparing, setPreparing] = useState(false);
  const [adding, setAdding] = useState(false);
  const addInputRef = useRef(null);

  const handleLogout = () => {
    sessionStorage.removeItem("isAuthenticated");
    localStorage.clear();
    navigate(adminAlias);
  };

  const handleApiError = (err, fallback) => {
    console.log(fallback, err);
    if (err?.status === 403 || err?.response?.status === 403) {
      handleLogout();
      return;
    }
    setError(err?.response?.data?.message || err?.message || fallback);
  };

  const showSuccess = (msg) => {
    setError("");
    setSuccessMsg(msg);
    setTimeout(() => setSuccessMsg(""), 3000);
  };

  const fetchBanners = async () => {
    setLoading(true);
    try {
      const res = await axiosInstance.get(`${API}/list`);
      if (res.data.status === "success") {
        const list = res.data.data || [];
        setBanners(list);
        setTitles(Object.fromEntries(list.map((b) => [b.id, b.title || ""])));
      } else {
        setError(res.data.message);
      }
    } catch (err) {
      handleApiError(err, "Unable to load banners");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBanners();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => () => newPreview && URL.revokeObjectURL(newPreview), [newPreview]);

  // Validate + compress when needed. Returns { file, info } or { error }.
  const prepareFile = async (file) => {
    if (!file) return { error: "Please select an image." };
    setPreparing(true);
    try {
      const { file: ready, compressed, originalSize } = await prepareBannerImage(file);
      const info = compressed
        ? `Compressed from ${formatBytes(originalSize)} to ${formatBytes(ready.size)}.`
        : `Size: ${formatBytes(ready.size)}`;
      return { file: ready, info };
    } catch (err) {
      return { error: err.message };
    } finally {
      setPreparing(false);
    }
  };

  const uploadToS3 = async (file) => {
    const res = await fetch(`${baseURL}/enquiry/generateUrl`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ fileName: file.name, fileType: file.type }),
    });
    const { uploadUrl, fileUrl } = await res.json();
    if (!uploadUrl) throw new Error("Could not get upload URL");

    const put = await fetch(uploadUrl, {
      method: "PUT",
      headers: { "Content-Type": file.type },
      body: file,
    });
    if (put.status !== 200) throw new Error("Image upload failed");
    return fileUrl.trim();
  };

  const resetAddForm = () => {
    setNewFile(null);
    setNewPreview("");
    setNewTitle("");
    setFileInfo("");
    setFileError("");
    if (addInputRef.current) addInputRef.current.value = "";
  };

  const handleNewFileChange = async (e) => {
    const picked = e.target.files?.[0];
    setNewFile(null);
    setNewPreview("");
    setFileError("");
    setFileInfo("");
    if (!picked) return;
    const { file: ready, info, error: prepError } = await prepareFile(picked);
    if (ready) {
      setNewFile(ready);
      setNewPreview(URL.createObjectURL(ready));
      setFileInfo(info);
    } else {
      setFileError(prepError);
      if (addInputRef.current) addInputRef.current.value = "";
    }
  };

  const handleAdd = async () => {
    if (!newFile) {
      setFileError("Please select an image.");
      return;
    }
    setAdding(true);
    setError("");
    try {
      const fileUrl = await uploadToS3(newFile);
      const res = await axiosInstance.post(`${API}/create`, {
        type: newFile.type,
        fileUrl,
        title: newTitle,
      });
      if (res.data.status === "success") {
        resetAddForm();
        showSuccess(res.data.message);
        await fetchBanners();
      } else {
        setError(res.data.message);
      }
    } catch (err) {
      handleApiError(err, "Unable to add banner");
    } finally {
      setAdding(false);
    }
  };

  const handleReplace = async (banner, e) => {
    const picked = e.target.files?.[0];
    e.target.value = "";
    if (!picked) return;
    const { file: ready, error: prepError } = await prepareFile(picked);
    if (!ready) {
      setError(prepError);
      return;
    }
    setBusyId(banner.id);
    try {
      const fileUrl = await uploadToS3(ready);
      const res = await axiosInstance.post(`${API}/update`, {
        bannerId: banner.id,
        title: titles[banner.id] ?? banner.title,
        type: ready.type,
        fileUrl,
      });
      if (res.data.status === "success") {
        setBanners((prev) => prev.map((b) => (b.id === banner.id ? res.data.data : b)));
        showSuccess("Banner image replaced.");
      } else {
        setError(res.data.message);
      }
    } catch (err) {
      handleApiError(err, "Unable to replace image");
    } finally {
      setBusyId(null);
    }
  };

  const handleSaveTitle = async (banner) => {
    setBusyId(banner.id);
    try {
      const res = await axiosInstance.post(`${API}/update`, {
        bannerId: banner.id,
        title: titles[banner.id] ?? "",
      });
      if (res.data.status === "success") {
        setBanners((prev) => prev.map((b) => (b.id === banner.id ? res.data.data : b)));
        showSuccess(res.data.message);
      } else {
        setError(res.data.message);
      }
    } catch (err) {
      handleApiError(err, "Unable to save title");
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleStatus = async (banner) => {
    const status = banner.status == 1 ? 0 : 1;
    setBusyId(banner.id);
    try {
      const res = await axiosInstance.post(`${API}/changeStatus`, { bannerId: banner.id, status });
      if (res.data.status === "success") {
        setBanners((prev) => prev.map((b) => (b.id === banner.id ? { ...b, status } : b)));
        showSuccess(res.data.message);
      } else {
        setError(res.data.message);
      }
    } catch (err) {
      handleApiError(err, "Unable to change status");
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (banner) => {
    if (!window.confirm("Delete this banner? This cannot be undone from the admin panel.")) return;
    setBusyId(banner.id);
    try {
      const res = await axiosInstance.post(`${API}/delete`, { bannerId: banner.id });
      if (res.data.status === "success") {
        setBanners((prev) => prev.filter((b) => b.id !== banner.id));
        showSuccess(res.data.message);
      } else {
        setError(res.data.message);
      }
    } catch (err) {
      handleApiError(err, "Unable to delete banner");
    } finally {
      setBusyId(null);
    }
  };

  const handleMove = async (index, direction) => {
    const target = index + direction;
    if (target < 0 || target >= banners.length) return;
    const previous = banners;
    const reordered = [...banners];
    [reordered[index], reordered[target]] = [reordered[target], reordered[index]];
    setBanners(reordered); // optimistic
    try {
      const res = await axiosInstance.post(`${API}/sort`, { ids: reordered.map((b) => b.id) });
      if (res.data.status !== "success") {
        setBanners(previous);
        setError(res.data.message);
      }
    } catch (err) {
      setBanners(previous);
      handleApiError(err, "Unable to save order");
    }
  };

  const activeCount = banners.filter((b) => b.status == 1).length;
  const limitReached = banners.length >= MAX_BANNERS;
  const busy = adding || preparing || busyId !== null;

  return (
    <>
      {error && <Alert variant="danger" onClose={() => setError("")} dismissible>⚠️ {error}</Alert>}
      {successMsg && <Alert variant="success">{successMsg}</Alert>}

      {/* Add banner */}
      <Card className="mb-3">
        <Card.Body>
          <div className="d-flex justify-content-between align-items-start mb-2">
            <h6 className="mb-0">Add Banner</h6>
            <small className="text-muted">
              {banners.length}/{MAX_BANNERS} banners · {activeCount} active
            </small>
          </div>
          <p className="text-muted mb-3">
            <small>
              Recommended size: 1920 × 1080 px (landscape). JPG, PNG, WEBP or GIF.
              Images over 5 MB are compressed automatically (max. {formatBytes(MAX_INPUT_BYTES)});
              GIFs must be 5 MB or less.
            </small>
          </p>

          <div className="row g-3 align-items-start">
            <div className="col-md-5">
              <Form.Group className="mb-2">
                <Form.Label className="fw-medium">
                  Image <span className="text-danger">*</span>
                </Form.Label>
                <Form.Control
                  ref={addInputRef}
                  type="file"
                  accept={ACCEPT}
                  onChange={handleNewFileChange}
                  disabled={busy || limitReached}
                />
                {preparing && (
                  <small className="text-muted d-block mt-1">
                    <Spinner size="sm" animation="border" /> Checking / compressing image…
                  </small>
                )}
                {fileError && <small className="text-danger d-block mt-1">⚠️ {fileError}</small>}
                {!fileError && fileInfo && newFile && <small className="text-success d-block mt-1">{fileInfo}</small>}
                {limitReached && (
                  <small className="text-danger d-block mt-1">
                    Maximum {MAX_BANNERS} banners reached. Delete one to add another.
                  </small>
                )}
              </Form.Group>
              <Form.Group>
                <Form.Label className="fw-medium">Title / Alt text</Form.Label>
                <Form.Control
                  type="text"
                  maxLength={155}
                  value={newTitle}
                  placeholder="Short description of the image (optional)"
                  onChange={(e) => setNewTitle(e.target.value)}
                  disabled={busy}
                />
              </Form.Group>
            </div>
            <div className="col-md-4 text-center">
              {newPreview && (
                <img src={newPreview} alt="preview" style={{ maxHeight: 140, maxWidth: "100%", borderRadius: 8 }} />
              )}
            </div>
            <div className="col-md-3 text-end align-self-end">
              <Button variant="primary" onClick={handleAdd} disabled={!newFile || busy || limitReached}>
                {adding ? "Uploading…" : "Add Banner"}
              </Button>
            </div>
          </div>
        </Card.Body>
      </Card>

      {/* Banner list */}
      <Card>
        <Card.Body>
          <h6 className="mb-1">Banners</h6>
          <p className="text-muted mb-3">
            <small>Shown on the website in this order. Only <b>Active</b> banners are displayed.</small>
          </p>

          {loading ? (
            <div className="text-center p-4">
              <Spinner animation="border" />
            </div>
          ) : banners.length === 0 ? (
            <div className="text-center text-muted p-4">No banners yet. Add one above.</div>
          ) : (
            <Table responsive className="align-middle mb-0">
              <thead>
                <tr>
                  <th style={{ width: 70 }}>Order</th>
                  <th style={{ width: 180 }}>Image</th>
                  <th>Title / Alt text</th>
                  <th style={{ width: 130 }}>Status</th>
                  <th style={{ width: 150 }} className="text-end">Action</th>
                </tr>
              </thead>
              <tbody>
                {banners.map((banner, index) => {
                  const rowBusy = busyId === banner.id;
                  const titleChanged = (titles[banner.id] ?? "") !== (banner.title || "");
                  return (
                    <tr key={banner.id} style={{ opacity: banner.status == 1 ? 1 : 0.6 }}>
                      <td>
                        <div className="d-flex flex-column align-items-center">
                          <Button
                            size="sm"
                            variant="link"
                            className="p-0"
                            title="Move up"
                            onClick={() => handleMove(index, -1)}
                            disabled={index === 0 || busy}
                          >
                            <BiUpArrowAlt size={20} />
                          </Button>
                          <span>{index + 1}</span>
                          <Button
                            size="sm"
                            variant="link"
                            className="p-0"
                            title="Move down"
                            onClick={() => handleMove(index, 1)}
                            disabled={index === banners.length - 1 || busy}
                          >
                            <BiDownArrowAlt size={20} />
                          </Button>
                        </div>
                      </td>
                      <td>
                        {banner.fileViewUrl ? (
                          <img
                            src={banner.fileViewUrl}
                            alt={banner.title || "banner"}
                            style={{ width: 160, height: 90, objectFit: "cover", borderRadius: 6 }}
                          />
                        ) : (
                          <span className="text-muted">No image</span>
                        )}
                      </td>
                      <td>
                        <div className="d-flex gap-2">
                          <Form.Control
                            size="sm"
                            type="text"
                            maxLength={155}
                            value={titles[banner.id] ?? ""}
                            placeholder="Optional"
                            onChange={(e) => setTitles((prev) => ({ ...prev, [banner.id]: e.target.value }))}
                            disabled={rowBusy}
                          />
                          {titleChanged && (
                            <Button size="sm" variant="outline-primary" title="Save title" onClick={() => handleSaveTitle(banner)} disabled={rowBusy}>
                              <BiSave />
                            </Button>
                          )}
                        </div>
                      </td>
                      <td>
                        <Form.Check
                          type="switch"
                          id={`banner-status-${banner.id}`}
                          checked={banner.status == 1}
                          onChange={() => handleToggleStatus(banner)}
                          disabled={rowBusy}
                          label={banner.status == 1 ? <Badge bg="success">Active</Badge> : <Badge bg="secondary">Inactive</Badge>}
                        />
                      </td>
                      <td className="text-end">
                        {rowBusy && <Spinner size="sm" animation="border" className="me-2" />}
                        <Form.Label
                          className={`btn btn-sm btn-outline-secondary mb-0 me-1 ${busy ? "disabled" : ""}`}
                          title="Replace image"
                        >
                          <BiImageAdd />
                          <input type="file" accept={ACCEPT} hidden onChange={(e) => handleReplace(banner, e)} disabled={busy} />
                        </Form.Label>
                        <Button size="sm" variant="outline-danger" title="Delete" onClick={() => handleDelete(banner)} disabled={busy}>
                          <BiTrash />
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </Table>
          )}
        </Card.Body>
      </Card>
    </>
  );
};

export default HomeBannerSection;
