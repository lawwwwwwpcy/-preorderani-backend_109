import { ConfigService } from '@nestjs/config';

/**
 * Returns the JWT signing secret from the environment.
 * The app refuses to start without a strong secret, so tokens are never
 * signed with a guessable fallback value.
 */
export function requireJwtSecret(config: ConfigService): string {
  const secret = config.get<string>('JWT_SECRET');
  if (!secret || secret.length < 16) {
    throw new Error(
      'JWT_SECRET is missing or too short (use at least 16 characters). Set it in your .env file.',
    );
  }
  return secret;
}
