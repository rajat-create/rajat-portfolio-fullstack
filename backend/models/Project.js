import mongoose from 'mongoose';

const projectSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    slug: { type: String, unique: true, lowercase: true },
    category: { type: String, required: true, trim: true },
    summary: { type: String, required: true },
    description: { type: String, required: true }, // Supports Markdown
    tech_stack: [{ type: String, trim: true }],
    image_url: { type: String, default: '' },
    live_url: { type: String, default: '' },
    repo_url: { type: String, default: '' },
    featured: { type: Boolean, default: false },
    display_order: { type: Number, default: 0 },
    modal_opens: { type: Number, default: 0 },
  },
  { timestamps: true }
);

projectSchema.index({
  title: 'text',
  summary: 'text',
  description: 'text',
  tech_stack: 'text',
});

projectSchema.pre('save', async function () {
  if (!this.isModified('title') && this.slug) return;
  const baseSlug =
    this.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '') || 'project';
  let slug = baseSlug;
  let counter = 1;
  while (await mongoose.models.Project.findOne({ slug, _id: { $ne: this._id } })) {
    slug = `${baseSlug}-${counter++}`;
  }
  this.slug = slug;
});

export default mongoose.model('Project', projectSchema);
