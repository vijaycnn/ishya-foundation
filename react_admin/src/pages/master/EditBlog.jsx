import {
  Container,
  Alert,
  Form,
  Badge,
  Row,
  Col,
  Button,
} from "react-bootstrap";
import { useNavigate, useParams, Link } from "react-router-dom";
import React, { useState, useEffect } from "react";
import ReactQuill from "react-quill-new";
import "react-quill-new/dist/quill.snow.css";
import axiosInstance from "../../helper/constants/axiosInstance";
import { decode as base64_decode, encode as base64_encode } from "base-64";
const adminAlias = import.meta.env.VITE_API_ADMIN_ALIAS;
const baseURL = import.meta.env.VITE_API_BASE_URL_BACKEND + "/api";

// keep in sync with backend/src/validation/blog.validate.js
const BLOG_STATUS = { INACTIVE: 0, ACTIVE: 1, UNDER_REVIEW: 2 };

function EditBlog() {
  const params = useParams();
  const decode = base64_decode(params.id);
  let id = decode.split("+")[1];
  id = parseInt(id);

  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [loading, setLoading] = useState(false);
  const [isSubmit, setIsSubmit] = useState(false);
  const navigate = useNavigate();
  const [previousData, setPreviousData] = useState(null);

  const getBlog = async () => {
    setLoading(true);
    setPreviousData(null);
    await axiosInstance
      .get(`/blog/getById/${id}`)
      .then((response) => {
        // console.log(">>> ", response.data);
        setLoading(false);
        if (response.data.status === "success") {
          setPreviousData(response?.data?.data);
        }
      })
      .catch((error) => {
        // console.log('>>> ', error.status, error);
        if (error.status === 403) {
          handleLogout();
        }
        setLoading(false);
      });
  };
  useEffect(() => {
    getBlog();
  }, []);

  const [data, setData] = useState({
    title: "",
    slug: "",
    fileUrl: "",
    remarks: "",
    publishAt: "",
    publishBy: "",
    status: "",
  });
  // blog sent from the website "Submit Blog" form
  const isUserBlog = previousData?.categoryType === "user";
  useEffect(() => {
    if (previousData) {
      setData({
        title: previousData.title,
        slug: previousData.slug,
        fileUrl: previousData.fileUrl || "",
        remarks: previousData.remarks || "",
        publishAt : formatDateTimeLocal(previousData.publishAt),
        publishBy: previousData.publishBy || "",
        status: previousData.status ?? BLOG_STATUS.ACTIVE,
      });
    }
  }, [previousData]);

  const [fileError, setFileError] = useState("");
  const [uploadMediaFile, setUploadMediaFile] = useState(null);

  // Allowed file types
  const allowedTypes = [
    "image/svg+xml",
    "image/jpeg",
    "image/png",
    "image/jpg",
    "image/bmp",
    "image/tiff",
    "image/gif",
    "image/webp",
  ];
  const MAX_SIZE = 10 * 1024 * 1024;
  const MAX_SIZE_LBL = "10 MB";
  const fileUploadEvent = (file) => {
    const selected = file; //e.target.files[0];
    setFileError(""); // reset
    if (!selected) return;
    console.log("fileType", selected.type);
    if (!allowedTypes.includes(selected.type)) {
      setFileError(
        "Only JPEG, PNG, JPG, TIFF, GIF, WEBP, SVG, BMP files are allowed."
      );
      setUploadMediaFile(null);
      return;
    }

    if (selected.size > MAX_SIZE) {
      setFileError(`File size must be less than ${MAX_SIZE_LBL}.`);
      setUploadMediaFile(null);
      return;
    }
    setUploadMediaFile(selected);
  };
  const handleFileChange = (e) => {
    // console.log("handleFileChange >>");
    fileUploadEvent(e.target.files[0]);
  };

  const formatDateTimeLocal = (date) => {
    if (!date) return "";

    const d = new Date(date);

    const pad = (num) => String(num).padStart(2, "0");

    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(
        d.getDate()
    )}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
    };
  const generateSlug = (value) => {
    return value
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9\s-]/g, "") // Remove special characters
        .replace(/\s+/g, "-")          // Spaces → -
        .replace(/-+/g, "-");          // Multiple - → single -
    };
  const handleChange = (e) => {
    const { name, value } = e.target;
    setData((prev) => ({
      ...prev,
      [name]: value,
      // a visitor blog keeps its slug (it already has a unique suffix)
      ...(name === "title" && !isUserBlog && generateSlug(value) && {
        slug: generateSlug(value),
        }),
    }));
  };

  const validation = (values) => {
    setError("");
    let hasError = false;

    // visitor blogs: image is optional; publish date is needed once the blog is made Active
    const imageRequired = !isUserBlog;
    const publishDateRequired = !isUserBlog || Number(values.status) === BLOG_STATUS.ACTIVE;

    if (!values.slug || values.slug == "" || !values.title || values.title == "" || !values.remarks || values?.remarks.trim() == "" || values.publishBy == "" || !values.publishBy
      || (publishDateRequired && (!values.publishAt || values.publishAt?.trim() == ""))
      || (imageRequired && uploadMediaFile == null && !previousData.fileUrl)) {
      setError("Mandatory fields are missing");
      hasError = true;
    }
    return hasError;
  };
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccessMsg("");
    setIsSubmit(true);
    // console.log("formData >>", formData);
    try {
      let hasError = validation(data);
      if (!hasError && previousData.id > 0) {
        setLoading(true);
        let validateBody = {
          blogId: previousData.id,
          slug: data?.slug || "",
          title: data.title ? data.title : "",
        };
        await axiosInstance
          .post(`/blog/valid`, validateBody)
          .then(async (response) => {
            console.log("validate response >>> ", response.data);
            if (response.data.status === "success") {
              //Now, process with data
              setLoading(true);
              let fileUrl = previousData.filePath;
              if (uploadMediaFile != null) {
                let uploadRes = await uploadFileOnS3();
                if (uploadRes) {
                  fileUrl = uploadRes;
                }
              }
              await formProcess(fileUrl);
              setLoading(false);
            } else if (response.data.status === "error") {
              setError(response.data.message);
            }
          })
          .catch((error) => {
            console.log(">>> ", error.status, error);
            if (error.status === 403) {
              handleLogout();
            }
            setError("Something went wrong, please try again");
            setLoading(false);
            setIsSubmit(false);
          });
        setLoading(false);
      }
      setIsSubmit(false);
    } catch (error) {
      // console.log("Catch Err >>", error);
      setError(error.message);
      alert(error.message);
      setLoading(false);
      setIsSubmit(false);
    }
  };

  const getUploadUrl = async (file) => {
    const response = await fetch(`${baseURL}/enquiry/generateUrl`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        fileName: file.name,
        fileType: file.type,
        folderPath: 'Blog',
      }),
    });
    return response.json();
  };

  const uploadFileOnS3 = async () => {
    setLoading(true);
    const { uploadUrl, fileUrl } = await getUploadUrl(uploadMediaFile);

    const uploadRes = await fetch(uploadUrl, {
      method: "PUT",
      headers: { "Content-Type": uploadMediaFile.type },
      body: uploadMediaFile,
    });
    // console.log("uploadRes", uploadRes);
    if (uploadRes.status == 200) {
      setLoading(false);
      return fileUrl;
    } else {
      setError("File upload failed");
      setLoading(false);
      return false;
    }
  };

  const formProcess = async (fileUrl) => {
    let body = {
      blogId: previousData.id,
      title: data.title,
      slug: data.slug,
      remarks: data.remarks,
      fileUrl: fileUrl,
      publishAt: data.publishAt,
      publishBy: data.publishBy,
      status: data.status,
    };
    // console.log("data >>", data);
    await axiosInstance
      .post(`/blog/update`, body)
      .then((response) => {
        // console.log('response >>> ', response.data);
        if (response.data.status === "success") {
          setData({
            title: "",  
            slug: "",
            fileUrl: "",
            remarks: "",
            publishAt: "",
            publishBy: "",
            status: "",
          });
          setSuccessMsg(response?.data?.message);
          setLoading(false);
          setTimeout(() => {
            navigate(`${adminAlias}/blogs`);
          }, 2000);
        } else if (response.data.status === "error") {
          setError(response.data.message);
        }
      })
      .catch((error) => {
        console.log(">>> ", error.status, error);
        if (error.status === 403) {
          handleLogout();
        }
        setLoading(false);
        setIsSubmit(false);
      });
    setLoading(false);
  };

  const handleLogout = () => {
    sessionStorage.removeItem("isAuthenticated");
    localStorage.clear("auth-token");
    localStorage.clear();
    navigate(adminAlias);
  };
  const avoidAlphabets = (event) => {
    var k = event ? event.which : window.event.keyCode;
    if (k >= 48 && k <= 57) {
      return true;
    } else {
      event.preventDefault();
    }
  };
  
  return (
    <>
      {loading == true ? (
        <>
          <div className="loader">
            <div className="loader-spinner"></div>
          </div>
        </>
      ) : (
        ""
      )}
      <div className="mb-3 d-flex justify-content-between align-items-center">
        <h1 className="h4 mb-0 font-secondary fw-medium">Edit Blog</h1>
        <div>
          <Link to={`${adminAlias}/blogs`} className="btn btn-primary btn-sm">
            <span className="nav-link-text">Back</span>
          </Link>
        </div>
      </div>
      <div className="table-view bg-white rounded-4 p-4">
        {error && <Alert variant="danger">⚠️{error}</Alert>}
        {successMsg && <Alert variant="success">{successMsg}</Alert>}
        {isUserBlog && (
          <Alert variant="info">
            <Badge bg="info" text="dark" className="me-2">User blog</Badge>
            Sent from the website by <strong>{previousData.publishBy}</strong>
            {previousData.authorEmail && <> ({previousData.authorEmail})</>}.
            {" "}Set the Status to <strong>Active</strong> to publish it on the website.
            Image is optional: without one, the website shows a coloured placeholder.
          </Alert>
        )}

        <Form
          onSubmit={handleSubmit}
          className="login-form p-xl-0 p-md-5 p-4 col-xl-12 m-auto"
        >
          {/* <Alert alert={alert} /> */}

          <Row>
            <Col md={2} className="text-center">
              {/* image preview */}
              {data.fileUrl ? (
                <>
                  <img src={data.fileUrl} alt="" />
                </>
              ) : (
                ""
              )}
            </Col>
            <Col md={10} className="ps-md-5">
              <Row>
                <Col md={6}>
                  <Form.Group className="mb-4">
                    <Form.Label className="fw-medium">
                      Title<span className="text-danger">*</span>
                    </Form.Label>
                    <Form.Control
                      type="text"
                      name="title"
                      value={data.title}
                      placeholder="Enter Title"
                      onChange={handleChange}
                    />
                  </Form.Group>
                </Col>
                <Col md={6}>
                  <Form.Group className="mb-4">
                    <Form.Label className="fw-medium">
                      slug<span className="text-danger">*</span>
                    </Form.Label>
                    <Form.Control
                      type="text"
                      name="slug"
                      value={data.slug}
                      placeholder="Enter Here" disabled
                      onChange={handleChange}
                    />
                  </Form.Group>
                </Col>
                <Col md={6}>
                  <Form.Group className="mb-4">
                    <Form.Label className="fw-medium">
                      Image <small>(Max. FileSize 100 mb)</small>
                      {!isUserBlog && <span className="text-danger">*</span>}
                    </Form.Label>
                    {fileError && (
                      <p className="mt-2 text-sm text-red-600">
                        ⚠️ {fileError}
                      </p>
                    )}
                    <Form.Control type="file" onChange={handleFileChange} />
                  </Form.Group>
                </Col>
                <Col md={6}>
                    <Form.Group className="mb-4">
                    <Form.Label className="fw-medium">
                        Publish Date & Time
                        {(!isUserBlog || Number(data.status) === BLOG_STATUS.ACTIVE) && <span className="text-danger">*</span>}
                    </Form.Label>
                    <Form.Control
                        type="datetime-local"
                        name="publishAt"
                        value={data.publishAt} min="2025-01-01T00:00"
                      max="2027-12-31T23:59"
                        placeholder="Enter here"
                        onChange={handleChange}
                    />
                    </Form.Group>
                </Col>    
                <Col md={6}>
                    <Form.Group className="mb-4">
                    <Form.Label className="fw-medium">
                        Publish By<span className="text-danger">*</span>
                    </Form.Label>
                    <Form.Control
                        type="text"
                        name="publishBy"
                        value={data.publishBy}
                        placeholder="Enter Here"
                        onChange={handleChange}
                        maxLength={155}
                    />
                    </Form.Group>
                </Col>
                <Col md={6}>
                    <Form.Group className="mb-4">
                    <Form.Label className="fw-medium">
                        Status<span className="text-danger">*</span>
                    </Form.Label>
                    <Form.Select name="status" value={data.status} onChange={handleChange}>
                        {(isUserBlog || Number(data.status) === BLOG_STATUS.UNDER_REVIEW) && (
                          <option value={BLOG_STATUS.UNDER_REVIEW}>Under Review</option>
                        )}
                        <option value={BLOG_STATUS.ACTIVE}>Active (shown on website)</option>
                        <option value={BLOG_STATUS.INACTIVE}>In-active</option>
                    </Form.Select>
                    </Form.Group>
                </Col>
                <Col md={12}>
                  <Form.Group className="mb-4">
                    <Form.Label className="fw-medium">Description<span className="text-danger">*</span></Form.Label>
                    <ReactQuill
                      theme="snow"
                      name="remark1"
                      value={data.remarks}
                      onChange={(content) =>
                        setData((prev) => ({ ...prev, remarks: content }))
                      }
                    />
                  </Form.Group>
                </Col>
                <Col md={12}>
                  <Form.Group className="text-end">
                    <Button
                      type="submit"
                      variant="primary"
                      disabled={isSubmit}
                      className="pill"
                      size="lg"
                    >
                      <span>Submit</span>
                    </Button>
                  </Form.Group>
                </Col>
              </Row>
            </Col>
          </Row>
        </Form>
      </div>
    </>
  );
}

export default EditBlog;
