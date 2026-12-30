import express from 'express';
import Profile from '../models/Profile.js';
import Project from '../models/Project.js';
import Skill from '../models/Skill.js';
import ContactMessage from '../models/ContactMessage.js';
import AnalyticsEvent from '../models/AnalyticsEvent.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { contactLimiter, checkHoneypot } from '../middleware/securityMiddleware.js';
import { validateBody, contactSchema } from '../middleware/validateMiddleware.js';
import { sendContactEmails } from '../services/emailService.js';
import { getDailyVisitorHash } from '../services/analyticsService.js';

const router = express.Router();

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

router.get(
  '/health',
  asyncHandler(async (req, res) => {
    const [projects, skills] = await Promise.all([
      Project.countDocuments(),
      Skill.countDocuments(),
    ]);
    res.json({ status: 'ok', database: 'mongodb', projects, skills });
  })
);

router.get(
  '/portfolio',
  asyncHandler(async (req, res) => {
    const [profile, skills, projectsCount] = await Promise.all([
      Profile.findOne(),
      Skill.find().sort({ display_order: 1, proficiency: -1 }),
      Project.countDocuments(),
    ]);

    const skills_by_category = skills.reduce((acc, s) => {
      acc[s.category] = acc[s.category] || [];
      acc[s.category].push(s);
      return acc;
    }, {});

    res.json({
      profile,
      skills_by_category,
      categories: Object.keys(skills_by_category),
      stats: {
        projects: projectsCount,
        skills: skills.length,
        resume_downloads: profile?.resume_downloads || 0,
      },
    });
  })
);

router.get(
  '/projects',
  asyncHandler(async (req, res) => {
    const { category, q } = req.query;
    const filter = {};
    if (category && category !== 'all') filter.category = category;
    if (q) {
      const regex = new RegExp(escapeRegex(String(q)), 'i');
      filter.$or = [
        { title: regex },
        { summary: regex },
        { description: regex },
        { tech_stack: regex },
      ];
    }
    const projects = await Project.find(filter).sort({
      display_order: 1,
      createdAt: -1,
    });
    res.json({ projects });
  })
);

router.get(
  '/projects/:slug',
  asyncHandler(async (req, res) => {
    const project = await Project.findOneAndUpdate(
      { slug: req.params.slug },
      { $inc: { modal_opens: 1 } },
      { new: true }
    );
    if (!project) return res.status(404).json({ error: 'Project not found' });
    res.json({ project });
  })
);

router.get(
  '/resume/download',
  asyncHandler(async (req, res) => {
    const profile = await Profile.findOneAndUpdate(
      {},
      { $inc: { resume_downloads: 1 } },
      { new: true }
    );
    if (!profile?.resume_url) {
      return res.status(404).json({ error: 'Resume not uploaded yet' });
    }
    await AnalyticsEvent.create({
      event_type: 'resume_download',
      path: '/api/resume/download',
      referrer: req.headers.referer || 'direct',
      visitor_hash: getDailyVisitorHash(req),
    });
    res.redirect(profile.resume_url);
  })
);

router.post(
  '/contact',
  contactLimiter,
  checkHoneypot,
  validateBody(contactSchema),
  asyncHandler(async (req, res) => {
    const inquiry = await ContactMessage.create({
      ...req.validatedData,
      ip_hash: getDailyVisitorHash(req),
    });

    // Fire-and-forget email notifications
    sendContactEmails(req.validatedData).catch((err) =>
      console.error('Email failed:', err.message)
    );

    res.status(201).json({ id: inquiry._id, message: 'Message sent successfully' });
  })
);

router.post(
  '/analytics/event',
  asyncHandler(async (req, res) => {
    const {
      event_type = 'page_view',
      path = '/',
      project_id = null,
      referrer = 'direct',
    } = req.body || {};

    await AnalyticsEvent.create({
      event_type,
      path,
      project_id,
      referrer,
      visitor_hash: getDailyVisitorHash(req),
    });
    res.status(201).json({ recorded: true });
  })
);

export default router;
