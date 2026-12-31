import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import Profile from '../models/Profile.js';
import Skill from '../models/Skill.js';
import Project from '../models/Project.js';
import AdminUser from '../models/AdminUser.js';

dotenv.config();

const seedDatabase = async () => {
  await connectDB();

  // 1. Guard Admin Credentials
  const adminUser = process.env.ADMIN_USERNAME;
  const adminPass = process.env.ADMIN_PASSWORD;
  if (!adminUser || !adminPass || adminPass.length < 8) {
    throw new Error(
      'ADMIN_USERNAME and a strong ADMIN_PASSWORD (8+ chars) must be set in .env'
    );
  }

  const existingAdmin = await AdminUser.findOne({ username: adminUser });
  if (!existingAdmin) {
    const password_hash = await bcrypt.hash(adminPass, 12);
    await AdminUser.create({ username: adminUser, password_hash });
    console.log(`Admin user '${adminUser}' created.`);
  }

  // 2. Seed Singleton Profile
  const profileCount = await Profile.countDocuments();
  if (profileCount === 0) {
    await Profile.create({
      name: 'Rajat',
      headline: 'Full-Stack Software Engineer',
      bio: 'Building resilient full-stack web applications, interactive graphics, and clean REST APIs.',
      location: 'India',
      email: process.env.NOTIFY_EMAIL || 'rajat@example.com',
      github_url: 'https://github.com',
      linkedin_url: 'https://linkedin.com',
    });
    console.log('Default profile seeded.');
  }

  // 3. Seed Sample Skills
  const skillCount = await Skill.countDocuments();
  if (skillCount === 0) {
    await Skill.insertMany([
      { name: 'React', category: 'Frontend', proficiency: 90, display_order: 1 },
      {
        name: 'Node.js & Express',
        category: 'Backend',
        proficiency: 88,
        display_order: 1,
      },
      { name: 'MongoDB', category: 'Database', proficiency: 85, display_order: 1 },
      {
        name: 'SQL / PostgreSQL',
        category: 'Database',
        proficiency: 82,
        display_order: 2,
      },
    ]);
    console.log('Default skills seeded.');
  }

  // 4. Seed Sample Project
  const projectCount = await Project.countDocuments();
  if (projectCount === 0) {
    await Project.create({
      title: 'Full-Stack Portfolio & CMS',
      category: 'Full-Stack',
      summary:
        'MERN portfolio featuring a GSAP + HTML5 Canvas code-glyph engine and custom Admin CMS.',
      description:
        '### Overview\nBuilt with **React, Express, MongoDB, and Node.js**.\n- Custom particle portrait sampler\n- JWT-protected Admin CMS\n- Cloudinary media management',
      tech_stack: ['React', 'Node.js', 'Express', 'MongoDB', 'GSAP'],
      featured: true,
      display_order: 1,
    });
    console.log('Default project seeded.');
  }

  console.log('Seeding complete.');
  await mongoose.disconnect();
};

seedDatabase().catch((err) => {
  console.error(err);
  process.exit(1);
});
