export type SupportedLocale = 'id' | 'en' | 'ar';

export interface LocalizedMailTemplate {
  readonly locale: SupportedLocale;
  readonly subject: string;
  readonly text: string;
}

export interface MailMessage {
  readonly to: string;
  readonly templates: readonly LocalizedMailTemplate[];
}

export interface MailDeliveryResult {
  readonly providerMessageId: string | null;
  readonly locale: SupportedLocale;
}

export interface MailCapabilityProfile {
  readonly html: boolean;
  readonly templates: boolean;
  readonly bulk: boolean;
}

export interface MailPort {
  readonly capabilities: MailCapabilityProfile;
  send(message: MailMessage): Promise<MailDeliveryResult>;
}
