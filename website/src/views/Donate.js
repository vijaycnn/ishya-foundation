"use client";

import media from "@/lib/media";
import React, { useEffect, useState } from 'react';  
import '../Styles/Donate.css';
import { FaCaretDown } from 'react-icons/fa';
import DonateImage from '../Images/Donate.png';
import DonateQuote from '../Images/DonateQuote.png';
import PageHeader from '../Components/PageHeader';
import { useRouter } from "next/navigation";
import { openSiteLink } from "@/lib/siteLink";
import { isFramed } from "@/lib/subscribe";
import {
  DONATION_CATEGORIES,
  DEFAULT_DONATION_URL,
  getDonationUrl,
} from "@/constants/donationCategories";
import { normalizeSpaces } from "@/utils/dateFormat";


const Donate = ({pageData}) => {
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [selectedDonation, setSelectedDonation] = useState(""); // category key
  const [isRedirecting, setIsRedirecting] = useState(false);
  const router = useRouter();

  // Back button from the payment page can restore this page from the browser cache still locked
  useEffect(() => {
    const onPageShow = (event) => {
      if (event.persisted) setIsRedirecting(false);
    };
    window.addEventListener("pageshow", onPageShow);
    return () => window.removeEventListener("pageshow", onPageShow);
  }, []);

  const toggleDropdown = () => {
    setIsDropdownOpen(prevState => !prevState);
  };

  const handleDonationSelect = (key) => {
    setSelectedDonation(key);
    setIsDropdownOpen(false);
  };

  const selectedLabel = DONATION_CATEGORIES.find((item) => item.key === selectedDonation)?.label;

  const handleDonateNow = () => {
    // one redirect per click; never send the user to payment from inside another site's frame
    if (isRedirecting || isFramed()) return;
    setIsRedirecting(true);
    // no category chosen: general Razorpay donation form
    window.location.assign(getDonationUrl(selectedDonation) || DEFAULT_DONATION_URL);
  };

  return (
    <div className="donate-page">
      <PageHeader pageName="Donate Now" breadcrumb="Home/Donate" />
      <div className="donate-container">

        <div className="donate-header">
        {          
          pageData?.title ? (
            <>
              <div
                dangerouslySetInnerHTML={{ __html: normalizeSpaces(pageData?.title) }}
              />
            </>
          ) : ("")}
          </div>

        {/* <div className="donate-header">
          <h1>EVERY <span className="green-text">PENNY</span> MATTERS</h1>
          <h1>
            {pageData?.title}
          </h1>
        </div>
        
        <div className="donate-subheading">
          {          
          pageData?.shortDesc ? (
            <>
              <div
                dangerouslySetInnerHTML={{ __html: normalizeSpaces(pageData?.shortDesc) }}
              />
            </>
          ) : ("")}
          <h2>SUPPORT US</h2>
          <h3>JOIN HANDS WITH US TO CREATE A BETTER FUTURE FOR OUR SOCIETY</h3>
        </div> */}

        <div className="donate-info-box">
          {          
          pageData?.remarks ? (
            <>
              <div
                dangerouslySetInnerHTML={{ __html: normalizeSpaces(pageData?.remarks) }}
              />
            </>
          ) : ("")}
        </div>
        
        <div className="donate-dropdown">
          <button onClick={toggleDropdown} className="donate-btn">
            {selectedLabel || "Choose How to Help"}
            <FaCaretDown className="dropdown-arrow" />
          </button>
          {isDropdownOpen && (
            <div className="dropdown-menu">
              {DONATION_CATEGORIES.map((option) => (
                <button 
                  key={option.key} 
                  type="button"
                  className={`dropdown-item ${selectedDonation === option.key ? "selected" : ""}`}
                  onClick={() => handleDonationSelect(option.key)}
                >
                  {option.label}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="donate-now-container">
          <button className="donate-now-btn" onClick={handleDonateNow} disabled={isRedirecting}>
            {isRedirecting ? "Redirecting..." : "Donate Now"}
          </button>
        </div>

        <div className='donate-reminder'>
          {          
          pageData?.donateDesc ? (
            <>
              <div
                dangerouslySetInnerHTML={{ __html: normalizeSpaces(pageData?.donateDesc) }}
              />
            </>
          ) : ("")}
        </div>

        {/* Button to view donation receipt */}
        {
          (pageData?.btnText && pageData?.btnLink) &&
          <>
        <div className="donation-receipt-container">
          <button className="receipt-btn" onClick={() => openSiteLink(pageData?.btnLink, router)}>
            {pageData?.btnText}
          </button>
        </div>
          </>
        }

        {
          (pageData?.fileViewUrl1) &&
          <>
            <div className="right-image-container">
              <div className="right-image">
                <img src={media(pageData?.fileViewUrl1)} alt="Quote Overlay" />
                {
                  (pageData?.overlayText) &&
                  <>
                  <div className="quote-overlay">
                    <p>{pageData?.overlayText}</p>
                  </div>
                  </>
                }
              </div>
            </div>
          </>
        }

        {
          (pageData?.fileViewUrl2) &&
          <>
            <div className="center-image">
              <img src={media(pageData?.fileViewUrl2)} alt='Children in Summer camp' loading="lazy"/>
            </div>
          </>
        }
      </div>
      
    </div>
  );
};

export default Donate;
