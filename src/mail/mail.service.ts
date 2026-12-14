import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

/**
 * Sends email through the Gmail API over HTTPS (port 443).
 * SMTP is not used because free Render services block SMTP ports.
 *
 * Needs: GMAIL_SENDER, GMAIL_REFRESH_TOKEN, plus the existing
 * GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET. If any is missing, the message is
 * printed to the server console instead (handy for local testing).
 */
@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);

  constructor(private config: ConfigService) {}

  async send(to: string, subject: string, html: string, text: string) {
    const sender = this.config.get<string>('GMAIL_SENDER');
    const refreshToken = this.config.get<string>('GMAIL_REFRESH_TOKEN');
    const clientId = this.config.get<string>('GOOGLE_CLIENT_ID');
    const clientSecret = this.config.get<string>('GOOGLE_CLIENT_SECRET');

    if (!sender || !refreshToken || !clientId || !clientSecret) {
      this.logger.warn(
        `Email is not configured, so nothing was sent. Message for ${to}:\n${subject}\n${text}`,
      );
      return;
    }

    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: clientId,
        client_secret: clientSecret,
        refresh_token: refreshToken,
        grant_type: 'refresh_token',
      }),
    });
    const tokenBody = (await tokenRes.json()) as {
      access_token?: string;
      error?: string;
      error_description?: string;
    };
    if (!tokenRes.ok || !tokenBody.access_token) {
      throw new Error(
        `Could not get a Gmail access token: ${tokenBody.error ?? tokenRes.status} ${tokenBody.error_description ?? ''}`,
      );
    }

    const mime = [
      `From: PreOrderAni <${sender}>`,
      `To: ${to}`,
      `Subject: =?UTF-8?B?${Buffer.from(subject, 'utf8').toString('base64')}?=`,
      'MIME-Version: 1.0',
      'Content-Type: text/html; charset=UTF-8',
      'Content-Transfer-Encoding: base64',
      '',
      Buffer.from(html, 'utf8').toString('base64'),
    ].join('\r\n');

    const sendRes = await fetch(
      'https://gmail.googleapis.com/gmail/v1/users/me/messages/send',
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${tokenBody.access_token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          raw: Buffer.from(mime, 'utf8').toString('base64url'),
        }),
      },
    );
    if (!sendRes.ok) {
      throw new Error(
        `Gmail API refused the message (${sendRes.status}): ${await sendRes.text()}`,
      );
    }
  }
}
