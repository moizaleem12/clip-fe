import "./project-skeleton.css";

export function ProjectSkeleton() {
  return (
    <div className="project-skeleton" role="status" aria-label="Loading projects">
      <div className="project-grid" aria-hidden="true">
        {Array.from({ length: 6 }, (_, index) => (
          <div className="project-card skeleton-card" key={index}>
            <div className="project-thumbnail">
              <span className="project-type placeholder" />
              <span className="project-duration placeholder" />
            </div>
            <div className="project-strip">
              <span className="project-mini placeholder" />
              <span className="placeholder title-line" />
              <span className="project-edit placeholder" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
