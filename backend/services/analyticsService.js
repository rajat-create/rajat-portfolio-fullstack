import crypto from 'crypto';

export const getDailyVisitorHash = (req) => {
  const ip =
    req.headers['x-forwarded-for']?.split(',')[0] ||
    req.socket.remoteAddress ||
    'unknown';
  const ua = req.headers['user-agent'] || 'unknown';
  const today = new Date().toISOString().slice(0, 10); // Rotates daily
  return crypto
    .createHash('sha256')
    .update(`${ip}:${ua}:${today}:${process.env.JWT_SECRET}`)
    .digest('hex')
    .slice(0, 16);
};
