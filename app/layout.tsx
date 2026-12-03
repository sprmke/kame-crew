import type { Metadata, Viewport } from 'next';
import { Geist_Mono, Plus_Jakarta_Sans } from 'next/font/google';

import AppProvider from '@/app/appProvider';
import { Toaster } from '@/components/ui/sonner';

import '@/app/globals.css';

const plusJakarta = Plus_Jakarta_Sans({
  variable: '--font-plus-jakarta',
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
});

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
});

export const viewport: Viewport = {
  themeColor: '#5925e9',
};

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_APP_URL ||
      (process.env.VERCEL_PROJECT_PRODUCTION_URL
        ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
        : 'http://localhost:3000')
  ),
  title: 'KameCrew | A team of AI companions',
  description:
    'Choose AI companions with their own personalities, instructions, and models. Chat with your whole team in one workspace.',
  applicationName: 'KameCrew',
  category: 'productivity',
  keywords: [
    'AI companions',
    'AI assistants',
    'chat workspace',
    'AI team',
    'productivity',
  ],
  alternates: { canonical: '/' },
  robots: { index: true, follow: true },
  manifest: '/site.webmanifest',
  icons: {
    icon: [
      { url: '/favicon.svg', type: 'image/svg+xml' },
      { url: '/favicon-16x16.png', sizes: '16x16', type: 'image/png' },
      { url: '/favicon-32x32.png', sizes: '32x32', type: 'image/png' },
      { url: '/favicon-48x48.png', sizes: '48x48', type: 'image/png' },
      { url: '/icon-96.png', sizes: '96x96', type: 'image/png' },
      { url: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
    shortcut: '/favicon.ico',
    apple: [
      { url: '/brand/apple-touch-icon-120.png', sizes: '120x120' },
      { url: '/brand/apple-touch-icon-152.png', sizes: '152x152' },
      { url: '/brand/apple-touch-icon-167.png', sizes: '167x167' },
      { url: '/brand/apple-touch-icon-180.png', sizes: '180x180' },
    ],
    other: [
      {
        rel: 'mask-icon',
        url: '/safari-pinned-tab.svg',
        color: '#5925e9',
      },
    ],
  },
  appleWebApp: { title: 'KameCrew', capable: true, statusBarStyle: 'default' },
  openGraph: {
    type: 'website',
    siteName: 'KameCrew',
    locale: 'en_US',
    url: '/',
    title: 'KameCrew | A team of AI companions',
    description:
      'Choose AI companions and chat with your team in one workspace.',
    images: [
      {
        url: '/og-image.png',
        width: 1200,
        height: 630,
        alt: 'KameCrew, a team of AI companions',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'KameCrew | A team of AI companions',
    description:
      'Choose AI companions and chat with your team in one workspace.',
    images: ['/brand/twitter-card.png'],
  },
  other: {
    'msapplication-config': '/browserconfig.xml',
    'msapplication-TileColor': '#5925e9',
  },
};

const themeInitScript = `
(function () {
  try {
    var theme = localStorage.getItem('theme');
    if (theme === 'light') {
      document.documentElement.classList.remove('dark');
    } else {
      document.documentElement.classList.add('dark');
    }
  } catch (e) {
    document.documentElement.classList.add('dark');
  }
})();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning={true}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body
        className={`${plusJakarta.variable} ${geistMono.variable} font-sans antialiased`}
      >
        <AppProvider>{children}</AppProvider>
        <Toaster />
      </body>
    </html>
  );
}
