"use client";

import React, { useState, useEffect, useRef, useSyncExternalStore } from "react";
import axios from "axios";
import PageHeader from "../Components/PageHeader";
import "../Styles/SubmitBlog.css";

const subscribeNoop = () => () => {};

// keep in sync with backend validation (backend/src/validation/blog.validate.js)
const NAME_MAX_LENGTH = 100;
const EMAIL_MAX_LENGTH = 150;
const TITLE_MIN_LENGTH = 5;
const TITLE_MAX_LENGTH = 150;
const CONTENT_MIN_LENGTH = 100;
const CONTENT_MAX_LENGTH = 10000;

const SUCCESS_MESSAGE_TIMEOUT = 60 * 1000; // success message auto-clears after 1 minute
const GENERIC_ERROR = "Error submitting your blog. Please try again.";

const EMPTY_FORM = {
  full_name: "",
  email: "",
  blog_title: "",
  blog_content: "",
  website: "", // hidden honeypot: real visitors never see or fill it
};

const SubmitBlog = () => {
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [responseMessage, setResponseMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  // blocks a second submit at once, even before React re-renders the disabled button
  const submittingRef = useRef(false);
  // Submit stays disabled until the page is hydrated, so the browser can never
  // fall back to a native form submit (which reloads the page and puts the data in the URL).
  const isReady = useSyncExternalStore(subscribeNoop, () => true, () => false);
  const successTimerRef = useRef(null);

  useEffect(() => {
    return () => clearTimeout(successTimerRef.current);
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const validateForm = () => {
    // letters with single spaces between words, e.g. "Mary Ann"
    const nameRegex = /^[A-Za-z]+(?: [A-Za-z]+)*$/;
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    const fullName = formData.full_name.trim();
    const email = formData.email.trim();
    const title = formData.blog_title.trim();
    const content = formData.blog_content.trim();

    if (!fullName) return "Full name is required.";
    if (!nameRegex.test(fullName)) return "Full name can contain letters and spaces only.";
    if (!email) return "Email is required.";
    if (!emailRegex.test(email) || email.length > EMAIL_MAX_LENGTH) return "Please enter a valid email address.";
    if (!title) return "Blog title is required.";
    if (title.length < TITLE_MIN_LENGTH) return `Blog title must be at least ${TITLE_MIN_LENGTH} characters.`;
    if (title.length > TITLE_MAX_LENGTH) return `Blog title must not exceed ${TITLE_MAX_LENGTH} characters.`;
    if (/[<>]/.test(title)) return "Blog title contains characters that are not allowed.";
    if (!content) return "Blog content is required.";
    if (content.length < CONTENT_MIN_LENGTH) return `Blog content must be at least ${CONTENT_MIN_LENGTH} characters.`;
    if (content.length > CONTENT_MAX_LENGTH) return `Blog content must not exceed ${CONTENT_MAX_LENGTH} characters.`;
    return "";
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (submittingRef.current) return;

    // a new attempt replaces any previous message
    clearTimeout(successTimerRef.current);
    setResponseMessage("");

    const validationError = validateForm();
    if (validationError) {
      setErrorMessage(validationError);
      return;
    }
    setErrorMessage("");

    submittingRef.current = true;
    setIsSubmitting(true);
    try {
      const response = await axios.post(
        "/backend-api/blogSubmission/create", // same-origin; see src/app/backend-api/[resource]/create/route.js
        {
          full_name: formData.full_name.trim(),
          email: formData.email.trim(),
          blog_title: formData.blog_title.trim(),
          blog_content: formData.blog_content.trim(),
          website: formData.website,
        },
      );
      if (response?.data?.status !== "success") {
        setErrorMessage(response?.data?.message || GENERIC_ERROR);
        return;
      }
      setResponseMessage(response.data.message);
      setFormData(EMPTY_FORM);

      successTimerRef.current = setTimeout(() => {
        setResponseMessage("");
      }, SUCCESS_MESSAGE_TIMEOUT);
    } catch (error) {
      // Show the server's validation / duplicate / rate-limit message when available
      setErrorMessage(error?.response?.data?.message || GENERIC_ERROR);
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  return (
    <div>
      <PageHeader pageName="Submit Your Blog" breadcrumb="Home/Submit Blog" />

      <div className="submit-blog-container">
        <h2>Share Your Story</h2>
        <p>Write and submit your blog. Our team reviews every blog before it is published on the website.</p>

        {errorMessage && (
          <p className="submit-blog-alert submit-blog-alert--error" role="alert">
            {errorMessage}
          </p>
        )}
        {responseMessage && (
          <p className="submit-blog-alert submit-blog-alert--success" role="status">
            {responseMessage}
          </p>
        )}

        <form onSubmit={handleSubmit} method="post" className="submit-blog-form" noValidate>
          <label htmlFor="full_name">Full Name <span className="required-mark">*</span></label>
          <input
            id="full_name"
            type="text"
            name="full_name"
            autoComplete="name"
            maxLength={NAME_MAX_LENGTH}
            placeholder="Your full name"
            value={formData.full_name}
            onChange={handleChange}
            required
          />

          <label htmlFor="email">Email <span className="required-mark">*</span></label>
          <input
            id="email"
            type="email"
            name="email"
            autoComplete="email"
            maxLength={EMAIL_MAX_LENGTH}
            placeholder="Your email"
            value={formData.email}
            onChange={handleChange}
            required
          />

          <label htmlFor="blog_title">Blog Title <span className="required-mark">*</span></label>
          <input
            id="blog_title"
            type="text"
            name="blog_title"
            maxLength={TITLE_MAX_LENGTH}
            placeholder="Title of your blog"
            value={formData.blog_title}
            onChange={handleChange}
            required
          />

          <label htmlFor="blog_content">Blog Content <span className="required-mark">*</span></label>
          <textarea
            id="blog_content"
            name="blog_content"
            rows="10"
            maxLength={CONTENT_MAX_LENGTH}
            placeholder={`Write your blog here (at least ${CONTENT_MIN_LENGTH} characters). Leave an empty line between paragraphs.`}
            value={formData.blog_content}
            onChange={handleChange}
            required
          ></textarea>
          <small className="submit-blog-char-count">
            {formData.blog_content.length}/{CONTENT_MAX_LENGTH}
          </small>

          {/* Honeypot: hidden from people and screen readers; bots that fill it are ignored */}
          <div className="submit-blog-hp" aria-hidden="true">
            <label htmlFor="website">Website</label>
            <input
              id="website"
              type="text"
              name="website"
              tabIndex={-1}
              autoComplete="off"
              value={formData.website}
              onChange={handleChange}
            />
          </div>

          <button type="submit" className="submit-button" disabled={!isReady || isSubmitting}>
            {isSubmitting ? "Submitting..." : "Submit Blog"}
          </button>
        </form>
      </div>
    </div>
  );
};

export default SubmitBlog;
