import { auth } from "@clerk/nextjs/server";
import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";

export default async function DashboardPage() {
  const { userId } = await auth();
  if (!userId) redirect("/");

  const [drafts, scheduled, notes] = await Promise.all([
    prisma.captionDraft.count({ where: { userId, status: "DRAFT" } }),
    prisma.captionDraft.count({ where: { userId, status: "SCHEDULED" } }),
    prisma.knowledgeBankNote.count({ where: { userId } }),
  ]);

  return (
    <main className="min-h-screen bg-background p-6">
      <div className="mx-auto max-w-6xl">
        <div className="mb-8">
          <p className="text-sm font-semibold uppercase tracking-normal text-primary">Dashboard</p>
          <h1 className="text-3xl font-bold tracking-normal">Caption workspace</h1>
          <div className="mt-4 flex flex-wrap gap-3">
            <Link className="rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground" href="/profile">
              Practice profile
            </Link>
            <Link className="rounded-md bg-secondary px-4 py-2 text-sm font-semibold text-secondary-foreground" href="/captions">
              Captions
            </Link>
            <Link className="rounded-md bg-secondary px-4 py-2 text-sm font-semibold text-secondary-foreground" href="/knowledge-bank">
              Knowledge bank
            </Link>
          </div>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {[
            ["Drafts", drafts],
            ["Scheduled", scheduled],
            ["Knowledge notes", notes],
          ].map(([label, value]) => (
            <div key={label} className="rounded-lg border bg-card p-5 text-card-foreground">
              <p className="text-sm text-muted-foreground">{label}</p>
              <p className="mt-2 text-3xl font-bold">{value}</p>
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}
