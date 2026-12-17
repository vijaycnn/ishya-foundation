import { notFound } from "next/navigation";
import ProjectsPage from "@/views/ProjectsPage";
import { getProgramsPageData } from "@/lib/api";
import { findCategoryBySlug } from "@/lib/programCategory";

// "Our Programs" sub-menu pages, e.g. /our-programs/education:
// same page as /ourprograms, opened on that program type's tab.
export default async function Page({ params }) {
  const { category } = await params;
  const { programs, categories } = await getProgramsPageData();

  const selected = findCategoryBySlug(categories, category);
  if (!selected) {
    notFound();
  }

  if (!programs) {
    return (
      <main>
        <p>Page content is unavailable.</p>
      </main>
    );
  }

  return (
    <ProjectsPage
      key={selected}
      pageData={programs}
      categories={categories}
      initialCategory={selected}
    />
  );
}
