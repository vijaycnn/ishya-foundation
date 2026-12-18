import ProjectsPage from "@/views/ProjectsPage";
import { getProgramsPageData } from "@/lib/api";

export default async function Page() {
  const { programs: pageData, categories } = await getProgramsPageData();
    
  if (!pageData) {
      return (
          <main>
              <p>Page content is unavailable.</p>
          </main>
      );
  }
  return <ProjectsPage pageData={pageData} categories={categories} />;
}
