// src/lib/server/email.js
import nodemailer from 'nodemailer';
import { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS } from '$env/static/private';

const transporter = nodemailer.createTransport({
  host: SMTP_HOST,
  port: Number(SMTP_PORT),
  secure: false, // true for port 465, false for 587
  auth: {
    user: SMTP_USER,
    pass: SMTP_PASS,
  },
});

export async function sendVerificationEmail(email, code) {
  await transporter.sendMail({
    from: 'Untitled Music Client <jtohonoupro@gmail.com>',
    to: email,
    subject: 'Your verification code',
    html: `
      <h1>Untitled Music Client</h1>
      <p>Your verification code is:</p>
      <h2 style="letter-spacing: 4px;">${code}</h2>
      <p>This code expires in 15 minutes.</p>
    `,
  });
}

export async function sendAccountDeletionEmail(email, token) {
  const link = `${process.env.PUBLIC_BASE_URL}/auth/deleteaccount/confirm?token=${token}`;
  await transporter.sendMail({
    from: 'Untitled Music Client <jtohonoupro@gmail.com>',
    to: email,
    subject: 'Confirm account deletion',
    html: `
      <h1>Untitled Music Client</h1>
      <p>We received a request to permanently delete your account.</p>
      <p><a href="${link}">Click here to confirm deletion</a></p>
      <p>This link expires in 30 minutes. If you didn't request this, ignore this email — your account is safe.</p>
    `,
  });
}