export const ALL_CATEGORY = "All";

// Same URL form the navbar uses for sub-menu links,
// e.g. "Health & Wellbeing" -> "health-&-wellbeing"
export const toMenuSlug = (name) =>
  String(name || "").trim().toLowerCase().replace(/ /g, "-");

const decodeSlug = (slug) => {
  try {
    return decodeURIComponent(slug);
  } catch {
    return slug;
  }
};

// Finds the category (tab name) for a URL slug; null when there is none.
export const findCategoryBySlug = (categories, slug) => {
  const wanted = toMenuSlug(decodeSlug(slug || ""));
  return categories.find((name) => toMenuSlug(name) === wanted) || null;
};
