import './globals.css';
import AuthGate from './AuthGate';

export const metadata = { title: 'Rencana Nikah', description: 'Vendor dan budget pernikahan' };

export default function RootLayout({ children }) {
  return (
    <html lang="id">
      <body>
        <AuthGate>{children}</AuthGate>
      </body>
    </html>
  );
}
