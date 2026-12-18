"use client";

import Image from "next/image";
import Link from "next/link";
import { Swiper, SwiperSlide } from "swiper/react";
import { A11y, Autoplay, Keyboard, Navigation, Pagination } from "swiper/modules";
import { isExternalLink, toSafeHref } from "@/lib/siteLink";
import "swiper/css";
import "swiper/css/navigation";
import "swiper/css/pagination";
import "../../Styles/Homepage.css";

const isImage = (banner) =>
  banner?.fileViewUrl && (banner.type || "").toLowerCase().includes("image");

function BannerImage({ banner, index }) {
  // Blank or invalid link -> "" -> plain image
  const href = toSafeHref(banner.linkUrl);

  const image = (
    <Image
      src={banner.fileViewUrl}
      alt={banner.title?.trim() || "Ishya Foundation"}
      width={1920}
      height={1080}
      sizes="100vw"
      // First banner is the LCP image: load it right away; the rest lazily
      loading={index === 0 ? "eager" : "lazy"}
      fetchPriority={index === 0 ? "high" : "auto"}
      // S3 links are presigned and change on every request
      unoptimized
      // Native image dragging would block swiping on a linked banner
      draggable={href ? false : undefined}
    />
  );

  if (!href) return image;

  return isExternalLink(href) ? (
    <a className="home-banner-link" href={href} target="_blank" rel="noopener noreferrer" draggable={false}>
      {image}
    </a>
  ) : (
    <Link className="home-banner-link" href={href} draggable={false}>
      {image}
    </Link>
  );
}

// `banners`: active home page banners, already in display order.
export default function Banner({ banners = [] }) {
  const slides = banners.filter(isImage);

  if (slides.length === 0) {
    return null;
  }

  const multiple = slides.length > 1;

  return (
    <section className="home-banner" aria-label="Home page banners">
      <div className="hero-section">
        <div className="hero-background">
          {multiple ? (
            <Swiper
              className="home-banner-swiper"
              modules={[Autoplay, Pagination, Navigation, Keyboard, A11y]}
              slidesPerView={1}
              loop
              speed={700}
              autoplay={{ delay: 5000, disableOnInteraction: false, pauseOnMouseEnter: true }}
              pagination={{ clickable: true }}
              navigation
              keyboard={{ enabled: true }}
              a11y={{ prevSlideMessage: "Previous banner", nextSlideMessage: "Next banner" }}
              onSwiper={(swiper) => {
                // Respect users who ask for less motion
                if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
                  swiper.autoplay?.stop();
                }
              }}
            >
              {slides.map((banner, index) => (
                <SwiperSlide key={banner.id ?? index}>
                  <BannerImage banner={banner} index={index} />
                </SwiperSlide>
              ))}
            </Swiper>
          ) : (
            <BannerImage banner={slides[0]} index={0} />
          )}
        </div>
        <div className="join-us-button">
          <Link href="/joinus">
            <button>Join Us</button>
          </Link>
        </div>
      </div>
    </section>
  );
}
