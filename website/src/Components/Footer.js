"use client";

import media from "@/lib/media";
import React, { useState, useEffect, useRef } from "react";
import "../Styles/Footer.css";
import {
  EMAIL_MAX_LENGTH,
  SUCCESS_MESSAGE_TIMEOUT,
  SUBSCRIBE_MESSAGES,
  isFramed,
  subscribeEmail,
  validateSubscribeEmail,
} from "@/lib/subscribe";
import Logo from "../Images/IshyaLogo.png";
import Link from "next/link";

const Footer = ({ contactData, footer }) => {
  const [email, setEmail] = useState("");
  const [website, setWebsite] = useState(""); // honeypot, stays empty for real users
  const [message, setMessage] = useState(null); // { type: "success" | "error", text }
  const [isSubmitting, setIsSubmitting] = useState(false);
  const submittingRef = useRef(false); // blocks double clicks / repeated Enter before re-render
  const successTimerRef = useRef(null);

  useEffect(() => () => clearTimeout(successTimerRef.current), []);

  const handleSubscribe = async (e) => {
    e.preventDefault();
    if (submittingRef.current) return;

    // a new attempt replaces the previous message
    clearTimeout(successTimerRef.current);
    setMessage(null);

    // Click-jacking guard: no submissions while this page is shown inside another site's frame
    if (isFramed()) {
      setMessage({ type: "error", text: SUBSCRIBE_MESSAGES.framed });
      return;
    }

    const validationError = validateSubscribeEmail(email);
    if (validationError) {
      setMessage({ type: "error", text: validationError });
      return;
    }

    submittingRef.current = true;
    setIsSubmitting(true);
    try {
      const result = await subscribeEmail(email, website);
      if (result.ok) {
        setMessage({ type: "success", text: result.message });
        setEmail("");
        // success message clears after 30 sec; errors stay until the next attempt
        successTimerRef.current = setTimeout(() => setMessage(null), SUCCESS_MESSAGE_TIMEOUT);
      } else {
        setMessage({ type: "error", text: result.message });
      }
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  return (
    <footer className="footer">
      <div className="footer-container">
        {/* Column 1: Logo and Text */}
        <div className="footer-column">
          <div className="footer-logo">
            <Link href="/">
              <img src={media(Logo)} alt="Logo" style={{ width: "100px" }} />
            </Link>
          </div>
          {footer?.remark && (
            <>
              <div
                className="footer-text"
                dangerouslySetInnerHTML={{ __html: footer?.remark || "" }}
              />
            </>
          )}
          {/* <p className="footer-text">
            Ishya Foundation empowers underprivileged children and women in
            Delhi through education. We believe education unlocks a brighter
            future, and that’s why we provide high-quality learning experiences,
            life skills training, and leadership development programs. Join us
            in building a future where every child and woman thrives.
          </p> */}
        </div>

        {/* Column 2: Quick Links */}
        <div className="footer-column">
          <h4>Quick Links</h4>
          <ul className="footer-links">
            <li>
              <Link href="/">Home</Link>
            </li>
            <li>
              <Link href="/about-us">About Us</Link>
            </li>
            <li>
              <Link href="/blogs">Blog</Link>
            </li>
            <li>
              <Link href="/gallery">Photo Gallery</Link>
            </li>
            <li>
              <Link href="/privacy-policy">Privacy Policy</Link>
            </li>
          </ul>
        </div>

        {/* Column 3: Get in Touch */}
        <div className="footer-column">
          <h4>Get in Touch</h4>
          <ul className="footer-links">
            <li>
              <Link href="/contactus">Contact Us</Link>
            </li>
            <li>
              <Link href="/donate" className="donate-now">
                Donate Now
              </Link>
            </li>
          </ul>
        </div>

        {/* Column 4: Address */}
        <div className="footer-column footer-address">
          <h4>Address</h4>
          <p>
            <strong>{contactData?.addressTitle1}</strong> <br />
            {contactData?.address1}
          </p>

          <p>
            <strong>{contactData?.addressTitle2} </strong> <br />
            {contactData?.address2}
          </p>
          <p>
            <strong>{contactData?.addressTitle3}</strong> <br />
            {contactData?.address3}
          </p>
        </div>

        {/* Column 5: Newsletter */}
        <div className="footer-column">
          <h4>Newsletter</h4>
          {message && (
            <p
              className={`footer-subscribe-msg footer-subscribe-msg--${message.type}`}
              role={message.type === "error" ? "alert" : "status"}
            >
              {message.text}
            </p>
          )}
          <form
            onSubmit={handleSubscribe}
            className="newsletter-form"
            method="post"
            noValidate
          >
            <input
              type="email"
              name="email"
              placeholder="Enter your email"
              className="newsletter-input"
              autoComplete="email"
              maxLength={EMAIL_MAX_LENGTH}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={isSubmitting}
              required
            />
            {/* honeypot: hidden from people and screen readers, bots tend to fill it */}
            <input
              type="text"
              name="website"
              className="footer-hp-field"
              tabIndex={-1}
              autoComplete="off"
              aria-hidden="true"
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
            />
            <button type="submit" className="subscribe-btn" disabled={isSubmitting}>
              {isSubmitting ? "Subscribing..." : "Subscribe"}
            </button>
          </form>

          <h4>Follow Us</h4>
          <div className="social-icons">
            <a
              href="https://www.facebook.com/ishya.foundation"
              className="icon"
            >
              FB
            </a>
            <a
              href="https://www.instagram.com/ishya_foundation/"
              className="icon"
            >
              IG
            </a>
            <a
              href="https://www.linkedin.com/company/ishya-foundation/"
              className="icon"
            >
              LI
            </a>
            <a
              href="https://www.youtube.com/@ishyafoundation329"
              className="icon"
            >
              YT
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
