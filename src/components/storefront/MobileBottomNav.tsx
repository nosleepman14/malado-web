'use client';

import { Box, Gift, Home, LayoutGrid, User } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

const MOBILE_ITEMS = [
  { href: '/', label: 'Accueil', icon: Home },
  { href: '/boutique', label: 'Boutique', icon: LayoutGrid },
  { href: '/coffret', label: 'Coffrets', icon: Gift },
  { href: '/atelier', label: 'Atelier', icon: Box },
  { href: '/compte', label: 'Compte', icon: User },
];

export function MobileBottomNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Navigation rapide mobile"
      className="md:hidden fixed bottom-0 inset-x-0 z-40 border-t border-[var(--border)] bg-[var(--bg)]/95 backdrop-blur-xl pb-[env(safe-area-inset-bottom)]"
    >
      <div className="grid grid-cols-5 h-[60px]">
        {MOBILE_ITEMS.map((item) => {
          const Icon = item.icon;
          const active =
            item.href === '/'
              ? pathname === '/'
              : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center justify-center gap-1 min-h-[44px] text-[10px] tracking-wide transition-colors ${
                active
                  ? 'text-[var(--gold)] font-semibold'
                  : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
