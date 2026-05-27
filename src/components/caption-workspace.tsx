"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

type CaptionStatus = "DRAFT" | "SCHEDULED";

type CaptionDraft = {
  id: string;
  text: string;
  status: CaptionStatus;
  scheduledFor: string | null;
  postId: string | null;
  createdAt: string;
};

type DraftFilter = "DRAFT" | "SCHEDULED";

export function CaptionWorkspace() {
  const [drafts, setDrafts] = useState<CaptionDraft[]>([]);
  const [topic, setTopic] = useState("");
  const [count, setCount] = useState<1 | 3 | 5 | 10>(3);
  const [activeFilter, setActiveFilter] = useState<DraftFilter>("DRAFT");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isPending, startTransition] = useTransition();

  const filteredDrafts = useMemo(
    () => drafts.filter((draft) => draft.status === activeFilter),
    [activeFilter, drafts],
  );

  const draftCount = drafts.filter((draft) => draft.status === "DRAFT").length;
  const scheduledCount = drafts.filter((draft) => draft.status === "SCHEDULED").length;

  useEffect(() => {
    let active = true;

    async function loadDrafts() {
      setIsLoading(true);
      setError("");

      try {
        const response = await fetch("/api/drafts");
        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.error || "Unable to load drafts");
        }

        if (active) setDrafts(data.drafts);
      } catch (requestError) {
        if (active) {
          setError(requestError instanceof Error ? requestError.message : "Unable to load drafts");
        }
      } finally {
        if (active) setIsLoading(false);
      }
    }

    void loadDrafts();

    return () => {
      active = false;
    };
  }, []);

  function generateCaptions() {
    setError("");
    setSuccess("");

    startTransition(async () => {
      try {
        const response = await fetch("/api/generate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ topic: topic.trim(), count }),
        });
        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.error || "Unable to generate captions");
        }

        setDrafts((current) => [...data.drafts, ...current]);
        setTopic("");
        setActiveFilter("DRAFT");
        setSuccess(`Generated ${data.drafts.length} draft${data.drafts.length === 1 ? "" : "s"}`);
      } catch (requestError) {
        setError(requestError instanceof Error ? requestError.message : "Unable to generate captions");
      }
    });
  }

  function deleteDraft(id: string) {
    setError("");
    setSuccess("");

    startTransition(async () => {
      try {
        const response = await fetch(`/api/drafts/${id}`, { method: "DELETE" });
        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.error || "Unable to delete draft");
        }

        setDrafts((current) => current.filter((draft) => draft.id !== id));
      } catch (requestError) {
        setError(requestError instanceof Error ? requestError.message : "Unable to delete draft");
      }
    });
  }

  function updateDraft(updatedDraft: CaptionDraft) {
    setDrafts((current) => current.map((draft) => (draft.id === updatedDraft.id ? updatedDraft : draft)));
  }

  return (
    <div className="grid gap-4 xl:grid-cols-[380px_minmax(0,1fr)]">
      <Card className="h-fit">
        <CardHeader>
          <CardTitle>Generate captions</CardTitle>
          <CardDescription>
            Uses your practice profile, voice sample, and 10 latest knowledge-bank notes.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <label className="grid gap-2 text-sm font-medium">
            Topic
            <Input
              value={topic}
              onChange={(event) => {
                setSuccess("");
                setTopic(event.target.value);
              }}
              placeholder="June whitening promo, Invisalign question..."
            />
          </label>
          <label className="grid gap-2 text-sm font-medium">
            Variations
            <select
              value={count}
              onChange={(event) => setCount(Number(event.target.value) as 1 | 3 | 5 | 10)}
              className="h-10 rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <option value={1}>1 caption</option>
              <option value={3}>3 captions</option>
              <option value={5}>5 captions</option>
              <option value={10}>10 captions</option>
            </select>
          </label>
          <Button type="button" className="w-full" disabled={isPending} onClick={generateCaptions}>
            {isPending ? "Working..." : "Generate drafts"}
          </Button>
          {error ? <p className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">{error}</p> : null}
          {success ? <p className="rounded-md bg-primary/10 p-3 text-sm font-medium text-primary">{success}</p> : null}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
            <div>
              <CardTitle>Posts</CardTitle>
              <CardDescription>Manage generated drafts and scheduled captions.</CardDescription>
            </div>
            <div className="grid grid-cols-2 rounded-md bg-muted p-1">
              <button
                type="button"
                onClick={() => setActiveFilter("DRAFT")}
                className={`rounded px-3 py-2 text-sm font-semibold ${
                  activeFilter === "DRAFT" ? "bg-background text-foreground shadow-sm" : "text-muted-foreground"
                }`}
              >
                Drafts {draftCount}
              </button>
              <button
                type="button"
                onClick={() => setActiveFilter("SCHEDULED")}
                className={`rounded px-3 py-2 text-sm font-semibold ${
                  activeFilter === "SCHEDULED" ? "bg-background text-foreground shadow-sm" : "text-muted-foreground"
                }`}
              >
                Scheduled {scheduledCount}
              </button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-3">
              <div className="h-40 animate-pulse rounded-md bg-muted" />
              <div className="h-40 animate-pulse rounded-md bg-muted" />
            </div>
          ) : filteredDrafts.length === 0 ? (
            <div className="rounded-md border border-dashed p-10 text-center">
              <p className="font-medium">
                {activeFilter === "DRAFT" ? "No drafts yet" : "No scheduled captions yet"}
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                {activeFilter === "DRAFT"
                  ? "Generate a few captions to start your library."
                  : "Scheduled captions will appear here after Postiz accepts them."}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredDrafts.map((draft) => (
                <CaptionCard
                  key={draft.id}
                  draft={draft}
                  disabled={isPending}
                  onDelete={deleteDraft}
                  onUpdated={updateDraft}
                  onError={setError}
                  onSuccess={setSuccess}
                />
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function CaptionCard({
  draft,
  disabled,
  onDelete,
  onUpdated,
  onError,
  onSuccess,
}: {
  draft: CaptionDraft;
  disabled: boolean;
  onDelete: (id: string) => void;
  onUpdated: (draft: CaptionDraft) => void;
  onError: (message: string) => void;
  onSuccess: (message: string) => void;
}) {
  const [isEditing, setIsEditing] = useState(false);
  const [isScheduling, setIsScheduling] = useState(false);
  const [text, setText] = useState(draft.text);
  const [scheduledFor, setScheduledFor] = useState(getDefaultScheduleValue());
  const [accountId, setAccountId] = useState("");
  const [isCopied, setIsCopied] = useState(false);
  const [isPending, startTransition] = useTransition();

  function copyText() {
    startTransition(async () => {
      try {
        await navigator.clipboard.writeText(draft.text);
        setIsCopied(true);
        onSuccess("Caption copied");
        // Reset "Copied!" button after 2 seconds
        setTimeout(() => setIsCopied(false), 2000);
      } catch {
        onError("Clipboard access was unavailable");
      }
    });
  }

  function saveEdit() {
    const trimmed = text.trim();
    if (!trimmed) {
      onError("Draft text cannot be empty");
      return;
    }

    startTransition(async () => {
      try {
        const response = await fetch(`/api/drafts/${draft.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text: trimmed }),
        });
        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.error || "Unable to update draft");
        }

        onUpdated(data.draft);
        setIsEditing(false);
        onSuccess("Draft updated");
      } catch (requestError) {
        onError(requestError instanceof Error ? requestError.message : "Unable to update draft");
      }
    });
  }

  function scheduleDraft() {
    const scheduleDate = new Date(scheduledFor);

    if (Number.isNaN(scheduleDate.getTime())) {
      onError("Choose a valid date and time");
      return;
    }

    startTransition(async () => {
      try {
        const response = await fetch(`/api/drafts/${draft.id}/schedule`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            scheduledFor: scheduleDate.toISOString(),
            accountId: accountId.trim() || undefined,
          }),
        });
        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.error || "Unable to schedule draft");
        }

        onUpdated(data.draft);
        setIsScheduling(false);
        onSuccess("Draft scheduled");
      } catch (requestError) {
        onError(requestError instanceof Error ? requestError.message : "Unable to schedule draft");
      }
    });
  }

  return (
    <article className="rounded-md border bg-background p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <span className="rounded-full bg-muted px-2.5 py-1 text-xs font-semibold text-muted-foreground">
          {draft.status === "DRAFT" ? "Draft" : "Scheduled"}
        </span>
        <span className="text-xs text-muted-foreground">
          {draft.scheduledFor
            ? `Scheduled ${formatDate(draft.scheduledFor)}`
            : `Created ${formatDate(draft.createdAt)}`}
        </span>
      </div>

      {isEditing ? (
        <div className="space-y-3">
          <Textarea 
            value={text} 
            onChange={(event) => setText(event.target.value)} 
            className="min-h-48 rounded-md border border-blue-300 focus:ring-blue-500"
            placeholder="Edit your caption text here..."
          />
          <div className="flex flex-wrap gap-2">
            <Button 
              type="button" 
              disabled={disabled || isPending} 
              onClick={saveEdit}
              className="bg-blue-600 hover:bg-blue-700"
            >
              {isPending ? "Saving..." : "Save"}
            </Button>
            <Button
              type="button"
              variant="secondary"
              onClick={() => {
                setText(draft.text);
                setIsEditing(false);
              }}
              disabled={disabled || isPending}
            >
              Cancel
            </Button>
          </div>
        </div>
      ) : (
        <p className="whitespace-pre-wrap text-sm leading-6">{draft.text}</p>
      )}

      {draft.postId ? <p className="mt-3 text-xs text-muted-foreground">Postiz post: {draft.postId}</p> : null}

      {isScheduling ? (
        <div className="mt-4 grid gap-3 rounded-md border bg-muted/40 p-3 md:grid-cols-[1fr_1fr_auto]">
          <label className="grid gap-2 text-sm font-medium">
            Date and time
            <Input
              type="datetime-local"
              value={scheduledFor}
              onChange={(event) => setScheduledFor(event.target.value)}
            />
          </label>
          <label className="grid gap-2 text-sm font-medium">
            Postiz account ID
            <Input
              value={accountId}
              onChange={(event) => setAccountId(event.target.value)}
              placeholder="Optional until account picker exists"
            />
          </label>
          <div className="flex items-end gap-2">
            <Button type="button" disabled={disabled || isPending} onClick={scheduleDraft}>
              {isPending ? "Scheduling..." : "Confirm"}
            </Button>
            <Button type="button" variant="secondary" onClick={() => setIsScheduling(false)}>
              Cancel
            </Button>
          </div>
        </div>
      ) : null}

      <div className="mt-4 flex flex-wrap gap-2">
        <Button 
          type="button" 
          variant="secondary" 
          disabled={disabled || isPending} 
          onClick={copyText}
          className={isCopied ? "bg-green-100 text-green-700 hover:bg-green-100" : ""}
        >
          {isCopied ? "✓ Copied!" : "Copy"}
        </Button>
        {draft.status === "DRAFT" ? (
          <>
            {!isEditing && (
              <Button type="button" variant="secondary" onClick={() => setIsEditing(true)}>
                Edit
              </Button>
            )}
            {!isEditing && (
              <Button type="button" variant="secondary" onClick={() => setIsScheduling(true)}>
                Schedule
              </Button>
            )}
          </>
        ) : null}
        <Button type="button" variant="destructive" disabled={disabled || isPending} onClick={() => onDelete(draft.id)}>
          Delete
        </Button>
      </div>
    </article>
  );
}

function getDefaultScheduleValue() {
  const date = new Date(Date.now() + 60 * 60 * 1000);
  date.setMinutes(0, 0, 0);
  return toDateTimeLocalValue(date);
}

function toDateTimeLocalValue(date: Date) {
  const offset = date.getTimezoneOffset();
  const local = new Date(date.getTime() - offset * 60 * 1000);
  return local.toISOString().slice(0, 16);
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(value));
}
