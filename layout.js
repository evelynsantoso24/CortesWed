import './globals.css';

export const metadata = { title: 'Rencana Nikah', description: 'Vendor dan budget pernikahan' };

export default function RootLayout({ children }) {
  return (
    <html lang="id">
      <body>{children}</body>
    </html>
  );
}
