import React, { useEffect, useRef, useState } from "react";
import { Alert, Form, Spinner } from "react-bootstrap";
import { prepareImage, formatBytes, IMAGE_RULES, IMAGE_TYPES } from "../helper/imageCompress";

const MB = 1024 * 1024;

/**
 * Image input with validation, compression and preview.
 *
 *  file          newly selected file, ready to upload (kept by the parent)
 *  viewUrl       image already saved, shown until a new one is selected
 *  onFileChange  (file | null) => void
 *  onBusyChange  (true | false) => void, while the image is being compressed
 *  rules         size limits, see IMAGE_RULES
 */
const ImageUploadField = ({
  label,
  required = false,
  hint = "",
  file,
  viewUrl = "",
  onFileChange,
  onBusyChange,
  disabled = false,
  rules = IMAGE_RULES,
}) => {
  const [preview, setPreview] = useState("");
  const [preparing, setPreparing] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");

  useEffect(() => {
    if (!file) {
      setPreview("");
      return undefined;
    }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  // Set to false when the form is closed, so a late result is not given to the next form
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const handleChange = async (e) => {
    const input = e.target;
    const picked = input.files?.[0];
    if (!picked) return; // file dialog cancelled: keep the current image

    setError("");
    setInfo("");
    setPreparing(true);
    onBusyChange?.(true);
    try {
      const { file: ready, compressed, originalSize } = await prepareImage(picked, rules);
      if (!mounted.current) return;
      onFileChange(ready);
      setInfo(
        compressed
          ? `Compressed from ${formatBytes(originalSize)} to ${formatBytes(ready.size)}.`
          : `Size: ${formatBytes(ready.size)}`
      );
    } catch (err) {
      if (!mounted.current) return;
      onFileChange(null);
      input.value = "";
      setError(err.message);
    } finally {
      setPreparing(false);
      onBusyChange?.(false);
    }
  };

  const shown = preview || viewUrl;

  return (
    <Form.Group className="mb-4">
      <Form.Label className="fw-medium">
        {label}
        <small className="ms-1">(Max. {rules.maxInputBytes / MB} MB)</small>
        {required && <span className="text-danger">*</span>}
      </Form.Label>

      <Form.Control
        type="file"
        accept={IMAGE_TYPES.join(",")}
        aria-label={label}
        onChange={handleChange}
        disabled={disabled || preparing}
      />
      {hint && <small className="text-muted d-block mt-1">{hint}</small>}

      {preparing && (
        <small className="text-muted d-block mt-2">
          <Spinner size="sm" animation="border" /> Checking / compressing image…
        </small>
      )}
      {error && (
        <Alert variant="danger" className="mt-2 mb-0 py-2">
          ⚠️ {error}
        </Alert>
      )}
      {file && info && <small className="text-success d-block mt-2">{info}</small>}

      {shown && (
        <div className="mt-2">
          <img
            src={shown}
            alt={`${label} preview`}
            style={{ maxWidth: "220px", maxHeight: "140px", objectFit: "contain" }}
          />
          <small className="text-muted d-block">
            {file ? "New image (not saved yet)" : "Current image"}
          </small>
        </div>
      )}
    </Form.Group>
  );
};

export default ImageUploadField;
