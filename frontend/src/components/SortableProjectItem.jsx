import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

export default function SortableProjectItem({ project, onEdit, onDelete }) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: project._id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.55 : 1,
  };

  return (
    <div ref={setNodeRef} style={style} className="admin-row admin-sortable-row">
      <button
        type="button"
        className="drag-handle"
        {...attributes}
        {...listeners}
        aria-label={`Drag to reorder ${project.title}`}
        title="Drag to reorder"
      >
        ⠿
      </button>

      {project.image_url && (
        <img
          src={project.image_url}
          alt={project.title}
          className="admin-item-thumb"
        />
      )}

      <div className="admin-row-main">
        <div className="admin-row-title">
          {project.title}
          {project.featured && (
            <span className="status-badge status-read">★ Featured</span>
          )}
        </div>
        <div className="admin-row-meta">
          {project.category} • {project.modal_opens || 0} views
          {project.tech_stack?.length > 0 &&
            ` • ${project.tech_stack.join(', ')}`}
        </div>
      </div>

      <div className="admin-row-actions">
        <button
          type="button"
          className="btn btn-outline btn-sm"
          onClick={() => onEdit(project)}
        >
          Edit
        </button>
        <button
          type="button"
          className="btn btn-danger btn-sm"
          onClick={() => onDelete(project._id)}
        >
          Delete
        </button>
      </div>
    </div>
  );
}
