import rateLimit from 'express-rate-limit';

export const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many login attempts. Try again in 15 minutes.' },
});

export const contactLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 3,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Message limit reached. Please try again in an hour.' },
});

// Silently block bots that fill out the hidden honeypot input
export const checkHoneypot = (req, res, next) => {
  if (req.body && req.body.website_url) {
    return res.status(200).json({ message: 'Inquiry received' });
  }
  next();
};
