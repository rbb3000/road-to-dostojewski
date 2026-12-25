"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/", label: "Heute" },
  { href: "/roman", label: "Roman" },
  { href: "/wiederholen", label: "Wiederholen" },
  { href: "/figuren", label: "Figuren" },
  { href: "/fortschritt", label: "Fortschritt" },
];

export function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  return (
    <div className="app">
      <main className="main">{children}</main>
      <nav className="nav" aria-label="Ansichten">
        {LINKS.map((link) => {
          const active = link.href === "/" ? path === "/" : path.startsWith(link.href);
          return (
            <Link
              key={link.href}
              href={link.href}
              className={active ? "nav-link active" : "nav-link"}
              onClick={() => {
                if (link.href === "/") window.dispatchEvent(new Event("today-overview"));
              }}
            >
              {link.label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
