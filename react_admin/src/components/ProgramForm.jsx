import React, { useEffect, useRef, useState } from "react";
import { Alert, Button, Card, Col, Form, Nav, Row } from "react-bootstrap";
import { useLocation, useNavigate, Link } from "react-router-dom";
import ReactQuill from "react-quill-new";
import "react-quill-new/dist/quill.snow.css";
import { encode as base64_encode } from "base-64";
import axiosInstance from "../helper/constants/axiosInstance";
import { isQuillEmpty } from "../helper/validation";
import { uploadImage } from "../helper/uploadImage";
import ImageUploadField from "./ImageUploadField";

const adminAlias = import.meta.env.VITE_API_ADMIN_ALIAS;

const MAX_NEEDS = 3;
const MAX_NEED_TITLE = 55; // size of the database column

// Each section is saved on its own, so long pages do not run into the login timeout.
const SECTIONS = [
  { key: "basic", title: "Program & Page Details" },
  { key: "needs", title: "Program Needs" },
  { key: "impact", title: "Impact Section" },
  { key: "join", title: "Join Section" },
];

const emptyForm = {
  programTypeId: "",
  orderNo: "",
  name: "",
  shortDesc: "",
  title: "",
  remarks: "",
  impactHeading: "",
  impactTitle: "",
  impactDescription: "",
  joinTitle: "",
  joinDescription: "",
};

// For each image: url = saved link, viewUrl = link to display it, file = new selection
const emptyImage = { url: "", viewUrl: "", file: null };
const emptyImages = { main: emptyImage, page: emptyImage, impact: emptyImage, join: emptyImage };

let needKey = 0;
const newNeed = (need = {}) => ({
  key: `need-${++needKey}`, // stable React key, also before the need has an id
  id: need.id || null,
  title: need.title || "",
  remarks: need.remarks || "",
  image: { url: need.fileUrl || "", viewUrl: need.fileViewUrl || "", file: null },
});

// The editor gives "<p><br></p>" when blank: save that as an empty value
const editorValue = (html) => (isQuillEmpty(html) && !/<(img|iframe|video)/i.test(html || "") ? "" : html);

const editProgramPath = (id) =>
  `${adminAlias}/editProgram/${base64_encode(`Hvg_myg8Bbg5vvdgvpp+${id}`)}`;

const errorMessage = (err) => {
  const status = err?.response?.status;
  if (status === 401 || status === 403) {
    return "Your session has expired, so this section was not saved. Please log in again. Sections saved earlier are safe.";
  }
  if (status === 413) {
    return "The text of this section is too large to save. Please remove images pasted inside the text editor and try again.";
  }
  if (status === 429) return "Too many requests. Please wait a few minutes and try again.";
  if (err?.response) {
    return err.response.data?.message || "Something went wrong. Please try again.";
  }
  if (err?.isUserMessage) return err.message;
  return "Unable to reach the server. Please check your internet connection and try again.";
};

// programId: null = Add Program, otherwise Edit Program
function ProgramForm({ programId = null }) {
  const navigate = useNavigate();
  const location = useLocation();

  const [section, setSection] = useState(location.state?.section || "basic");
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState(location.state?.message || "");
  const [loading, setLoading] = useState(false);
  const [loaded, setLoaded] = useState(!programId);
  const [saving, setSaving] = useState(false);
  const [preparing, setPreparing] = useState(0); // images being compressed
  const [unsaved, setUnsaved] = useState({}); // { [section key]: true }
  const [typeList, setTypeList] = useState([]);

  const [formData, setFormData] = useState(emptyForm);
  const [images, setImages] = useState(emptyImages);
  const [needs, setNeeds] = useState([]);

  const messageRef = useRef(null);
  const busy = saving || loading || preparing > 0;

  const focusMessage = () => {
    setTimeout(() => {
      messageRef.current?.focus();
      messageRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 100);
  };

  const showError = (message) => {
    setSuccessMsg("");
    setError(message);
    focusMessage();
  };

  const showSuccess = (message) => {
    setError("");
    setSuccessMsg(message);
    focusMessage();
  };

  // --------------------------------------------------
  // Load
  // --------------------------------------------------

  const fetchProgram = async () => {
    const response = await axiosInstance.get(`/program/getById/${programId}`);
    if (response.data.status !== "success") {
      throw Object.assign(new Error(response.data.message || "Unable to load Program."), { isUserMessage: true });
    }
    return response.data.data;
  };

  useEffect(() => {
    // The message passed on by Add Program must not come back on page refresh
    if (location.state) navigate(location.pathname, { replace: true, state: null });

    axiosInstance
      .get(`/program/typeList`)
      .then((response) => {
        if (response.data.status === "success") setTypeList(response.data.data || []);
      })
      .catch((err) => showError(errorMessage(err)));

    if (!programId) return;
    setLoading(true);
    fetchProgram()
      .then((program) => {
        setFormData(
          Object.fromEntries(Object.keys(emptyForm).map((name) => [name, program[name] ?? ""]))
        );
        const image = (url, viewUrl) => ({ url: url || "", viewUrl: viewUrl || "", file: null });
        setImages({
          main: image(program.fileUrl, program.fileViewUrl),
          page: image(program.pageFileUrl, program.pageFileViewUrl),
          impact: image(program.impactFileUrl, program.impactFileViewUrl),
          join: image(program.joinFileUrl, program.joinFileViewUrl),
        });
        setNeeds((program.ProgramNeeds || []).map(newNeed));
        setLoaded(true);
      })
      .catch((err) => {
        console.error("Get Program Error:", err);
        showError(
          [401, 403].includes(err?.response?.status)
            ? "Your session has expired. Please log in again."
            : errorMessage(err)
        );
      })
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // --------------------------------------------------
  // Changes
  // --------------------------------------------------

  const markUnsaved = (key) => setUnsaved((prev) => ({ ...prev, [key]: true }));

  const setField = (name, value) => setFormData((prev) => ({ ...prev, [name]: value }));

  const handleChange = (e) => {
    setField(e.target.name, e.target.value);
    markUnsaved(section);
  };

  const setImageFile = (name, key) => (file) => {
    setImages((prev) => ({ ...prev, [name]: { ...prev[name], file } }));
    if (file) markUnsaved(key);
  };

  const setNeed = (key, changes) =>
    setNeeds((prev) => prev.map((need) => (need.key === key ? { ...need, ...changes } : need)));

  const addNeed = () => {
    setNeeds((prev) => (prev.length < MAX_NEEDS ? [...prev, newNeed()] : prev));
    markUnsaved("needs");
  };

  const removeNeed = (key) => {
    setNeeds((prev) => prev.filter((need) => need.key !== key));
    markUnsaved("needs");
  };

  const handleBusyChange = (isBusy) => setPreparing((count) => count + (isBusy ? 1 : -1));

  // --------------------------------------------------
  // Validation: returns the error message, or ""
  // --------------------------------------------------

  const validate = () => {
    if (section === "basic") {
      if (!formData.programTypeId) return "Program Type is required.";
      if (!formData.name.trim()) return "Program name is required.";
      if (!/^\d*$/.test(String(formData.orderNo).trim())) {
        return "Order No. must be a whole number (0 or more).";
      }
      if (!formData.shortDesc.trim()) return "Short Description is required.";
      if (!images.main.file && !images.main.url) return "Program image is required.";
      if (!formData.title.trim()) return "Page title is required.";
    }
    if (section === "needs") {
      for (let i = 0; i < needs.length; i++) {
        if (!needs[i].image.file && !needs[i].image.url) return `Program Need ${i + 1}: Image is required.`;
        if (!editorValue(needs[i].remarks)) return `Program Need ${i + 1}: Remarks is required.`;
      }
    }
    return "";
  };

  // --------------------------------------------------
  // Save the open section
  // --------------------------------------------------

  // Uploads a newly selected image and returns its link, or the saved link
  const getImageUrl = async (image) => {
    if (!image.file) return image.url;
    try {
      return await uploadImage(image.file);
    } catch (err) {
      throw Object.assign(err, { isUserMessage: true });
    }
  };

  const buildBody = async () => {
    if (section === "basic") {
      return {
        programTypeId: formData.programTypeId,
        orderNo: String(formData.orderNo).trim(),
        name: formData.name.trim(),
        shortDesc: formData.shortDesc.trim(),
        fileUrl: await getImageUrl(images.main),
        title: formData.title.trim(),
        remarks: editorValue(formData.remarks),
        pageFileUrl: await getImageUrl(images.page),
      };
    }
    if (section === "needs") {
      const programNeeds = [];
      for (const need of needs) {
        programNeeds.push({
          id: need.id,
          title: need.title.trim(),
          remarks: need.remarks,
          fileUrl: await getImageUrl(need.image),
        });
      }
      return { programNeeds };
    }
    if (section === "impact") {
      return {
        impactHeading: formData.impactHeading.trim(),
        impactTitle: formData.impactTitle.trim(),
        impactFileUrl: await getImageUrl(images.impact),
        impactDescription: editorValue(formData.impactDescription),
      };
    }
    return {
      joinTitle: formData.joinTitle.trim(),
      joinFileUrl: await getImageUrl(images.join),
      joinDescription: editorValue(formData.joinDescription),
    };
  };

  // Puts the saved links in the form. Other sections may hold unsaved text: leave them alone.
  const refreshSaved = (body, program) => {
    const saved = (image, url, viewUrl) => ({ url, viewUrl: viewUrl || image.viewUrl, file: null });
    if (section === "needs") {
      setNeeds((program.ProgramNeeds || []).map(newNeed));
    } else if (section === "basic") {
      setImages((prev) => ({
        ...prev,
        main: saved(prev.main, body.fileUrl, program.fileViewUrl),
        page: saved(prev.page, body.pageFileUrl, program.pageFileViewUrl),
      }));
    } else if (section === "impact") {
      setImages((prev) => ({ ...prev, impact: saved(prev.impact, body.impactFileUrl, program.impactFileViewUrl) }));
    } else {
      setImages((prev) => ({ ...prev, join: saved(prev.join, body.joinFileUrl, program.joinFileViewUrl) }));
    }
  };

  const save = async (goNext) => {
    if (busy) return;
    setError("");
    setSuccessMsg("");

    const invalid = validate();
    if (invalid) {
      showError(invalid);
      return;
    }

    setSaving(true);
    try {
      const body = await buildBody();
      const response = programId
        ? await axiosInstance.post(`/program/updateSection`, { ...body, id: programId, section })
        : await axiosInstance.post(`/program/create`, body);

      if (response.data.status !== "success") {
        showError(response.data.message || "Unable to save. Please try again.");
        return;
      }

      if (!programId) {
        // Program now exists: continue with the other sections on its Edit page
        navigate(editProgramPath(response.data.data.id), {
          replace: true,
          state: {
            section: "needs",
            message: "Program created successfully. You can fill the remaining sections now or later.",
          },
        });
        return;
      }

      setUnsaved((prev) => ({ ...prev, [section]: false }));
      try {
        refreshSaved(body, await fetchProgram());
      } catch (err) {
        // Saved, but the form could not be refreshed: reload so it cannot save outdated data
        console.error("Refresh Program Error:", err);
        setLoaded(false);
        showError("Section saved, but the page could not be refreshed. Please reload the page before making more changes.");
        return;
      }
      showSuccess(response.data.message);
      if (goNext) {
        setSection(SECTIONS[SECTIONS.findIndex(({ key }) => key === section) + 1].key);
      }
    } catch (err) {
      console.error("Save Program Error:", err);
      showError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    save(false);
  };

  // --------------------------------------------------
  // Render
  // --------------------------------------------------

  const required = <span className="text-danger">*</span>;

  const textField = (name, label, { isRequired = false, ...props } = {}) => (
    <Form.Group className="mb-4" controlId={`program-${name}`}>
      <Form.Label className="fw-medium">
        {label}
        {isRequired && required}
      </Form.Label>
      <Form.Control
        type="text"
        name={name}
        value={formData[name]}
        placeholder={`Enter ${label}`}
        onChange={handleChange}
        maxLength={255}
        {...props}
      />
    </Form.Group>
  );

  const editorField = (name, label) => (
    <Form.Group className="mb-4">
      <Form.Label className="fw-medium">{label}</Form.Label>
      <ReactQuill
        theme="snow"
        value={formData[name]}
        onChange={(content, _delta, source) => {
          setField(name, content);
          if (source === "user") markUnsaved(section);
        }}
      />
    </Form.Group>
  );

  const imageField = (name, label, props = {}) => (
    <ImageUploadField
      key={name}
      label={label}
      file={images[name].file}
      viewUrl={images[name].viewUrl}
      onFileChange={setImageFile(name, section)}
      onBusyChange={handleBusyChange}
      disabled={saving}
      {...props}
    />
  );

  const isLast = section === SECTIONS[SECTIONS.length - 1].key;

  return (
    <>
      {(loading || saving) && (
        <div className="loader">
          <div className="loader-spinner"></div>
        </div>
      )}

      <div className="mb-3 d-flex justify-content-between align-items-center">
        <h1 className="h4 mb-0 font-secondary fw-medium">
          {programId ? "Edit Program" : "Add Program"}
        </h1>
        <Link to={`${adminAlias}/programs`} className="btn btn-primary btn-sm">
          Back
        </Link>
      </div>

      <div className="table-view bg-white rounded-4 p-4">
        <div ref={messageRef} tabIndex="-1" style={{ scrollMarginTop: "20px", outline: "none" }}>
          {error && (
            <Alert variant="danger" dismissible onClose={() => setError("")}>
              ⚠️ {error}
            </Alert>
          )}
          {successMsg && (
            <Alert variant="success" dismissible onClose={() => setSuccessMsg("")}>
              {successMsg}
            </Alert>
          )}
        </div>

        <Nav variant="tabs" activeKey={section} onSelect={setSection} className="mb-4">
          {SECTIONS.map(({ key, title }, index) => (
            <Nav.Item key={key}>
              <Nav.Link eventKey={key} disabled={busy || (!programId && key !== "basic")}>
                {index + 1}. {title}
                {unsaved[key] && (
                  <span className="text-danger ms-1" title="Changes not saved">
                    ●
                  </span>
                )}
              </Nav.Link>
            </Nav.Item>
          ))}
        </Nav>

        {!programId && (
          <p className="text-muted">
            <small>Save this section first. The other sections open after that and can be filled any time later.</small>
          </p>
        )}

        {loaded && (
          <Form onSubmit={handleSubmit} noValidate>
            {section === "basic" && (
              <>
                <h5 className="mb-4">Program Details</h5>
                <Row>
                  <Col md={6}>
                    <Form.Group className="mb-4" controlId="program-programTypeId">
                      <Form.Label className="fw-medium">Type{required}</Form.Label>
                      <Form.Select name="programTypeId" value={formData.programTypeId} onChange={handleChange}>
                        <option value="">Select Type</option>
                        {typeList.map((type) => (
                          <option value={type.id} key={type.id}>
                            {type.name}
                          </option>
                        ))}
                      </Form.Select>
                    </Form.Group>
                  </Col>
                  <Col md={6}>
                    {textField("orderNo", "Order No.", {
                      type: "number",
                      min: 0,
                      step: 1,
                      placeholder: "Position inside its type, e.g. 1 (optional)",
                    })}
                  </Col>
                  <Col md={12}>{textField("name", "Name", { isRequired: true })}</Col>
                  <Col md={12}>
                    {textField("shortDesc", "Short Description", {
                      isRequired: true,
                      as: "textarea",
                      rows: 3,
                      type: undefined,
                      maxLength: 500,
                    })}
                  </Col>
                  <Col md={6}>{imageField("main", "Program Image", { required: true })}</Col>
                </Row>

                <hr className="my-4" />
                <h5 className="mb-4">Page Details</h5>
                <Row>
                  <Col md={12}>{textField("title", "Page Title", { isRequired: true })}</Col>
                  <Col md={12}>{editorField("remarks", "Remarks")}</Col>
                  <Col md={6}>
                    {imageField("page", "Page Image", {
                      hint: "Shown on the program's own page. If empty, the Program Image is shown there.",
                    })}
                  </Col>
                </Row>
              </>
            )}

            {section === "needs" && (
              <>
                <div className="d-flex justify-content-between align-items-center mb-4">
                  <div>
                    <h5 className="mb-1">Program Needs</h5>
                    <small className="text-muted">You can add maximum {MAX_NEEDS} Program Needs.</small>
                  </div>
                  <Button
                    type="button"
                    variant="outline-primary"
                    size="sm"
                    disabled={busy || needs.length >= MAX_NEEDS}
                    onClick={addNeed}
                  >
                    + Add
                  </Button>
                </div>

                {needs.length === 0 && (
                  <Alert variant="light">
                    No Program Need added. Click <strong>+ Add</strong> to add one.
                  </Alert>
                )}

                {needs.map((need, index) => (
                  <Card key={need.key} className="mb-4 border">
                    <Card.Header className="d-flex justify-content-between align-items-center">
                      <strong>Program Need {index + 1}</strong>
                      <Button
                        type="button"
                        variant="outline-danger"
                        size="sm"
                        disabled={busy}
                        onClick={() => removeNeed(need.key)}
                      >
                        Remove
                      </Button>
                    </Card.Header>
                    <Card.Body>
                      <Row>
                        <Col md={6}>
                          <Form.Group className="mb-3" controlId={`${need.key}-title`}>
                            <Form.Label className="fw-medium">Title</Form.Label>
                            <Form.Control
                              type="text"
                              value={need.title}
                              placeholder="Enter Need Title"
                              maxLength={MAX_NEED_TITLE}
                              onChange={(e) => {
                                setNeed(need.key, { title: e.target.value });
                                markUnsaved("needs");
                              }}
                            />
                          </Form.Group>
                        </Col>
                        <Col md={6}>
                          <ImageUploadField
                            label="Image"
                            required
                            file={need.image.file}
                            viewUrl={need.image.viewUrl}
                            onFileChange={(file) => {
                              setNeed(need.key, { image: { ...need.image, file } });
                              if (file) markUnsaved("needs");
                            }}
                            onBusyChange={handleBusyChange}
                            disabled={saving}
                          />
                        </Col>
                        <Col md={12}>
                          <Form.Group>
                            <Form.Label className="fw-medium">Remarks{required}</Form.Label>
                            <ReactQuill
                              theme="snow"
                              value={need.remarks}
                              onChange={(content, _delta, source) => {
                                setNeed(need.key, { remarks: content });
                                if (source === "user") markUnsaved("needs");
                              }}
                            />
                          </Form.Group>
                        </Col>
                      </Row>
                    </Card.Body>
                  </Card>
                ))}
              </>
            )}

            {section === "impact" && (
              <>
                <h5 className="mb-4">Impact Section</h5>
                <Row>
                  <Col md={6}>{textField("impactHeading", "Impact Heading")}</Col>
                  <Col md={6}>{textField("impactTitle", "Impact Title")}</Col>
                  <Col md={6}>{imageField("impact", "Impact Image")}</Col>
                  <Col md={12}>{editorField("impactDescription", "Impact Description")}</Col>
                </Row>
              </>
            )}

            {section === "join" && (
              <>
                <h5 className="mb-4">Join Section</h5>
                <Row>
                  <Col md={6}>{textField("joinTitle", "Join Title")}</Col>
                  <Col md={6}>{imageField("join", "Join Image")}</Col>
                  <Col md={12}>{editorField("joinDescription", "Join Description")}</Col>
                </Row>
              </>
            )}

            <hr className="my-4" />
            <div className="d-flex justify-content-end gap-2">
              <Button type="submit" variant={programId && !isLast ? "outline-primary" : "primary"} disabled={busy}>
                {saving ? "Saving..." : programId ? "Save" : "Save & Continue"}
              </Button>
              {programId && !isLast && (
                <Button type="button" variant="primary" disabled={busy} onClick={() => save(true)}>
                  Save &amp; Next
                </Button>
              )}
            </div>
          </Form>
        )}
      </div>
    </>
  );
}

export default ProgramForm;
