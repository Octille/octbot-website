import type { Metadata, Viewport } from 'next';
import { Caveat, Fredoka, JetBrains_Mono, Nunito } from 'next/font/google';
import { Footer } from '@/components/Footer';
import { Header } from '@/components/Header';
import { site } from '@/config/site';
import './globals.css';

// Downloaded at build time and served from octbot.xyz: visitors never load anything from Google.
const fredoka = Fredoka({ subsets: ['latin'], weight: ['500', '600', '700'], variable: '--font-fredoka' });
const nunito = Nunito({ subsets: ['latin'], weight: ['400', '600', '700', '800'], variable: '--font-nunito' });
const mono = JetBrains_Mono({ subsets: ['latin'], weight: ['500', '700'], variable: '--font-mono' });
const caveat = Caveat({ subsets: ['latin'], weight: ['700'], variable: '--font-caveat' });

const description =
  'OctBot is a whole economy game living in your Discord, with a music player on the side. Jobs, heists, a casino, weekly raids and a Fishdex to fill.';

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: 'OctBot · The economy game for your Discord', template: '%s · OctBot' },
  description,
  openGraph: {
    type: 'website',
    siteName: 'OctBot',
    title: 'OctBot · The economy game for your Discord',
    description,
    url: site.url,
  },
  twitter: { card: 'summary_large_image' },
  // The logo on a round badge (transparent corners); iOS rounds its home-screen icon itself, so that one stays square
  icons: {
    icon: [
      { url: '/img/favicon.svg', type: 'image/svg+xml' },
      { url: '/img/favicon-48.png', sizes: '48x48', type: 'image/png' },
      { url: '/img/favicon-256.png', sizes: '256x256', type: 'image/png' },
    ],
    apple: '/img/apple-icon.png',
  },
};

export const viewport: Viewport = { themeColor: '#0F1024', colorScheme: 'dark' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${fredoka.variable} ${nunito.variable} ${mono.variable} ${caveat.variable}`}>
      <body>
        <a className="skip" href="#main">Skip to content</a>
        <Header />
        <main id="main">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
