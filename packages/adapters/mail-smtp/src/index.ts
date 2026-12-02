import type { MailMessage, MailPort } from '@allah-com/ports';

export interface SmtpGateway {
  send(input: {
    to: string;
    subject: string;
    text: string;
    locale: string;
  }): Promise<string | null>;
}

export function createSmtpMailAdapter(gateway: SmtpGateway): MailPort {
  return {
    capabilities: { html: false, templates: true, bulk: false },
    async send(message: MailMessage) {
      const template = message.templates[0];
      if (!template) throw new Error('mail message requires at least one template');
      const providerMessageId = await gateway.send({
        to: message.to,
        subject: template.subject,
        text: template.text,
        locale: template.locale,
      });
      return { providerMessageId, locale: template.locale };
    },
  };
}
