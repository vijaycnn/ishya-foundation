"use client";

import media from "@/lib/media";
import React, { useState, useSyncExternalStore } from "react";
import "../Styles/Gallery.css";
import { GALLERY_TYPE_OPTIONS, getGalleryTypeLabel  } from "@/constants/galleryType";

// Number of gallery columns for the screen width: 3, tablet 2, phone 1
const TABLET = "(max-width: 900px)";
const PHONE = "(max-width: 600px)";

const subscribeToWidth = (onChange) => {
  const queries = [TABLET, PHONE].map((query) => window.matchMedia(query));
  queries.forEach((query) => query.addEventListener("change", onChange));
  return () => queries.forEach((query) => query.removeEventListener("change", onChange));
};
const getColumnCount = () =>
  window.matchMedia(PHONE).matches ? 1 : window.matchMedia(TABLET).matches ? 2 : 3;
const getServerColumnCount = () => 3;

const GalleryPage = ({pageData}) => {
  
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [selectedImage, setSelectedImage] = useState(null);

  const gallerySections =
    selectedCategory === "all"
      ? pageData
      : pageData.filter(
          (data) => data?.type?.trim() === selectedCategory,
        );

  // Row by row order (1 2 3 / 4 5 6): images are dealt to the columns one by one
  const columnCount = useSyncExternalStore(subscribeToWidth, getColumnCount, getServerColumnCount);
  const columns = Array.from({ length: columnCount }, (_, column) =>
    Array.isArray(gallerySections)
      ? gallerySections.filter((_, index) => index % columnCount === column)
      : [],
  );

  return (
    <>
      
      {/* Hero Section */}
      <div className="gallery-hero" >
        <h1>Capturing Moments of Change</h1>
        <p>See the impact we create through our work and events.</p>
      </div>

      {/* Category Filter */}
      <div className="category-tabs">
        {
          (GALLERY_TYPE_OPTIONS).map((category) => (
          <button 
            key={category.value} 
            className={`category-button ${selectedCategory === category.value ? "active" : ""}`}
            onClick={() => setSelectedCategory(category.value)}
          >
            {category.label}
          </button>
        ))
        }
      </div>

      {/* Masonry Gallery Grid */}
      <div className="masonry-gallery">
        {columns.map((items, column) => (
          <div key={column} className="gallery-column">
            {items.map((item) => (
              <div key={item.id} className="gallery-item" onClick={() => setSelectedImage(item.fileViewUrl)}>
                <img src={media(item.fileViewUrl)} alt={getGalleryTypeLabel(item.type)} className="gallery-img" loading="lazy"/>
              </div>
            ))}
          </div>
        ))}
      </div>

      {/* Lightbox Modal */}
      {selectedImage && (
        <div className="modal-overlay" onClick={() => setSelectedImage(null)}>
          <div className="modal-content">
            <img src={media(selectedImage)} alt="Expanded View" className="modal-img" loading="lazy" />
          </div>
        </div>
      )}

    </>
  );
};

export default GalleryPage;
