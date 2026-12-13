"use client";

/**
 * "More in this series" — Anikoto stores each season/franchise entry as its
 * own catalog row, so this panel scans pooled recent-anime pages for sibling
 * entries (same franchise base title) and links between them. Deep scanning
 * is on demand (the API has no search endpoint), with honest coverage text.
 */

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { apiGet } from "@/lib/client-api";
import type { AnikotoListResult, AnikotoRow } from "@/lib/anikoto";
import { parseSeason, sameFamily, type SeasonInfo } from "@/lib/seasons";

const PAGE_SIZE = 24;

/** Fetch catalog pages in small parallel batches (rate-limit friendly). */
async function fetchPages(
  fromPage: number,
  toPage: number,
  onPage: (page: number, rows: AnikotoRow[], totalPages?: number) => void,
): Promise<void> {
  const CONCURRENCY = 6;
  for (let start = fromPage; start <= toPage; start += CONCURRENCY) {
    const batch: number[] = [];
    for (let p = start; p <= Math.min(start + CONCURRENCY - 1, toPage); p++) batch.push(p);
    const results = await Promise.all(
      batch.map((p) =>
        apiGet<AnikotoListResult>("recent-anime", { page: p, per_page: PAGE_SIZE }),
      ),
    );
    results.forEach((data, i) => onPage(batch[i], data.data, data.pagination?.total_pages));
  }
}

const INITIAL_PAGES = 18;
const MAX_PAGES = 48;
const STEP = 12;

interface Sibling {
  id: number;
  title: string;
  year?: string;
  seasonLabel: string | null;
}

export function FranchisePanel({
  seriesId,
  baseKey,
  baseTitle,
}: {
  seriesId: number;
  baseKey: string;
  baseTitle: string;
}) {
  const [siblings, setSiblings] = useState<Sibling[]>([]);
  const [pagesLoaded, setPagesLoaded] = useState(0);
  const [maxPages, setMaxPages] = useState(INITIAL_PAGES);
  const [loading, setLoading] = useState(true);
  const reqId = useRef(0);
  const seen = useRef(new Set<number>());

  const scan = useCallback(
    async (fromPage: number, toPage: number) => {
      const id = ++reqId.current;
      setLoading(true);
      const found: Sibling[] = [];
      const runSeen = new Set<number>();
      try {
        await fetchPages(fromPage, toPage, (p, rows, totalPages) => {
          if (id !== reqId.current) return;
          for (const row of rows) {
            if (seen.current.has(row.id) || runSeen.has(row.id)) continue;
            runSeen.add(row.id);
            const info = parseSeason(row.title, row.alternative);
            if (row.id !== seriesId && sameFamily(info.baseKey, baseKey)) {
              found.push({
                id: row.id,
                title: row.title,
                year: row.year ? String(row.year) : undefined,
                seasonLabel: info.seasonLabel,
              });
            }
          }
          setPagesLoaded(p);
          if (totalPages) setMaxPages((m) => Math.min(Math.max(m, toPage), totalPages, MAX_PAGES));
          if (found.length > 0) setSiblings((prev) => [...prev, ...found.splice(0)]);
        });
        if (id !== reqId.current) return;
        for (const rid of runSeen) seen.current.add(rid);
      } catch {
        // silent — the panel is a bonus, never block the page
      } finally {
        if (id === reqId.current) setLoading(false);
      }
    },
    [baseKey, seriesId],
  );

  useEffect(() => {
    seen.current.add(seriesId);
    void scan(1, INITIAL_PAGES);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const canDeepen = pagesLoaded < maxPages && pagesLoaded < MAX_PAGES;

  if (siblings.length === 0 && !loading && !canDeepen) return null;

  return (
    <section className="mt-6" aria-label="More in this series">
      {siblings.length > 0 && (
        <>
          <h2 className="mb-3 text-lg font-bold text-white">
            More from <span className="text-accent">{baseTitle}</span>
          </h2>
          <div className="flex flex-wrap gap-2">
            {siblings.map((sib) => (
              <Link
                key={sib.id}
                href={`/series/${sib.id}`}
                data-tv-focus
                className="glass flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold text-zinc-100 transition-colors hover:bg-white/16"
              >
                <span>{sib.title}</span>
                {sib.seasonLabel && (
                  <span className="rounded-full bg-accent/15 px-2 py-0.5 text-[11px] font-bold text-accent">
                    {sib.seasonLabel}
                  </span>
                )}
                {sib.year && <span className="text-xs text-zinc-400">{sib.year}</span>}
              </Link>
            ))}
          </div>
        </>
      )}
      {(loading || canDeepen) && (
        <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-zinc-500">
          <span>
            {loading
              ? "Looking for more seasons…"
              : `Scanned ${pagesLoaded * PAGE_SIZE} of ~9,900 catalog titles.`}
          </span>
          {!loading && canDeepen && (
            <button
              data-tv-focus
              onClick={() => void scan(pagesLoaded + 1, pagesLoaded + STEP)}
              className="rounded-full border border-white/12 px-4 py-1.5 font-semibold text-zinc-300 transition-colors hover:bg-white/8"
            >
              Search deeper
            </button>
          )}
        </div>
      )}
    </section>
  );
}
