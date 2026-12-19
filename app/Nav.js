'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

const items = [['/', 'Acara'], ['/bandingkan', 'Bandingkan'], ['/budget', 'Budget'], ['/pembayaran', 'Bayar']];

export default function Nav() {
  const path = usePathname();
  const active = (href) =>
    href === '/' ? path === '/' || path.startsWith('/acara') || path.startsWith('/vendor') : path.startsWith(href);
  return (
    <nav className="nav">
      {items.map(([href, label]) => (
        <Link key={href} href={href} className={active(href) ? 'on' : ''}>{label}</Link>
      ))}
    </nav>
  );
}
