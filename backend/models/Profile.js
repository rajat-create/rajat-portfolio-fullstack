import mongoose from 'mongoose';

const profileSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, default: 'Rajat' },
    headline: { type: String, required: true },
    bio: { type: String, required: true },
    location: { type: String, default: 'India' },
    email: { type: String, required: true },
    github_url: { type: String, default: '' },
    linkedin_url: { type: String, default: '' },
    resume_url: { type: String, default: '' },
    resume_downloads: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export default mongoose.model('Profile', profileSchema);
