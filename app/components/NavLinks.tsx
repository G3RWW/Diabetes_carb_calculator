"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import LogoutButton from "./LogoutButton";

const LINKS = [
  { href: "/", label: "Dienoraštis" },
  { href: "/search", label: "Paieška" },
  { href: "/calendar", label: "Kalendorius" },
  { href: "/settings", label: "Nustatymai" },
];

export default function NavLinks({ isAdmin, diaryDate }: { isAdmin: boolean; diaryDate?: string }) {
  const pathname = usePathname();

  if (diaryDate) {
    // L3: pasirinkta diena ir mygtukai „Kalendorius“, „Nustatymai“, „Atsijungti“.
    return (
      <nav className="nav" aria-label="Pagrindinis meniu">
        <span className="nav-date">{diaryDate}</span>
        <Link href="/calendar" className="btn btn-secondary">Kalendorius</Link>
        <Link href="/settings" className="btn btn-secondary">Nustatymai</Link>
        {isAdmin && <Link href="/admin" className="btn btn-secondary">Administravimas</Link>}
        <LogoutButton className="nav-link" />
      </nav>
    );
  }

  const links = isAdmin ? [...LINKS, { href: "/admin", label: "Administravimas" }] : LINKS;
  return (
    <nav className="nav" aria-label="Pagrindinis meniu">
      {links.map((l) => {
        const active = l.href === "/" ? pathname === "/" : pathname.startsWith(l.href);
        return (
          <Link key={l.href} href={l.href} className={active ? "active" : undefined} aria-current={active ? "page" : undefined}>
            {l.label}
          </Link>
        );
      })}
      <LogoutButton className="nav-link" />
    </nav>
  );
}
