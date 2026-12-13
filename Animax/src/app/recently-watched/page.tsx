"use client";

import { PageHeader } from "@/components/ui/PageHeader";
import { RecentlyWatchedView } from "@/components/content/ProgressViews";

export default function RecentlyWatchedPage() {
  return (
    <div className="pb-16">
      <PageHeader title="Recently Watched" subtitle="Your watch history on this device." />
      <div className="mx-auto w-full max-w-[1800px] px-4 sm:px-6 lg:px-10">
        <RecentlyWatchedView />
      </div>
    </div>
  );
}
