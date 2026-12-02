import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'A-L-L-A-H.COM · THE LIVING ATLAS',
  description: 'Multilingual ontology, knowledge, research and community platform.',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="id" dir="ltr">
      <body>{children}</body>
    </html>
  );
}
