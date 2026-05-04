'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'

const NAV = [
  { href: '/home',         label: 'Home',     d: 'M3 10.5L12 3l9 7.5M5 9.5V21h14V9.5M10 21v-6h4v6' },
  { href: '/transactions', label: 'History',  d: 'M8 6h13M8 12h13M8 18h13' },
  { href: '/recurring',    label: 'Recurring', d: 'M17 2l4 4-4 4M3 11V9a4 4 0 014-4h14M7 22l-4-4 4-4M21 13v2a4 4 0 01-4 4H3' },
  { href: '/report',       label: 'Report',   d: 'M3 3v18h18M7 14l4-4 4 4 5-6' },
  { href: '/settings',     label: 'Settings', d: 'M12 15a3 3 0 100-6 3 3 0 000 6z' },
]

export function BottomNav() {
  const pathname = usePathname()
  return (
    <nav className="md:hidden fixed bottom-0 inset-x-0 border-t border-border z-40 flex bg-background">
      {NAV.map(({ href, label, d }) => {
        const active = pathname.startsWith(href)
        return (
          <Link key={href} href={href}
            className={`flex-1 flex flex-col items-center justify-center gap-1 py-3 text-[10px] font-medium transition-colors ${
              active ? 'text-od-accent' : 'text-muted-foreground'
            }`}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"
              strokeWidth={active ? 2.2 : 1.75} strokeLinecap="round" strokeLinejoin="round">
              <path d={d} />
            </svg>
            {label}
          </Link>
        )
      })}
    </nav>
  )
}
