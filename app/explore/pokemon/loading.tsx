import { PageShell } from "@/components/layout/page-shell";

export default function PokemonLoading() {
  return (
    <PageShell>
      <div className="space-y-6" aria-busy="true" aria-label="Loading Pokédex">
        <div className="space-y-2">
          <div className="h-4 w-20 animate-pulse rounded bg-muted" />
          <div className="h-9 w-40 animate-pulse rounded bg-muted" />
          <div className="h-5 w-80 max-w-full animate-pulse rounded bg-muted" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, index) => (
            <div key={index} className="h-56 animate-pulse rounded-xl border border-border bg-card" />
          ))}
        </div>
      </div>
    </PageShell>
  );
}
