import { PageShell } from "@/components/layout/page-shell";

export default function PokemonDetailLoading() {
  return (
    <PageShell>
      <div className="space-y-6" aria-busy="true" aria-label="Loading Pokémon details">
        <div className="h-9 w-36 animate-pulse rounded bg-muted" />
        <div className="grid gap-8 lg:grid-cols-[320px_1fr]">
          <div className="h-96 animate-pulse rounded-2xl border border-border bg-card" />
          <div className="space-y-6">
            <div className="h-20 animate-pulse rounded-xl border border-border bg-card" />
            <div className="grid gap-3 sm:grid-cols-2">
              {Array.from({ length: 6 }).map((_, index) => (
                <div key={index} className="h-20 animate-pulse rounded-lg border border-border bg-card" />
              ))}
            </div>
          </div>
        </div>
      </div>
    </PageShell>
  );
}
