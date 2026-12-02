import type { MailPort, PersistencePort } from '@allah-com/ports';
import type { Locale } from '@allah-com/domain';

export interface SignupInput {
  readonly email: string;
  readonly locale: Locale;
  readonly publicId: string;
}

export interface AuthServicePorts {
  readonly persistence: PersistencePort;
  readonly mail: MailPort;
}

export class AuthService {
  constructor(private readonly ports: AuthServicePorts) {}

  async sendVerification(input: SignupInput): Promise<void> {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email)) throw new Error('invalid email');
    if (!input.publicId) throw new Error('public ID required');
    await this.ports.mail.send({
      to: input.email,
      templates: [{
        locale: input.locale,
        subject: input.locale === 'id' ? 'Verifikasi akun' : 'Verify your account',
        text: input.locale === 'id' ? 'Silakan verifikasi akun Anda.' : 'Please verify your account.',
      }],
    });
  }
}
