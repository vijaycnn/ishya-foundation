"use client";

import React, { useState, useEffect, useRef } from 'react';
import '../Styles/SubscribePopup.css';
import {
  EMAIL_MAX_LENGTH,
  SUCCESS_MESSAGE_TIMEOUT,   // success message (and popup) clears after 30 sec
  isFramed,
  subscribeEmail,
  validateSubscribeEmail,
} from '@/lib/subscribe';

// Other components open the popup with: window.dispatchEvent(new Event(OPEN_SUBSCRIBE_POPUP_EVENT))
export const OPEN_SUBSCRIBE_POPUP_EVENT = 'ishya:open-subscribe-popup';

const SubscribePopup = () => {
  const [showPopup, setShowPopup] = useState(false);
  const [email, setEmail] = useState('');
  const [website, setWebsite] = useState('');           // honeypot, stays empty for real users
  const [message, setMessage] = useState(null);          // { type: 'success' | 'error', text }
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const submittingRef = useRef(false);   // blocks double clicks / repeated Enter before re-render
  const successTimerRef = useRef(null);
  const autoOpenTimerRef = useRef(null);

  useEffect(() => {
    // Click-jacking guard: never show the subscribe form when this site is loaded inside a frame.
    if (isFramed()) return;

    const hasSeenPopup = localStorage.getItem("hasSeenPopup");

    if (!hasSeenPopup) {
      autoOpenTimerRef.current = setTimeout(() => {
        setShowPopup(true);
        localStorage.setItem("hasSeenPopup", "true");
      }, 10000);
    }

    // opened on demand, e.g. header link "Subscribe to our Newsletter"
    const openOnRequest = () => {
      clearTimeout(autoOpenTimerRef.current);   // no second automatic popup later
      clearTimeout(successTimerRef.current);
      localStorage.setItem("hasSeenPopup", "true");
      setMessage(null);
      setIsSubscribed(false);
      setEmail('');
      setWebsite('');
      setShowPopup(true);
    };
    window.addEventListener(OPEN_SUBSCRIBE_POPUP_EVENT, openOnRequest);

    return () => {
      clearTimeout(autoOpenTimerRef.current);
      window.removeEventListener(OPEN_SUBSCRIBE_POPUP_EVENT, openOnRequest);
    };
  }, []);

  useEffect(() => () => clearTimeout(successTimerRef.current), []);

  const handleClose = () => {
    clearTimeout(successTimerRef.current);
    setMessage(null);
    setShowPopup(false);
  };

  const handleEmailChange = (e) => {
    setEmail(e.target.value);
  };

  const handleSubscribe = async (e) => {
    e.preventDefault();
    if (submittingRef.current || isSubscribed) return;

    const validationError = validateSubscribeEmail(email);
    if (validationError) {
      setMessage({ type: 'error', text: validationError });
      return;
    }

    submittingRef.current = true;
    setIsSubmitting(true);
    try {
      const result = await subscribeEmail(email, website);
      if (result.ok) {
        setMessage({ type: 'success', text: result.message });
        setIsSubscribed(true);
        setEmail('');
        clearTimeout(successTimerRef.current);
        successTimerRef.current = setTimeout(() => {
          setMessage(null);
          setShowPopup(false);
        }, SUCCESS_MESSAGE_TIMEOUT);
      } else {
        setMessage({ type: 'error', text: result.message });
      }
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  if (!showPopup) return null;

  const messageBox = message && (
    <p
      className={`modern-message modern-message--${message.type}`}
      role={message.type === 'error' ? 'alert' : 'status'}
    >
      {message.text}
    </p>
  );

  return (
    <div className="modern-subscribe-popup" role="dialog" aria-modal="true" aria-label="Subscribe to our newsletter">
      <div className="modern-popup-content">
        {isSubscribed ? (
          <div className="modern-subscription-success">
            <p>Subscribed: <span role="img" aria-label="tick">✔️</span></p>
            {messageBox}
            <button type="button" className="modern-close-btn" onClick={handleClose}>
              Close
            </button>
          </div>
        ) : (
          <>
            <button type="button" className="modern-close-btn" onClick={handleClose} aria-label="Close">
              &times;
            </button>
            <div className="modern-popup-header">
              <h2>Subscribe to Our Newsletter</h2>
              <p>Stay updated with our latest news and offers.</p>
            </div>
            <form onSubmit={handleSubscribe} className="modern-form" method="post" noValidate>
              {messageBox}
              <input
                type="email"
                name="email"
                placeholder="Your email address"
                autoComplete="email"
                maxLength={EMAIL_MAX_LENGTH}
                value={email}
                onChange={handleEmailChange}
                disabled={isSubmitting}
                required
              />
              {/* honeypot: hidden from people and screen readers, bots tend to fill it */}
              <input
                type="text"
                name="website"
                className="modern-hp-field"
                tabIndex={-1}
                autoComplete="off"
                aria-hidden="true"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
              />
              <button type="submit" className="modern-subscribe-btn" disabled={isSubmitting}>
                {isSubmitting ? 'Subscribing...' : 'Subscribe'}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
};

export default SubscribePopup;
