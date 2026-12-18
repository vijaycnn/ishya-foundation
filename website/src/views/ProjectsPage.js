"use client";
import React, { useState } from "react";
import ProjectTile from "../Components/ProjectsTile";
import "../Styles/ProjectPage.css";
import "../Styles/JoinUsPage.css";
import PageHeader from "../Components/PageHeader";
import { ALL_CATEGORY, toMenuSlug } from "@/lib/programCategory";

// const categories = ['All', 'Education', 'Health & Wellbeing', 'Community Development', 'Women Empowerment', 'Environment', 'Art & Culture'];

const ProjectsPage = ({ pageData, categories: categoryList, initialCategory = ALL_CATEGORY }) => {
  // Tab names come from the server: "All", then program types in display order
  const categories = categoryList || [];

  const [selectedCategory, setSelectedCategory] = useState(initialCategory);

  const handleCategoryClick = (category) => {
    setSelectedCategory(category);
    // Keep the address in step with the tab, so it can be shared or refreshed
    if (window.location.pathname.startsWith("/our-programs/")) {
      window.history.replaceState(null, "", `/our-programs/${toMenuSlug(category)}`);
    }
  };

  const filteredProjects =
    selectedCategory === ALL_CATEGORY
      ? pageData
      : pageData.filter(
          (project) => project["ProgramType.name"]?.trim() === selectedCategory,
        );

  return (
    <div className="projects-page-container">
      <PageHeader pageName="Our Programs" breadcrumb="Home/Our Programs" />

      <div className="content-wrapper">
        <div className="category-bar">
          {categories?.map((category) => (
            <button
              key={category}
              className={`category-button ${selectedCategory === category ? "active" : ""}`}
              onClick={() => handleCategoryClick(category)}
            >
              {category}
              {selectedCategory === category && (
                <span className="tick-mark">✓</span>
              )}
            </button>
          ))}
        </div>

        <div className="projects-grid">
          {filteredProjects.map((project) => (
            <div key={project.id} className="project-grid-item">
              <ProjectTile
                image={project.fileViewUrl}
                name={project.name}
                description={project.shortDesc}
                redirectPath={`/project/${project.id}`}
              />
            </div>
          ))}
          {filteredProjects.length === 0 && (
            <p className="no-projects">No programs found in this category.</p>
          )}
        </div>
      </div>
    </div>
  );
};

export default ProjectsPage;
