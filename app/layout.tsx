import './globals.css';
import { ClerkProvider, SignIn, SignedIn, SignedOut } from '@clerk/nextjs';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Sifter 7 - Task Tracker',
  description: 'A retro task management experience.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const skipAuth = process.env.SKIP_AUTH === 'true';

  // Development Bypass Mode
  if (skipAuth) {
    return (
      <html lang="en">
        <body>
          {children}
        </body>
      </html>
    );
  }

  // Standard Production/Auth Mode
  return (
    <ClerkProvider>
      <html lang="en">
        <body>
          <SignedIn>{children}</SignedIn>
          <SignedOut>
            <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', background: '#ddd' }}>
              <div style={{ padding: '20px', background: 'white', border: '1px solid black', boxShadow: '2px 2px 0 black' }}>
                <h1 style={{ fontFamily: 'Chicago, Impact, sans-serif', textAlign: 'center', marginBottom: '20px' }}>Sifter 7</h1>
                <SignIn routing="hash" />
              </div>
            </div>
          </SignedOut>
        </body>
      </html>
    </ClerkProvider>
  );
}
