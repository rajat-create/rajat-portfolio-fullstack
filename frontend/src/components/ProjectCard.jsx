export default function ProjectCard({ project, onOpen }) {
  const handleKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onOpen(project);
    }
  };

  return (
    <article
      className="card project-card project-card-clickable"
      role="button"
      tabIndex={0}
      onClick={() => onOpen(project)}
      onKeyDown={handleKeyDown}
    >
      <div>
        {project.image_url && (
          <div className="project-thumb">
            <img src={project.image_url} alt={project.title} loading="lazy" />
          </div>
        )}

        <div className="project-meta">
          <span className="project-cat">{project.category}</span>
          {project.featured && <span className="featured-pill">Featured</span>}
        </div>

        <h3>{project.title}</h3>
        <p>{project.summary}</p>

        {project.tech_stack?.length > 0 && (
          <div className="skill-tags">
            {project.tech_stack.map((tech, i) => (
              <span key={`${tech}-${i}`} className="tag">
                {tech}
              </span>
            ))}
          </div>
        )}
      </div>

      <div className="project-actions">
        <span className="detail-btn">Inspect Architecture →</span>
        <span className="project-views">{project.modal_opens || 0} views</span>
      </div>
    </article>
  );
}
