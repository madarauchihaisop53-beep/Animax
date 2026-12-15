import Link from "next/link";
import { DrawOn } from "@/components/anim";

export function Footer() {
  return (
    <footer className="relative mt-16 border-t border-white/[0.07] bg-black">
      <div className="edge-light" />
      <div className="mx-auto grid w-full max-w-[1800px] gap-10 px-4 py-12 sm:px-6 lg:grid-cols-[2fr_1fr_1fr_1.2fr] lg:px-10">
        <div>
          <div className="flex items-center gap-2.5">
            <DrawOn
              as="span"
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-azure-deep via-azure to-azure-soft"
            >
              <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5">
                <path data-draw d="M4 19 L12 4 L20 19" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
                <path data-draw d="M7.2 14 H16.8" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" />
              </svg>
            </DrawOn>
            <div>
              <div className="display-title text-grad-blue text-[1.75rem] leading-none tracking-[0.06em]">ANIMAX</div>
              <div className="text-[11px] font-semibold uppercase tracking-[0.32em] text-faint">
                Anime, refined
              </div>
            </div>
          </div>
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-muted">
            Stream anime series, seasons and movies in a cinematic, black-first experience.
            Your list and progress stay on your device — no account, no tracking.
          </p>
        </div>

        <FooterColumn
          title="Browse"
          links={[
            { href: "/anime", label: "Series" },
            { href: "/movies", label: "Anime Movies" },
            { href: "/genres", label: "Genres" },
            { href: "/search", label: "Search" },
          ]}
        />

        <FooterColumn
          title="You"
          links={[
            { href: "/watchlist", label: "My List" },
            { href: "/continue-watching", label: "Continue Watching" },
            { href: "/recently-watched", label: "History" },
          ]}
        />

        <div>
          <h3 className="text-[11px] font-bold uppercase tracking-[0.22em] text-white/80">About</h3>
          <p className="mt-4 text-sm leading-relaxed text-muted">
            Built for speed and beauty. All images and metadata belong to their respective
            owners. Playback is powered by MegaPlay.
          </p>
          <p className="mt-3 text-sm text-faint">
            {new Date().getFullYear()} Animax. For personal use.
          </p>
        </div>
      </div>
    </footer>
  );
}

function FooterColumn({
  title,
  links,
}: {
  title: string;
  links: Array<{ href: string; label: string }>;
}) {
  return (
    <div>
      <h3 className="text-[11px] font-bold uppercase tracking-[0.22em] text-white/80">{title}</h3>
      <ul className="mt-4 space-y-2.5">
        {links.map((link) => (
          <li key={link.href}>
            <Link
              href={link.href}
              className="link-slide footer-link text-sm text-muted hover:text-white"
            >
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
