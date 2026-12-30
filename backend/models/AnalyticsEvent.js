import mongoose from 'mongoose';

const analyticsEventSchema = new mongoose.Schema(
  {
    event_type: {
      type: String,
      enum: ['page_view', 'project_click', 'resume_download'],
      required: true,
    },
    path: { type: String, default: '/' },
    project_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project',
      default: null,
    },
    referrer: { type: String, default: 'direct' },
    visitor_hash: { type: String, required: true },
  },
  { timestamps: true }
);

export default mongoose.model('AnalyticsEvent', analyticsEventSchema);
