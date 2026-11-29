import type { Metadata } from 'next';
import { Plus_Jakarta_Sans, JetBrains_Mono } from 'next/font/google';
import './globals.css';

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  variable: '--font-sans',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'AnimasiKu — AI Voice-to-Motion Video Generator (1080x1920)',
  description:
    'Generate vertical 1080x1920 3D motion & motion graphic videos up to 60 FPS directly in your browser from voice recordings, audio files, or narrated videos.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${plusJakarta.variable} ${jetbrainsMono.variable}`}>
      <body className="font-sans antialiased selection:bg-blue-500/30 selection:text-white">
        {children}
      </body>
    </html>
  );
}

