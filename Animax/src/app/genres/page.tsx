import { PageHeader } from "@/components/ui/PageHeader";
import { GenreBrowser } from "@/components/content/GenreBrowser";

export default function GenresPage() {
  return (
    <div className="pb-16">
      <PageHeader title="Genres" subtitle="Browse anime series and movies by genre." />
      <div className="mx-auto w-full max-w-[1800px] px-4 sm:px-6 lg:px-10">
        <GenreBrowser />
      </div>
    </div>
  );
}
