import mongoose from 'mongoose';

const adminUserSchema = new mongoose.Schema(
  {
    username: { type: String, required: true, unique: true, trim: true },
    password_hash: { type: String, required: true },
    last_login: { type: Date },
  },
  { timestamps: true }
);

export default mongoose.model('AdminUser', adminUserSchema);
