/**
 * Email service — sends transactional emails via SMTP.
 * In development, all emails go to Mailpit (localhost:1025, UI at :8025).
 * In production, set SMTP_HOST/SMTP_PORT/SMTP_USER/SMTP_PASS/SMTP_FROM; without
 * SMTP_USER nothing is sent and emailAvailable() is false.
 */
import { createTransport, type Transporter } from 'nodemailer';
import { env } from '../config/env.js';
import { logger } from './logger.js';

let transporter: Transporter | null = null;

export function initEmailTransport(): void {
  // Production has no local relay to fall back on: without credentials there
  // is no way to send, and callers offer the support address instead.
  if (env.NODE_ENV === 'production' && !env.SMTP_USER) {
    logger.warn('Email not configured (SMTP_USER unset) — emails will not be sent');
    return;
  }

  transporter = createTransport({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    secure: env.SMTP_PORT === 465,
    ...(env.SMTP_USER ? { auth: { user: env.SMTP_USER, pass: env.SMTP_PASS } } : {}),
  });

  logger.info({ host: env.SMTP_HOST, port: env.SMTP_PORT }, 'Email transport initialized');
}

export function emailAvailable(): boolean {
  return transporter !== null;
}

export function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

interface SendEmailParams {
  to: string;
  subject: string;
  html: string;
  text?: string;
  replyTo?: string;
}

export async function sendEmail(params: SendEmailParams): Promise<boolean> {
  if (!transporter) {
    logger.warn('Email transport not initialized — skipping email');
    return false;
  }

  try {
    await transporter.sendMail({
      from: `CogniMesh <${env.SMTP_FROM}>`,
      to: params.to,
      subject: params.subject,
      html: params.html,
      text: params.text ?? params.html.replace(/<[^>]*>/g, ''),
      ...(params.replyTo ? { replyTo: params.replyTo } : {}),
    });
    logger.info({ to: params.to, subject: params.subject }, 'Email sent');
    return true;
  } catch (err) {
    logger.warn({ err, to: params.to }, 'Failed to send email');
    return false;
  }
}

// ─── Email templates ─────────────────────────────────────────

export async function sendWelcomeEmail(to: string, displayName: string): Promise<void> {
  await sendEmail({
    to,
    subject: 'Welcome to CogniMesh!',
    html: `
      <div style="font-family: sans-serif; max-width: 480px; margin: 0 auto; padding: 24px;">
        <h1 style="color: #6366f1;">Welcome to CogniMesh!</h1>
        <p>Hi ${displayName},</p>
        <p>Your account has been created. You're ready to start your adaptive learning journey.</p>
        <p><a href="http://localhost:3000/login" style="background: #6366f1; color: white; padding: 12px 24px; border-radius: 8px; text-decoration: none; display: inline-block;">Sign in now</a></p>
        <p style="color: #94a3b8; font-size: 12px;">CogniMesh — Adaptive K-5 Learning</p>
      </div>
    `,
  });
}

export async function sendCoppaConsentEmail(to: string, parentName: string, studentName: string, consentLink: string): Promise<void> {
  await sendEmail({
    to,
    subject: `COPPA Consent Required — ${studentName}'s CogniMesh Account`,
    html: `
      <div style="font-family: sans-serif; max-width: 480px; margin: 0 auto; padding: 24px;">
        <h1 style="color: #6366f1;">Parental Consent Required</h1>
        <p>Hi ${parentName},</p>
        <p>A student account for <strong>${studentName}</strong> has been created on CogniMesh.
           Under COPPA regulations, we need your consent before the account can be activated.</p>
        <p><a href="${consentLink}" style="background: #22c55e; color: white; padding: 12px 24px; border-radius: 8px; text-decoration: none; display: inline-block;">Give Consent</a></p>
        <p style="color: #94a3b8; font-size: 12px;">If you did not request this, you can safely ignore this email.
           The account will not be activated without your consent.</p>
        <p style="color: #94a3b8; font-size: 12px;">CogniMesh — COPPA-compliant, FERPA-ready</p>
      </div>
    `,
  });
}

export async function sendStreakReminderEmail(to: string, displayName: string, streakDays: number): Promise<void> {
  await sendEmail({
    to,
    subject: `Keep your ${streakDays}-day streak alive!`,
    html: `
      <div style="font-family: sans-serif; max-width: 480px; margin: 0 auto; padding: 24px;">
        <h1 style="color: #f59e0b;">Don't break your streak!</h1>
        <p>Hi ${displayName},</p>
        <p>You've been learning for <strong>${streakDays} days</strong> in a row.
           Complete a session today to keep it going!</p>
        <p><a href="http://localhost:3000/subjects" style="background: #6366f1; color: white; padding: 12px 24px; border-radius: 8px; text-decoration: none; display: inline-block;">Start a session</a></p>
        <p style="color: #94a3b8; font-size: 12px;">CogniMesh — Adaptive K-5 Learning</p>
      </div>
    `,
  });
}

export async function sendBadgeEarnedEmail(to: string, displayName: string, badgeName: string): Promise<void> {
  await sendEmail({
    to,
    subject: `Congratulations! You earned the "${badgeName}" badge!`,
    html: `
      <div style="font-family: sans-serif; max-width: 480px; margin: 0 auto; padding: 24px;">
        <h1 style="color: #22c55e;">Badge Earned!</h1>
        <p>Hi ${displayName},</p>
        <p>You just earned the <strong>${badgeName}</strong> badge. Keep up the amazing work!</p>
        <p><a href="http://localhost:3000/awards" style="background: #6366f1; color: white; padding: 12px 24px; border-radius: 8px; text-decoration: none; display: inline-block;">View your badges</a></p>
        <p style="color: #94a3b8; font-size: 12px;">CogniMesh — Adaptive K-5 Learning</p>
      </div>
    `,
  });
}

export async function sendWeeklyDigestEmail(to: string, parentName: string, children: Array<{
  name: string;
  skillsMastered: number;
  sessionsCompleted: number;
  xpEarned: number;
}>): Promise<void> {
  const childRows = children.map((c) => `
    <tr>
      <td style="padding: 8px; border-bottom: 1px solid #e2e8f0;">${c.name}</td>
      <td style="padding: 8px; border-bottom: 1px solid #e2e8f0;">${c.skillsMastered}</td>
      <td style="padding: 8px; border-bottom: 1px solid #e2e8f0;">${c.sessionsCompleted}</td>
      <td style="padding: 8px; border-bottom: 1px solid #e2e8f0;">${c.xpEarned}</td>
    </tr>
  `).join('');

  await sendEmail({
    to,
    subject: 'CogniMesh Weekly Progress Report',
    html: `
      <div style="font-family: sans-serif; max-width: 520px; margin: 0 auto; padding: 24px;">
        <h1 style="color: #6366f1;">Weekly Progress Report</h1>
        <p>Hi ${parentName},</p>
        <p>Here's how your children did this week:</p>
        <table style="width: 100%; border-collapse: collapse; margin: 16px 0;">
          <thead>
            <tr style="background: #f1f5f9;">
              <th style="padding: 8px; text-align: left;">Child</th>
              <th style="padding: 8px; text-align: left;">Skills</th>
              <th style="padding: 8px; text-align: left;">Sessions</th>
              <th style="padding: 8px; text-align: left;">XP</th>
            </tr>
          </thead>
          <tbody>${childRows}</tbody>
        </table>
        <p><a href="http://localhost:3000/progress" style="background: #6366f1; color: white; padding: 12px 24px; border-radius: 8px; text-decoration: none; display: inline-block;">View full progress</a></p>
        <p style="color: #94a3b8; font-size: 12px;">CogniMesh — Adaptive K-5 Learning</p>
      </div>
    `,
  });
}
