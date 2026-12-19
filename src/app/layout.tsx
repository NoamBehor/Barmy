import type { Metadata, Viewport } from 'next';
import { Frank_Ruhl_Libre, Heebo, Rubik } from 'next/font/google';
import { MotionConfig } from 'framer-motion';
import { AppProvider } from '@/components/providers/AppProvider';
import { AppShell } from '@/components/shell/AppShell';
import './globals.css';

const heebo = Heebo({
  subsets: ['hebrew', 'latin'],
  weight: ['300', '400', '500', '600', '700'],
  variable: '--font-heebo',
});

const frankRuhl = Frank_Ruhl_Libre({
  subsets: ['hebrew', 'latin'],
  weight: ['400', '500', '700'],
  variable: '--font-frank-ruhl',
});

const rubik = Rubik({
  subsets: ['hebrew', 'latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-rubik',
});

export const metadata: Metadata = {
  title: 'Barni',
  description: 'המרחב הרומנטי הפרטי שלנו — פתקים, זיכרונות, שאלה יומית, לבבות ומשחקים.',
  manifest: '/manifest.json',
  openGraph: {
    title: 'Barni',
    siteName: 'Barni',
    description: 'המרחב הרומנטי הפרטי שלנו — פתקים, זיכרונות, שאלה יומית, לבבות ומשחקים.',
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'Barni',
  },
  icons: {
    icon: [
      { url: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
    apple: [{ url: '/icons/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#FDF1F5',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="he"
      dir="rtl"
      data-theme="her"
      suppressHydrationWarning
      className={`${heebo.variable} ${frankRuhl.variable} ${rubik.variable}`}
    >
      <body className="antialiased">
        <MotionConfig reducedMotion="user">
          <AppProvider>
            <AppShell>{children}</AppShell>
          </AppProvider>
        </MotionConfig>
      </body>
    </html>
  );
}
