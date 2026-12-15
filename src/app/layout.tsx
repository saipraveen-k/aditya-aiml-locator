import type { Metadata } from 'next';
import { ThemeProvider } from '@/context/ThemeContext';
import './globals.css';

export const metadata: Metadata = {
  title: 'Aditya University • AIML Student Presence & Locator Portal',
  description: 'Agentic AI Student Presence & Locator Portal designed for HOD and Faculty of Department of Artificial Intelligence & Machine Learning, Aditya University.',
  icons: {
    icon: '/favicon.ico',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="light">
      <body className="antialiased min-h-screen selection:bg-aditya-gold selection:text-aditya-navy-950">
        <ThemeProvider>
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
