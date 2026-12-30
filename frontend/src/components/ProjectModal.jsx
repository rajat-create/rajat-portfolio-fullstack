import { useEffect } from 'react';
import ReactMarkdown from 'react-markdown';

export default function ProjectModal({ project, onClose }) {
  useEffect(() => {
    if (!project) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    document.body.style.overflow = 'hidden';

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = '';
    };
  }, [project, onClose]);

  if (!project) return null;

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-project-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-card">
        <button
          type="button"
          className="modal-close"
          onClick={onClose}
          aria-label="Close modal"
        >
          ×
        </button>

        {project.image_url && (
          <img
            src={project.image_url}
            alt={project.title}
            className="modal-hero-img"
          />
        )}

        <span className="badge">{project.category}</span>
        <h3 id="modal-project-title">{project.title}</h3>
        <p className="modal-summary">{project.summary}</p>

        {project.tech_stack?.length > 0 && (
          <div className="modal-section">
            <h4>Tech Stack</h4>
            <div className="skill-tags">
              {project.tech_stack.map((tech, i) => (
                <span key={`${tech}-${i}`} className="tag">
                  {tech}
                </span>
              ))}
            </div>
          </div>
        )}

        <div className="modal-section">
          <h4>Architecture &amp; Overview</h4>
          <div className="markdown-body">
            <ReactMarkdown>{project.description}</ReactMarkdown>
          </div>
        </div>

        {(project.live_url || project.repo_url) && (
          <div className="modal-actions">
            {project.live_url && (
              <a
                href={project.live_url}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-primary btn-sm"
              >
                Live Demo ↗
              </a>
            )}
            {project.repo_url && (
              <a
                href={project.repo_url}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-outline btn-sm"
              >
                Source Code ↗
              </a>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
