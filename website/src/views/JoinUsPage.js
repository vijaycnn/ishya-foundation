"use client";

import React, { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { isFramed } from "@/lib/subscribe";
import {
  USER_TYPES,
  FORM_FIELDS,
  JOIN_US_MESSAGES,
  SUCCESS_MESSAGE_TIMEOUT,
  emptyForm,
  validateJoinUsForm,
  submitJoinUs,
} from "@/lib/joinUs";
import { getDonationUrl } from "@/constants/donationCategories";
import "../Styles/JoinUsPage.css";

const subscribeNoop = () => () => {};

const JoinUsPage = () => {
  const [userType, setUserType] = useState(USER_TYPES[0].key);
  const [formData, setFormData] = useState(() => emptyForm(USER_TYPES[0].key));
  const [honeypot, setHoneypot] = useState("");

  // Error stays until the page is refreshed / left, the user type is switched, or the next submit replaces it.
  // Success clears itself after SUCCESS_MESSAGE_TIMEOUT.
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isRedirecting, setIsRedirecting] = useState(false);
  // instant lock: state updates only apply after re-render, so rapid clicks could slip through
  const submitLockRef = useRef(false);
  const successTimerRef = useRef(null);

  // Submit stays disabled until hydrated, so the browser can never fall back to a
  // native form submit (page reload with the data in the URL).
  const isReady = useSyncExternalStore(subscribeNoop, () => true, () => false);

  useEffect(() => {
    // Back button from the payment page can restore this page from the browser cache
    // with the form still locked in "Redirecting..." state: unlock it.
    const onPageShow = (event) => {
      if (event.persisted) {
        submitLockRef.current = false;
        setIsSubmitting(false);
        setIsRedirecting(false);
      }
    };
    window.addEventListener("pageshow", onPageShow);
    return () => {
      window.removeEventListener("pageshow", onPageShow);
      clearTimeout(successTimerRef.current);
    };
  }, []);

  const typeLabel = USER_TYPES.find((type) => type.key === userType)?.label;
  const busy = isSubmitting || isRedirecting;

  // switching type starts fresh: empty form, no message from the previous type
  const handleTypeChange = (key) => {
    if (busy || key === userType) return;
    clearTimeout(successTimerRef.current);
    setSuccessMessage("");
    setErrorMessage("");
    setUserType(key);
    setFormData(emptyForm(key));
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    const field = FORM_FIELDS[userType].fields.find((item) => item.name === name);
    if (!field) return;
    // block digits in names and anything but digits in phone, as the user types
    if (field.kind === "name" && /\d/.test(value)) return;
    if (field.kind === "phone" && /\D/.test(value)) return;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const showSuccess = (message) => {
    clearTimeout(successTimerRef.current);
    setSuccessMessage(message);
    successTimerRef.current = setTimeout(() => setSuccessMessage(""), SUCCESS_MESSAGE_TIMEOUT);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitLockRef.current) return;

    // a new attempt replaces any previous message
    clearTimeout(successTimerRef.current);
    setSuccessMessage("");
    setErrorMessage("");

    // click-jacking guard: never submit (or redirect to payment) from inside another site's frame
    if (isFramed()) {
      setErrorMessage(JOIN_US_MESSAGES.framed);
      return;
    }

    const validationError = validateJoinUsForm(userType, formData);
    if (validationError) {
      setErrorMessage(validationError);
      return;
    }

    // donor: payment link comes only from the fixed category list, never from the API reply
    const donationUrl = userType === "donor" ? getDonationUrl(formData.donation_purpose) : null;
    if (userType === "donor" && !donationUrl) {
      setErrorMessage(JOIN_US_MESSAGES.invalidDonation);
      return;
    }

    submitLockRef.current = true;
    setIsSubmitting(true);
    const submittedType = userType;
    const result = await submitJoinUs(submittedType, formData, honeypot);

    if (!result.ok) {
      setErrorMessage(result.message);
      submitLockRef.current = false;
      setIsSubmitting(false);
      return;
    }

    if (submittedType === "donor") {
      // stay locked while the browser leaves for the payment gateway
      setSuccessMessage(result.message);
      setIsRedirecting(true);
      setIsSubmitting(false);
      window.location.assign(donationUrl);
      return;
    }

    showSuccess(result.message);
    setFormData(emptyForm(submittedType));
    submitLockRef.current = false;
    setIsSubmitting(false);
  };

  const submitLabel = isRedirecting
    ? "Redirecting to payment..."
    : isSubmitting
      ? "Submitting..."
      : FORM_FIELDS[userType].submitText;

  return (
    <div className="joinus-container">
      <div className="background-overlay"></div>
      <div className="joinus-content">
        <span className="joinus-title">Join Us &amp; Make a Difference</span>

        <div className="category-tabs-join" role="tablist">
          {USER_TYPES.map((type) => (
            <button
              key={type.key}
              type="button"
              role="tab"
              aria-selected={userType === type.key}
              className={`category-button ${userType === type.key ? "active" : ""}`}
              disabled={busy}
              onClick={() => handleTypeChange(type.key)}
            >
              {type.label}
            </button>
          ))}
        </div>

        <div className="joinus-form">
          <h2 className="form-title">Join as a {typeLabel}</h2>

          {errorMessage && (
            <p className="joinus-alert joinus-alert--error" role="alert">
              {errorMessage}
            </p>
          )}
          {successMessage && (
            <p className="joinus-alert joinus-alert--success" role="status">
              {successMessage}
            </p>
          )}

          <form method="post" onSubmit={handleSubmit} noValidate>
            {FORM_FIELDS[userType].fields.map((field) => {
              const id = `joinus_${field.name}`;
              return (
                <div key={`${userType}-${field.name}`} className="form-group">
                  <label htmlFor={id}>{field.label}</label>
                  {field.type === "textarea" ? (
                    <textarea
                      id={id}
                      name={field.name}
                      rows="4"
                      required
                      maxLength={field.maxLength}
                      value={formData[field.name] ?? ""}
                      onChange={handleChange}
                    ></textarea>
                  ) : field.type === "select" ? (
                    <select
                      id={id}
                      name={field.name}
                      required
                      value={formData[field.name] ?? ""}
                      onChange={handleChange}
                    >
                      <option value="">Select an option</option>
                      {field.options.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      id={id}
                      type={field.type}
                      name={field.name}
                      required
                      maxLength={field.maxLength}
                      min={field.min}
                      max={field.max}
                      inputMode={field.kind === "phone" ? "numeric" : undefined}
                      autoComplete={field.type === "email" ? "email" : undefined}
                      value={formData[field.name] ?? ""}
                      onChange={handleChange}
                    />
                  )}
                </div>
              );
            })}

            {/* honeypot: hidden from people, bots tend to fill it */}
            <div className="joinus-hp" aria-hidden="true">
              <label htmlFor="joinus_website">Website</label>
              <input
                id="joinus_website"
                type="text"
                name="website"
                tabIndex={-1}
                autoComplete="off"
                value={honeypot}
                onChange={(e) => setHoneypot(e.target.value)}
              />
            </div>

            <button type="submit" className="submit-button" disabled={!isReady || busy}>
              {submitLabel}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default JoinUsPage;
