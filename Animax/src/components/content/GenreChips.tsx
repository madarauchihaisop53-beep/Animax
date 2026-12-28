import Link from "next/link";
import type { Genre } from "@/lib/genres";

/**
 * Genre discovery chips (server component). Each chip deep-links into the
 * genre browser with the genre preselected. Genres come from the visible
 * catalogue rows (Anikoto `terms_by_type.genre`).
 */
export function GenreChips({ genres }: { genres: Genre[] }) {
  return (
    <section className="px-4 pt-2 pb-4 sm:px-6 lg:px-10">
      <h2 className="text-display mb-3 text-2xl text-white sm:text-3xl">
        <span
          className="mr-3 inline-block h-4 w-[3px] translate-y-[1px] rounded-full bg-accent align-middle"
          aria-hidden
        />
        Explore by Genre
      </h2>
      <div className="flex flex-wrap gap-2">
        {genres.filter((g) => g.id !== 16).slice(0, 10).map((g) => (
          <Link
            key={g.id}
            href={`/genres?genre=${encodeURIComponent(g.name)}`}
            data-tv-focus
            className="glass rounded-full px-4 py-2 text-sm font-semibold text-white/90 hover:bg-white/12 hover:text-white"
          >
            {g.name}
          </Link>
        ))}
        <Link
          href="/genres"
          data-tv-focus
          className="rounded-full border border-accent/35 bg-accent/10 px-4 py-2 text-sm font-semibold text-star hover:bg-accent/20"
        >
          All genres →
        </Link>
      </div>
    </section>
  );
}
