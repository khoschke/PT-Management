"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { signOut } from "../../actions";

interface NavItem {
  href: string;
  label: string;
}

interface Props {
  items: NavItem[];
  displayName: string;
  role: string;
}

// /admin should only be active on the board itself, not its sub-pages; the
// others match their section including any nested routes.
function isActiveFor(href: string, pathname: string) {
  return href === "/admin" ? pathname === "/admin" : pathname.startsWith(href);
}

function RoleBadge({ role }: { role: string }) {
  return (
    <span className="rounded-full bg-fill px-2 py-0.5 text-xs font-semibold uppercase tracking-wide text-secondary-label">
      {role}
    </span>
  );
}

// Everything in the header to the right of the logo. From lg up that is the
// sideways-scrolling strip of links plus the user block. Below lg the strip
// had only a sliver of room between the logo and Sign out, so on a phone the
// links, name and sign out move behind a menu button instead.
export default function DashboardNav({ items, displayName, role }: Props) {
  const pathname = usePathname();
  // The menu remembers the page it was opened on, so any navigation (a link,
  // the back button) closes it rather than leaving the new page hidden.
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === pathname;

  return (
    <>
      <nav className="no-scrollbar -my-1 hidden min-w-0 flex-1 gap-1 overflow-x-auto py-1 text-sm font-medium lg:flex">
        {items.map((item) => {
          const isActive = isActiveFor(item.href, pathname);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isActive ? "page" : undefined}
              className={`shrink-0 whitespace-nowrap rounded-full px-3 py-1.5 outline-none transition focus-visible:ring-2 focus-visible:ring-foreground focus-visible:ring-offset-2 focus-visible:ring-offset-background ${
                isActive
                  ? "bg-foreground text-white"
                  : "text-secondary-label hover:bg-fill hover:text-foreground"
              }`}
            >
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="hidden shrink-0 items-center gap-4 text-sm text-secondary-label lg:flex">
        <span className="flex items-center gap-1.5">
          <span className="hidden max-w-[12rem] truncate xl:inline">{displayName}</span>
          <RoleBadge role={role} />
        </span>
        <form action={signOut}>
          <button type="submit" className="font-semibold text-foreground underline">
            Sign out
          </button>
        </form>
      </div>

      <button
        type="button"
        onClick={() => setOpenOn(open ? null : pathname)}
        aria-expanded={open}
        aria-controls="dashboard-mobile-menu"
        aria-label={open ? "Close menu" : "Open menu"}
        className="-mr-2 ml-auto flex h-10 w-10 items-center justify-center rounded-full text-foreground outline-none transition hover:bg-fill focus-visible:ring-2 focus-visible:ring-foreground lg:hidden"
      >
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden>
          {open ? (
            <path d="M5 5l10 10M15 5L5 15" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          ) : (
            <path d="M3 6h14M3 10h14M3 14h14" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          )}
        </svg>
      </button>

      {open && (
        <div
          id="dashboard-mobile-menu"
          className="absolute inset-x-0 top-full max-h-[calc(100dvh-4rem)] overflow-y-auto whitespace-normal border-b border-black/5 bg-surface shadow-[0_8px_24px_rgba(0,0,0,0.08)] lg:hidden"
        >
          <nav className="mx-auto flex max-w-7xl flex-col gap-1 px-5 py-3 text-[15px] font-medium sm:px-6">
            {items.map((item) => {
              const isActive = isActiveFor(item.href, pathname);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={isActive ? "page" : undefined}
                  onClick={() => setOpenOn(null)}
                  className={`rounded-xl px-3 py-2.5 outline-none transition focus-visible:ring-2 focus-visible:ring-foreground ${
                    isActive ? "bg-foreground text-white" : "text-foreground hover:bg-fill"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 border-t border-black/5 px-5 py-3.5 text-sm text-secondary-label sm:px-6">
            <span className="flex min-w-0 items-center gap-1.5">
              <span className="truncate">{displayName}</span>
              <RoleBadge role={role} />
            </span>
            <form action={signOut}>
              <button type="submit" className="font-semibold text-foreground underline">
                Sign out
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
