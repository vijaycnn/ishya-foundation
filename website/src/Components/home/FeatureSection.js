"use client";

import media from "@/lib/media";
import React, { useState, useEffect } from "react";  
import { FaChevronLeft, FaChevronRight } from "react-icons/fa";
import { useRouter } from "next/navigation";
import { openSiteLink } from "@/lib/siteLink";
import "../../Styles/Beneficiaries.css"; 

const FeatureSection = ( {data} ) => {

  const beneficiariesData = Array.isArray(data) ? data : [];
  // console.log("Feature DATA >>>",  homeData, beneficiariesData.length, beneficiariesData);

  // hooks must run on every render, before any early return
  const [currentIndex, setCurrentIndex] = useState(0);
  const router = useRouter();

  const nextSlide = () => {
    setCurrentIndex((prevIndex) => (prevIndex + 1) % beneficiariesData.length);
  };

  const prevSlide = () => {
    setCurrentIndex((prevIndex) =>
      prevIndex === 0 ? beneficiariesData.length - 1 : prevIndex - 1
    );
  };

  useEffect(() => {
    if (!beneficiariesData.length) return;
    const interval = setInterval(nextSlide, 5000);
    return () => clearInterval(interval);
  }, [beneficiariesData.length]);

  if (!beneficiariesData.length) {
    return null;
  }

  // Function to handle navigation correctly
  const handleButtonClick = () => {
    // external links open in a new tab; site links always resolve from the site root
    openSiteLink(beneficiariesData[currentIndex]?.btnLink, router);
  };

  return (
    <div className="beneficiaries-container">
      <button className="nav-button left" onClick={prevSlide}>
        <FaChevronLeft />
      </button>

      <div className="beneficiary-slide">
        <img src={media(beneficiariesData[currentIndex].fileViewUrl)} loading="lazy" alt="Beneficiary" className="beneficiary-image" />
        <div className="beneficiary-content">
          <h2>{beneficiariesData[currentIndex].title}</h2>
          {              
              (beneficiariesData[currentIndex]?.remarks) ?
              <>
              <div dangerouslySetInnerHTML={{ __html: beneficiariesData[currentIndex].remarks || "" }} />
              </>: ''
            }
          {
            (beneficiariesData[currentIndex]?.btnText && beneficiariesData[currentIndex]?.btnLink) &&
            <>
                <button 
                    className="beneficiary-button"
                    onClick={handleButtonClick}  // Correctly handle internal & external links
                >
                    {beneficiariesData[currentIndex]?.btnText}
                </button>
            </>
          }
        </div>
      </div>

      <button className="nav-button right" onClick={nextSlide}>
        <FaChevronRight />
      </button>

      <div className="dots-container">
        {beneficiariesData.map((_, index) => (
          <span key={index} className={`dot ${index === currentIndex ? "active" : ""}`} onClick={() => setCurrentIndex(index)}></span>
        ))}
      </div>
    </div>
  );
};

export default FeatureSection;
