import type { MailMessage, MailPort } from '@allah-com/ports';

export interface ConsoleMailLog {
  readonly to: string;
  readonly subject: string;
  readonly locale: string;
  readonly text: string;
}

export function createConsoleMailAdapter(onMail: (entry: ConsoleMailLog) => void): MailPort {
  return {
    capabilities: { html: false, templates: true, bulk: false },
    async send(message: MailMessage) {
      const template = message.templates[0];
      if (!template) throw new Error('mail message requires at least one template');
      onMail({ to: message.to, subject: template.subject, locale: template.locale, text: template.text });
      return { providerMessageId: null, locale: template.locale };
    },
  };
}
