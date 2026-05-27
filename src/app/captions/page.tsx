import { CaptionWorkspace } from "@/components/caption-workspace";

export default function CaptionsPage() {
  return (
    <main className="min-h-screen bg-background p-6">
      <div className="mx-auto max-w-7xl">
        <div className="mb-8">
          <p className="text-sm font-semibold uppercase tracking-normal text-primary">Captions</p>
          <h1 className="text-3xl font-bold tracking-normal">Generate and schedule posts</h1>
          <p className="mt-2 max-w-2xl text-muted-foreground">
            Turn the practice profile and knowledge-bank notes into social captions, then manage
            them as drafts or scheduled posts.
          </p>
        </div>
        <CaptionWorkspace />
      </div>
    </main>
  );
}
