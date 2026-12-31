import nodemailer from 'nodemailer';

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT) || 587,
  secure: false,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

export const sendContactEmails = async ({ name, email, subject, message }) => {
  if (!process.env.SMTP_USER || !process.env.SMTP_PASS) return;

  // 1. Alert owner immediately
  await transporter.sendMail({
    from: `"Portfolio Bot" <${process.env.SMTP_USER}>`,
    to: process.env.NOTIFY_EMAIL,
    replyTo: email,
    subject: `[Portfolio Inquiry] ${subject} — from ${name}`,
    text: `Name: ${name}\nEmail: ${email}\nSubject: ${subject}\n\nMessage:\n${message}`,
  });

  // 2. Send auto-receipt to visitor
  await transporter.sendMail({
    from: `"Rajat" <${process.env.SMTP_USER}>`,
    to: email,
    subject: `Thanks for reaching out, ${name}!`,
    text: `Hi ${name},\n\nI've received your message regarding "${subject}" and will get back to you shortly.\n\nBest,\nRajat`,
  });
};
