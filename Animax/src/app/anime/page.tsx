import type { Metadata } from "next";
import { getRecentAnime } from "@/lib/anikoto";
import { PaginatedGrid } from "@/components/content/PaginatedGrid";
import { PageHeader } from "@/components/ui/PageHeader";

export const revalidate = 600;

export const metadata: Metadata = {
  title: "Series",
  description:
    "Browse the full anime catalog — updated daily from Anikoto, playable through MegaPlay.",
};

export default async function AnimePage() {
  const first = await getRecentAnime(1, 24);

  return (
    <div className="pb-12">
      <PageHeader
        title="Series"
        subtitle="The full anime catalog, newest updates first — powered by Anikoto."
      />

      <PaginatedGrid
        initialItems={first.data}
        initialPage={first.pagination?.page ?? 1}
        totalPages={first.pagination?.total_pages}
        emptyMessage="No titles in the catalog yet."
      />
    </div>
  );
}
