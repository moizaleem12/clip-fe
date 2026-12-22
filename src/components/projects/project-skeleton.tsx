import { Icon } from "@/src/components/ui/icon";
import "./project-skeleton.css";

export function ProjectSkeleton() {
  return (
    <div className="project-skeleton" role="status" aria-label="Loading projects">
      <div className="library-toolbar" aria-hidden="true">
        <span className="placeholder count" />
        <div className="search-field">
          <Icon name="search" size={17} />
          <span className="placeholder search" />
        </div>
      </div>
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
