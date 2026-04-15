import nodemailer from 'nodemailer';
import { sanitizeInput } from '@/lib/api-helpers';
import { getRequiredEnv, hasRequiredEnv } from '@/lib/env';

type ReplyKind = 'contact' | 'report';

const EMAIL_REGEX = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*\.[a-zA-Z]{2,}$/;

interface SendAdminReplyParams {
  readonly to: string;
  readonly subject: string;
  readonly message: string;
  readonly kind: ReplyKind;
}

const FROM_NAME = process.env.EMAIL_FROM_NAME ?? 'Anti Pepins';
const FROM_EMAIL = process.env.EMAIL_FROM ?? '';

const transporter = nodemailer.createTransport({
  host: process.env.EMAIL_HOST,
  port: Number.parseInt(process.env.EMAIL_PORT ?? '587', 10),
  secure: process.env.EMAIL_SECURE === 'true',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
  pool: true,
  maxConnections: 3,
  maxMessages: 50,
});

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function sanitizeReplyBody(value: string): string {
  return value
    .replaceAll('\r\n', '\n')
    .replaceAll(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '')
    .split('\n')
    .map((line) => line.trimEnd())
    .join('\n')
    .trim();
}

function buildHtmlMessage(message: string, kind: ReplyKind): string {
  const intro = kind === 'contact'
    ? 'Suite à votre message envoyé via notre formulaire de contact, voici notre réponse :'
    : 'Suite à votre signalement, voici notre réponse :';

  const safeParagraphs = sanitizeReplyBody(message)
    .split('\n')
    .filter(Boolean)
    .map((line) => `<p style="margin:0 0 12px;color:#334155;line-height:1.7;">${escapeHtml(line)}</p>`)
    .join('');

  return `<!DOCTYPE html>
<html lang="fr">
  <body style="margin:0;padding:24px;background:#f8fafc;font-family:Arial,sans-serif;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" style="max-width:640px;background:#ffffff;border-radius:18px;padding:32px;">
            <tr>
              <td>
                <p style="margin:0 0 16px;color:#0f172a;font-size:16px;font-weight:700;">Anti Pepins</p>
                <p style="margin:0 0 16px;color:#334155;line-height:1.7;">Bonjour,</p>
                <p style="margin:0 0 20px;color:#334155;line-height:1.7;">${intro}</p>
                <div style="padding:20px;border-radius:14px;background:#f8fafc;border:1px solid #e2e8f0;">
                  ${safeParagraphs}
                </div>
                <p style="margin:24px 0 0;color:#334155;line-height:1.7;">Cordialement,<br>L'équipe Anti Pepins</p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

function buildTextMessage(message: string, kind: ReplyKind): string {
  const intro = kind === 'contact'
    ? 'Suite à votre message envoyé via notre formulaire de contact, voici notre réponse :'
    : 'Suite à votre signalement, voici notre réponse :';

  return [
    'Bonjour,',
    '',
    intro,
    '',
    sanitizeReplyBody(message),
    '',
    'Cordialement,',
    "L'équipe Anti Pepins",
  ].join('\n');
}

export async function sendAdminReply({ to, subject, message, kind }: SendAdminReplyParams): Promise<void> {
  const hasMailConfig = hasRequiredEnv('EMAIL_HOST', 'EMAIL_PORT', 'EMAIL_USER', 'EMAIL_PASS', 'EMAIL_FROM');

  if (!hasMailConfig) {
    throw new Error("La configuration email est incomplète pour envoyer une réponse.");
  }

  getRequiredEnv('EMAIL_HOST');
  getRequiredEnv('EMAIL_PORT');
  getRequiredEnv('EMAIL_USER');
  getRequiredEnv('EMAIL_PASS');
  getRequiredEnv('EMAIL_FROM');

  const normalizedTo = to.replaceAll(/[\r\n]/g, '').trim().toLowerCase();
  const normalizedSubject = sanitizeInput(subject.trim());
  const normalizedMessage = sanitizeReplyBody(message);

  if (!EMAIL_REGEX.test(normalizedTo)) {
    throw new Error('Adresse email destinataire invalide.');
  }

  await transporter.sendMail({
    from: `"${FROM_NAME}" <${FROM_EMAIL}>`,
    to: normalizedTo,
    subject: normalizedSubject,
    text: buildTextMessage(normalizedMessage, kind),
    html: buildHtmlMessage(normalizedMessage, kind),
  });
}