import Link from "next/link";
import { SignedIn, SignedOut, SignInButton, UserButton } from "@clerk/nextjs";
import {
  Clipboard,
  BookOpen,
  Sparkles,
  Lock,
  Brain,
  Share2,
  PenTool,
  ArrowRight,
} from "lucide-react";

export default function HomePage() {
  return (
    <main className="min-h-screen bg-background">
      {/* Header */}
      <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-8">
        <span className="text-lg font-bold">CaptionAi</span>
        <div className="flex items-center gap-3">
          <SignedOut>
            <SignInButton>
              <button className="rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">
                Sign in
              </button>
            </SignInButton>
          </SignedOut>
          <SignedIn>
            <Link
              href="/dashboard"
              className="rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground"
            >
              Dashboard
            </Link>
            <UserButton />
          </SignedIn>
        </div>
      </div>

      {/* Hero Section */}
      <section className="mx-auto grid max-w-5xl gap-8 px-6 py-24">
        <div className="max-w-3xl">
          <p className="mb-3 text-sm font-semibold uppercase tracking-normal text-primary">
            Medical and dental social captions
          </p>
          <h1 className="text-5xl font-bold tracking-normal text-foreground">
            Captions that sound like the doctor actually wrote them.
          </h1>
          <p className="mt-5 text-lg leading-8 text-muted-foreground">
            CaptionAi combines practice profiles, voice samples, and everyday clinical notes to
            generate specific, human captions for Instagram and Facebook.
          </p>
          <div className="mt-8 flex gap-4">
            <SignedOut>
              <SignInButton>
                <button className="flex items-center gap-2 rounded-md bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground hover:bg-primary/90">
                  Get Started <ArrowRight size={18} />
                </button>
              </SignInButton>
            </SignedOut>
            <SignedIn>
              <Link
                href="/dashboard"
                className="flex items-center gap-2 rounded-md bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground hover:bg-primary/90"
              >
                Go to Dashboard <ArrowRight size={18} />
              </Link>
            </SignedIn>
          </div>
        </div>
      </section>

      {/* How It Works Section */}
      <section className="border-t border-border bg-muted/30 px-6 py-24">
        <div className="mx-auto max-w-5xl">
          <div className="mb-16 text-center">
            <h2 className="mb-3 text-sm font-semibold uppercase tracking-normal text-primary">
              The Process
            </h2>
            <h3 className="text-4xl font-bold text-foreground">How It Works</h3>
            <p className="mt-4 text-lg text-muted-foreground">
              Three simple steps to turn your clinical voice into social media magic.
            </p>
          </div>

          <div className="grid gap-8 md:grid-cols-3">
            {/* Step 1 */}
            <div className="rounded-lg border border-border bg-background p-8">
              <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10">
                <Clipboard size={24} className="text-primary" />
              </div>
              <div className="mb-2 flex items-center gap-2">
                <span className="text-sm font-semibold text-primary">Step 1</span>
              </div>
              <h4 className="mb-3 text-xl font-bold text-foreground">Connect Your Practice</h4>
              <p className="text-muted-foreground">
                Fill out your practice profile, specialty, location, and target tone. Choose from
                Friendly, Professional, or Fun to match your brand voice.
              </p>
            </div>

            {/* Step 2 */}
            <div className="rounded-lg border border-border bg-background p-8">
              <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10">
                <BookOpen size={24} className="text-primary" />
              </div>
              <div className="mb-2 flex items-center gap-2">
                <span className="text-sm font-semibold text-primary">Step 2</span>
              </div>
              <h4 className="mb-3 text-xl font-bold text-foreground">Feed the Knowledge Bank</h4>
              <p className="text-muted-foreground">
                Drop in daily clinical notes, patient questions, or voice samples. The more context
                you provide, the more specific and authentic your captions become.
              </p>
            </div>

            {/* Step 3 */}
            <div className="rounded-lg border border-border bg-background p-8">
              <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10">
                <Sparkles size={24} className="text-primary" />
              </div>
              <div className="mb-2 flex items-center gap-2">
                <span className="text-sm font-semibold text-primary">Step 3</span>
              </div>
              <h4 className="mb-3 text-xl font-bold text-foreground">Generate & Schedule</h4>
              <p className="text-muted-foreground">
                AI crafts tailored captions ready to copy or post. Edit inline, schedule across
                platforms, or save to your drafts for later.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="px-6 py-24">
        <div className="mx-auto max-w-5xl">
          <div className="mb-16 text-center">
            <h2 className="mb-3 text-sm font-semibold uppercase tracking-normal text-primary">
              Enterprise Grade
            </h2>
            <h3 className="text-4xl font-bold text-foreground">
              Features Engineered for Medical Professionals
            </h3>
            <p className="mt-4 text-lg text-muted-foreground">
              Built with healthcare compliance and clinical precision in mind.
            </p>
          </div>

          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            {/* Feature 1: HIPAA-Conscious Design */}
            <div className="rounded-lg border border-border bg-muted/40 p-6 hover:border-primary/50 hover:bg-muted/60 transition-all">
              <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                <Lock size={20} className="text-primary" />
              </div>
              <h4 className="mb-2 font-bold text-foreground">HIPAA-Conscious Design</h4>
              <p className="text-sm text-muted-foreground">
                Built with data privacy patterns in mind. No patient data leaves your control.
              </p>
            </div>

            {/* Feature 2: Brand Voice Cloning */}
            <div className="rounded-lg border border-border bg-muted/40 p-6 hover:border-primary/50 hover:bg-muted/60 transition-all">
              <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                <Brain size={20} className="text-primary" />
              </div>
              <h4 className="mb-2 font-bold text-foreground">Brand Voice Cloning</h4>
              <p className="text-sm text-muted-foreground">
                Learns your specific clinical vocabulary and communication style.
              </p>
            </div>

            {/* Feature 3: Multi-Channel Export */}
            <div className="rounded-lg border border-border bg-muted/40 p-6 hover:border-primary/50 hover:bg-muted/60 transition-all">
              <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                <Share2 size={20} className="text-primary" />
              </div>
              <h4 className="mb-2 font-bold text-foreground">Multi-Channel Export</h4>
              <p className="text-sm text-muted-foreground">
                Formatted perfectly for Instagram, Facebook, and LinkedIn.
              </p>
            </div>

            {/* Feature 4: Smart Draft Editor */}
            <div className="rounded-lg border border-border bg-muted/40 p-6 hover:border-primary/50 hover:bg-muted/60 transition-all">
              <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                <PenTool size={20} className="text-primary" />
              </div>
              <h4 className="mb-2 font-bold text-foreground">Smart Draft Editor</h4>
              <p className="text-sm text-muted-foreground">
                Fine-tune, copy to clipboard, or schedule captions in one click.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border bg-muted/30 px-6 py-8">
        <div className="mx-auto flex max-w-5xl items-center justify-between">
          <p className="text-sm text-foreground">
            © 2026 CaptionAI. All rights reserved.
          </p>
          <p className="text-sm text-muted-foreground">
            Designed &amp; Engineered with{" "}
            <span className="text-red-500">♥</span> by Sukanshi Garg
          </p>
        </div>
      </footer>
    </main>
  );
}
