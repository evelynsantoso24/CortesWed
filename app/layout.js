import './globals.css';
import AuthGate from './AuthGate';
import Nav from './Nav';

export const metadata = { title: 'Rencana Nikah', description: 'Vendor dan budget pernikahan' };

export default function RootLayout({ children }) {
  return (
    <html lang="id">
      <body>
        <AuthGate>
          <Nav />
          {children}
        </AuthGate>
      </body>
    </html>
  );
}
