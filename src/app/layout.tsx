import type { Metadata } from 'next';
import { ThemeProvider } from '@/context/ThemeContext';
import { InstitutionalDataProvider } from '@/context/InstitutionalDataContext';
import './globals.css';

export const metadata: Metadata = {
  title: 'Aditya University • AIML Institutional Intelligence Platform',
  description:
    'Department of Artificial Intelligence & Machine Learning Institutional Intelligence Platform — Student Locator, Staff Locator, Intensive Care Proctoring (ICP), Attendance Intelligence & Directory.',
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
          <InstitutionalDataProvider>{children}</InstitutionalDataProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
