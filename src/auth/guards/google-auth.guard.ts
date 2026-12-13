import { ExecutionContext, Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

/**
 * Starts the Google login. The optional ?role=farmer|consumer query is passed
 * through Google as the OAuth "state" so we know which role a brand-new user wants.
 */
@Injectable()
export class GoogleAuthGuard extends AuthGuard('google') {
  getAuthenticateOptions(context: ExecutionContext) {
    const req = context
      .switchToHttp()
      .getRequest<{ query: Record<string, string | undefined> }>();
    const role = req.query.role?.toLowerCase();
    return {
      state: role === 'farmer' || role === 'consumer' ? role : 'consumer',
      prompt: 'select_account',
    };
  }
}
