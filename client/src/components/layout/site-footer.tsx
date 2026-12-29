import Link from "next/link";
import { Logo } from "@/components/layout/logo";
import { navLinks } from "@/lib/content";

export function SiteFooter() {
  return (
    <footer className="border-t border-border">
      <div className="mx-auto grid w-full max-w-6xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr]">
        <div className="max-w-sm">
          <Logo />
          <p className="mt-4 text-sm leading-6 text-muted-foreground">
            BreakRoom is the office game arena for teams who want a shared
            quiz, a room code, and a leaderboard everyone can see.
          </p>
        </div>

        <div>
          <p className="text-sm font-medium">Product</p>
          <ul className="mt-4 space-y-2">
            {navLinks.map((link) => (
              <li key={link.href}>
                <a
                  href={link.href}
                  className="text-sm text-muted-foreground transition-colors hover:text-foreground"
                >
                  {link.label}
                </a>
              </li>
            ))}
            <li>
              <a
                href="#features"
                className="text-sm text-muted-foreground transition-colors hover:text-foreground"
              >
                Features
              </a>
            </li>
          </ul>
        </div>

        <div>
          <p className="text-sm font-medium">Play</p>
          <ul className="mt-4 space-y-2">
            <li>
              <Link
                href="/play"
                className="text-sm text-muted-foreground transition-colors hover:text-foreground"
              >
                Create a room
              </Link>
            </li>
            <li>
              <Link
                href="/play?mode=join"
                className="text-sm text-muted-foreground transition-colors hover:text-foreground"
              >
                Join a game
              </Link>
            </li>
            <li>
              <a
                href="#tournaments"
                className="text-sm text-muted-foreground transition-colors hover:text-foreground"
              >
                Office tournaments
              </a>
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-border">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-2 px-4 py-5 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>© 2026 BreakRoom. The Office Game Arena.</p>
          <p>Play together from the devices you already have.</p>
        </div>
      </div>
    </footer>
  );
}
