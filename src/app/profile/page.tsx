import { ProfileForm } from "@/components/profile-form";

export default function ProfilePage() {
  return (
    <main className="min-h-screen bg-background p-6">
      <div className="mx-auto max-w-6xl">
        <div className="mb-8">
          <p className="text-sm font-semibold uppercase tracking-normal text-primary">Profile</p>
          <h1 className="text-3xl font-bold tracking-normal">Practice voice setup</h1>
          <p className="mt-2 max-w-2xl text-muted-foreground">
            Capture the facts, topics, and writing style CaptionAi needs to generate captions that
            feel specific to the practice.
          </p>
        </div>
        <ProfileForm />
      </div>
    </main>
  );
}
