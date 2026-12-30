import mongoose from 'mongoose';

const skillSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    category: { type: String, required: true, trim: true },
    proficiency: { type: Number, min: 1, max: 100, default: 80 },
    display_order: { type: Number, default: 0 },
  },
  { timestamps: true }
);

skillSchema.index({ name: 1, category: 1 }, { unique: true });

export default mongoose.model('Skill', skillSchema);
