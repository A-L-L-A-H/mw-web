import type { Metadata } from 'next';
import '@moonwitness/ui/styles/tokens.css';
import '@moonwitness/ui/styles.css';
import '@moonwitness/assets/fonts.css';
import './globals.css';

export const metadata: Metadata = {
  title: 'A-L-L-A-H.COM · THE LIVING ATLAS',
  description: 'Multilingual ontology, knowledge, research and community platform.',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="id">
      <body>
        <a className="skip-link" href="#main">Skip to content</a>
        <header>
          <nav aria-label="Primary">
            <ol>
              <li><a href="/id/">Beranda</a></li>
              <li><a href="/id/concepts">Ontologi</a></li>
              <li><a href="/id/documents">Penelitian</a></li>
              <li><a href="/id/onboarding">Komunitas</a></li>
            </ol>
          </nav>
        </header>
        <main id="main">
          {children}
        </main>
        <footer>© A-L-L-A-H.COM</footer>
      </body>
    </html>
  );
}
