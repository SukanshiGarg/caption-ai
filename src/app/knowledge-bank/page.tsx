import { KnowledgeBankPanel } from "@/components/knowledge-bank-panel";

export default function KnowledgeBankPage() {
  return (
    <main className="min-h-screen bg-background p-6">
      <div className="mx-auto max-w-6xl">
        <div className="mb-8">
          <p className="text-sm font-semibold uppercase tracking-normal text-primary">
            Knowledge bank
          </p>
          <h1 className="text-3xl font-bold tracking-normal">Practice memory</h1>
          <p className="mt-2 max-w-2xl text-muted-foreground">
            Save the everyday details that make generated captions sound specific and real.
          </p>
        </div>
        <KnowledgeBankPanel />
      </div>
    </main>
  );
}
