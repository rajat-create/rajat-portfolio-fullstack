import { z } from 'zod';

export const contactSchema = z.object({
  name: z.string().min(2, 'Name is too short').max(100),
  email: z.string().email('Invalid email address'),
  subject: z.string().max(150).optional().default('Portfolio Inquiry'),
  message: z.string().min(10, 'Message must be at least 10 characters').max(3000),
  website_url: z.string().optional(),
});

export const projectSchema = z.object({
  title: z.string().min(2).max(120),
  category: z.string().min(2).max(50),
  summary: z.string().min(5).max(300),
  description: z.string().min(10),
  tech_stack: z.array(z.string()).default([]),
  image_url: z.string().url().or(z.literal('')).default(''),
  live_url: z.string().url().or(z.literal('')).default(''),
  repo_url: z.string().url().or(z.literal('')).default(''),
  featured: z.boolean().default(false),
  display_order: z.number().int().default(0),
});

export const skillSchema = z.object({
  name: z.string().min(1).max(60),
  category: z.string().min(2).max(50),
  proficiency: z.number().int().min(1).max(100).default(80),
  display_order: z.number().int().default(0),
});

export const profileSchema = z.object({
  name: z.string().min(1).max(100),
  headline: z.string().min(2).max(200),
  bio: z.string().min(5).max(3000),
  location: z.string().max(120),
  email: z.string().email(),
  github_url: z.string().url().or(z.literal('')),
  linkedin_url: z.string().url().or(z.literal('')),
  resume_url: z.string().url().or(z.literal('')),
});

export const validateBody = (schema) => (req, res, next) => {
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(422).json({
      error: 'Validation failed',
      details: parsed.error.flatten().fieldErrors,
    });
  }
  req.validatedData = parsed.data;
  next();
};
