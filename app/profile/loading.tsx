import { PageShell } from "@/components/layout/page-shell";

export default function ProfileLoading() {
  return (
    <PageShell narrow>
      <div className="space-y-6" aria-busy="true" aria-label="Loading profile">
        <div className="space-y-2">
          <div className="h-4 w-20 animate-pulse rounded bg-muted" />
          <div className="h-9 w-48 animate-pulse rounded bg-muted" />
          <div className="h-5 w-72 animate-pulse rounded bg-muted" />
        </div>
        <div className="h-44 animate-pulse rounded-xl border border-border bg-card" />
        <div className="h-56 animate-pulse rounded-xl border border-border bg-card" />
      </div>
    </PageShell>
  );
}
