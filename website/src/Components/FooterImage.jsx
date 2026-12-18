import "../Styles/Homepage.css";

// Image just above the footer, managed page wise in admin ("Footer Image" section).
// `image`: "FooterImage" of the page API. `fallback`: used only until an image has been
// uploaded in admin for that page. Switched off in admin -> nothing is rendered.
export default function FooterImage({ image, fallback = "" }) {
  const src = image?.configured ? image.fileViewUrl : fallback;

  if (!src) return null;

  return (
    <div className="footer-creative-container">
      {/* Decorative image, so no alt text */}
      <img src={src} alt="" className="footer-creative" loading="lazy" />
    </div>
  );
}
