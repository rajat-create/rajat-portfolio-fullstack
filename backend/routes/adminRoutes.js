import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import AdminUser from '../models/AdminUser.js';
import Profile from '../models/Profile.js';
import Project from '../models/Project.js';
import Skill from '../models/Skill.js';
import ContactMessage from '../models/ContactMessage.js';
import AnalyticsEvent from '../models/AnalyticsEvent.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { requireAdmin } from '../middleware/authMiddleware.js';
import { loginLimiter } from '../middleware/securityMiddleware.js';
import {
  validateBody,
  projectSchema,
  skillSchema,
  profileSchema,
} from '../middleware/validateMiddleware.js';
import { uploadMiddleware } from '../config/cloudinary.js';

const router = express.Router();

// 1. Admin Login
router.post(
  '/login',
  loginLimiter,
  asyncHandler(async (req, res) => {
    const { username, password } = req.body || {};
    if (!username || !password) {
      return res.status(422).json({ error: 'Username and password required' });
    }

    const admin = await AdminUser.findOne({ username });
    if (!admin || !(await bcrypt.compare(password, admin.password_hash))) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    admin.last_login = new Date();
    await admin.save();

    const token = jwt.sign(
      { sub: admin._id, username: admin.username },
      process.env.JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.json({ token, username: admin.username });
  })
);

// Protect all routes below this line
router.use(requireAdmin);

// 2. Dashboard Analytics & Data
router.get(
  '/dashboard',
  asyncHandler(async (req, res) => {
    const [
      profile,
      projects,
      skills,
      messages,
      totalViews,
      uniqueVisitors,
      topReferrers,
    ] = await Promise.all([
      Profile.findOne(),
      Project.find().sort({ display_order: 1, createdAt: -1 }),
      Skill.find().sort({ display_order: 1, proficiency: -1 }),
      ContactMessage.find().sort({ createdAt: -1 }),
      AnalyticsEvent.countDocuments({ event_type: 'page_view' }),
      AnalyticsEvent.distinct('visitor_hash'),
      AnalyticsEvent.aggregate([
        { $match: { event_type: 'page_view' } },
        { $group: { _id: '$referrer', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 5 },
      ]),
    ]);

    res.json({
      profile,
      projects,
      skills,
      messages,
      analytics: {
        totalViews,
        uniqueVisitors: uniqueVisitors.length,
        resumeDownloads: profile?.resume_downloads || 0,
        topReferrers,
      },
    });
  })
);

// 3. Cloudinary Upload (Project Thumbnail or Resume PDF)
router.post(
  '/upload',
  uploadMiddleware.single('file'),
  asyncHandler(async (req, res) => {
    if (!req.file) return res.status(400).json({ error: 'No file uploaded' });

    // If uploaded file is a PDF, automatically update Profile resume_url
    if (req.file.mimetype === 'application/pdf') {
      await Profile.findOneAndUpdate({}, { resume_url: req.file.path });
    }

    res.status(201).json({ url: req.file.path, type: req.file.mimetype });
  })
);

// 4. Update Profile Details
router.put(
  '/profile',
  validateBody(profileSchema.partial()),
  asyncHandler(async (req, res) => {
    const profile = await Profile.findOneAndUpdate({}, req.validatedData, {
      new: true,
      runValidators: true,
    });
    if (!profile) return res.status(404).json({ error: 'Profile not found' });
    res.json({ profile });
  })
);

// 5. Projects CRUD & Drag-and-Drop Reorder
router.post(
  '/projects',
  validateBody(projectSchema),
  asyncHandler(async (req, res) => {
    const project = await Project.create(req.validatedData);
    res.status(201).json({ project });
  })
);

router.patch(
  '/projects/reorder',
  asyncHandler(async (req, res) => {
    const { orderedIds } = req.body || {}; // Array of project _ids in new order
    if (!Array.isArray(orderedIds)) {
      return res.status(400).json({ error: 'orderedIds array required' });
    }

    const bulkOps = orderedIds.map((id, index) => ({
      updateOne: {
        filter: { _id: id },
        update: { display_order: index + 1 },
      },
    }));
    if (bulkOps.length > 0) {
      await Project.bulkWrite(bulkOps);
    }
    res.json({ reordered: true });
  })
);

router.put(
  '/projects/:id',
  validateBody(projectSchema.partial()),
  asyncHandler(async (req, res) => {
    const project = await Project.findByIdAndUpdate(
      req.params.id,
      req.validatedData,
      { new: true, runValidators: true }
    );
    if (!project) return res.status(404).json({ error: 'Project not found' });
    res.json({ project });
  })
);

router.delete(
  '/projects/:id',
  asyncHandler(async (req, res) => {
    const deleted = await Project.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ error: 'Project not found' });
    res.json({ deleted: true });
  })
);

// 6. Skills CRUD
router.post(
  '/skills',
  validateBody(skillSchema),
  asyncHandler(async (req, res) => {
    const skill = await Skill.create(req.validatedData);
    res.status(201).json({ skill });
  })
);

router.delete(
  '/skills/:id',
  asyncHandler(async (req, res) => {
    const deleted = await Skill.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ error: 'Skill not found' });
    res.json({ deleted: true });
  })
);

// 7. Contact Inbox Triage
router.patch(
  '/messages/:id',
  asyncHandler(async (req, res) => {
    const { status } = req.body || {};
    if (!['unread', 'read', 'archived'].includes(status)) {
      return res.status(422).json({ error: 'Invalid status' });
    }
    const msg = await ContactMessage.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true }
    );
    if (!msg) return res.status(404).json({ error: 'Message not found' });
    res.json({ message: msg });
  })
);

router.delete(
  '/messages/:id',
  asyncHandler(async (req, res) => {
    const deleted = await ContactMessage.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ error: 'Message not found' });
    res.json({ deleted: true });
  })
);

export default router;
