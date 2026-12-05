import crypto from 'node:crypto';

import { emailAvailable, escapeHtml, sendEmail } from '../../lib/email.js';
import { logger } from '../../lib/logger.js';
import { AppError } from '../../middleware/error-handler.js';
import type { AuthRepository } from '../auth/auth.repository.js';

export const SUPPORT_EMAIL = 'admin.alokasys@gmail.com';

export type SupportKind = 'feedback' | 'help';

export interface SupportSender {
  userId: string;
  role: string;
  gradeLevel?: string;
}

const KIND_LABEL: Record<SupportKind, string> = { feedback: 'Feedback', help: 'Help request' };

/** Teacher-made, demo and test logins get made-up addresses on this domain that no one reads. */
export function replyAddress(email: string | null | undefined): string | null {
  return email && !email.toLowerCase().endsWith('@cognimesh.local') ? email : null;
}

function emailUnavailable(): AppError {
  return new AppError('EMAIL_UNAVAILABLE', "We couldn't send your message just now.", 503);
}

export class SupportService {
  constructor(private readonly authRepo: AuthRepository) {}

  async contact(userId: string): Promise<{ available: boolean; replyTo: string | null }> {
    const user = await this.authRepo.findUserById(userId);
    return { available: emailAvailable(), replyTo: replyAddress(user?.email) };
  }

  async send(
    sender: SupportSender,
    kind: SupportKind,
    message: string,
    userAgent: string | undefined,
  ): Promise<{ reference: string; copySentTo: string | null }> {
    if (!emailAvailable()) throw emailUnavailable();

    const [user, displayName] = await Promise.all([
      this.authRepo.findUserById(sender.userId),
      this.authRepo.findDisplayNameByUserId(sender.userId),
    ]);
    const replyTo = replyAddress(user?.email);
    const reference = `CM-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    const name = displayName ?? 'a CogniMesh user';
    const account = sender.gradeLevel ? `${sender.role}, grade ${sender.gradeLevel}` : sender.role;

    const details: Array<[string, string]> = [
      ['Reference', reference],
      ['Reply to', replyTo ?? 'No reply address (a teacher-made or demo login)'],
      ['Account', account],
      ['Account id', sender.userId],
      ['Browser', (userAgent ?? 'unknown').slice(0, 300)],
    ];

    const delivered = await sendEmail({
      to: SUPPORT_EMAIL,
      ...(replyTo ? { replyTo } : {}),
      subject: `[CogniMesh ${kind}] ${reference} from ${name}`,
      html: `
        <div style="font-family: sans-serif; max-width: 560px; padding: 24px;">
          <h1 style="font-size: 18px; color: #4338ca;">${KIND_LABEL[kind]} from ${escapeHtml(name)}</h1>
          <div style="white-space: pre-wrap; border-left: 4px solid #6366f1; padding: 8px 12px; background: #f8fafc;">${escapeHtml(message)}</div>
          <table style="margin-top: 16px; font-size: 13px; border-collapse: collapse;">
            ${details.map(([k, v]) => `<tr><td style="padding: 2px 12px 2px 0; color: #4b5563;">${k}</td><td>${escapeHtml(v)}</td></tr>`).join('')}
          </table>
        </div>
      `,
      text: `${KIND_LABEL[kind]} from ${name}\n\n${message}\n\n${details.map(([k, v]) => `${k}: ${v}`).join('\n')}\n`,
    });
    if (!delivered) throw emailUnavailable();

    const thanks = kind === 'help'
      ? "Thanks for writing to CogniMesh. We'll reply to this email address."
      : "Thanks for your feedback. If we have a question about it, we'll reply to this email address.";
    const from = `It was sent from ${displayName ? `${displayName}'s` : 'your'} CogniMesh account:`;
    const footer = `Reference: ${reference}. If you didn't send this, reply to let us know.`;

    const copySent = replyTo !== null && await sendEmail({
      to: replyTo,
      subject: `We got your message (${reference})`,
      html: `
        <div style="font-family: sans-serif; max-width: 480px; margin: 0 auto; padding: 24px;">
          <h1 style="color: #6366f1;">We got your message</h1>
          <p>${thanks}</p>
          <p>${escapeHtml(from)}</p>
          <div style="white-space: pre-wrap; border-left: 4px solid #6366f1; padding: 8px 12px; background: #f8fafc;">${escapeHtml(message)}</div>
          <p style="color: #4b5563; font-size: 13px;">${footer}</p>
        </div>
      `,
      text: `We got your message\n\n${thanks}\n\n${from}\n\n${message}\n\n${footer}\n`,
    });

    logger.info({ reference, userId: sender.userId, kind, copySent }, 'Support message sent');
    return { reference, copySentTo: copySent ? replyTo : null };
  }
}
