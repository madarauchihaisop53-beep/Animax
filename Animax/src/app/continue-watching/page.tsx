"use client";

import { PageHeader } from "@/components/ui/PageHeader";
import { ContinueWatchingView } from "@/components/content/ProgressViews";

export default function ContinueWatchingPage() {
  return (
    <div className="pb-16">
      <PageHeader title="Continue Watching" subtitle="Pick up exactly where you left off." />
      <div className="mx-auto w-full max-w-[1800px] px-4 sm:px-6 lg:px-10">
        <ContinueWatchingView />
      </div>
    </div>
  );
}
