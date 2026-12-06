"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

type NavigationLink = { href: string; label: string };

export function PrimaryNav({
  label,
  links,
}: {
  label: string;
  links: readonly NavigationLink[];
}) {
  const pathname = usePathname();

  return (
    <nav className="primary-nav" aria-label={label}>
      <ul>
        {links.map(({ href, label: linkLabel }) => (
          <li key={href}>
            <Link
              href={href}
              aria-current={
                pathname === href
                  ? "page"
                  : pathname.startsWith(href + "/")
                    ? "location"
                    : undefined
              }
            >
              {linkLabel}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
