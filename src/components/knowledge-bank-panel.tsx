"use client";

import { useEffect, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";

type Note = {
  id: string;
  content: string;
  createdAt: string;
};

export function KnowledgeBankPanel() {
  const [notes, setNotes] = useState<Note[]>([]);
  const [content, setContent] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    let active = true;

    async function loadNotes() {
      setError("");
      setIsLoading(true);

      try {
        const response = await fetch("/api/knowledge-bank");
        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.error || "Unable to load notes");
        }

        if (active) setNotes(data.notes);
      } catch (requestError) {
        if (active) {
          setError(requestError instanceof Error ? requestError.message : "Unable to load notes");
        }
      } finally {
        if (active) setIsLoading(false);
      }
    }

    void loadNotes();

    return () => {
      active = false;
    };
  }, []);

  function saveNote() {
    const trimmed = content.trim();
    if (!trimmed) return;

    startTransition(async () => {
      setError("");

      try {
        const response = await fetch("/api/knowledge-bank", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ content: trimmed }),
        });
        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.error || "Unable to save note");
        }

        setNotes((current) => [data.note, ...current]);
        setContent("");
      } catch (requestError) {
        setError(requestError instanceof Error ? requestError.message : "Unable to save note");
      }
    });
  }

  function deleteNote(id: string) {
    startTransition(async () => {
      setError("");

      try {
        const response = await fetch(`/api/knowledge-bank/${id}`, {
          method: "DELETE",
        });
        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.error || "Unable to delete note");
        }

        setNotes((current) => current.filter((note) => note.id !== id));
      } catch (requestError) {
        setError(requestError instanceof Error ? requestError.message : "Unable to delete note");
      }
    });
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
      <Card>
        <CardHeader>
          <CardTitle>Quick note</CardTitle>
          <CardDescription>Drop raw practice context as soon as it happens.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <Textarea
            value={content}
            onChange={(event) => setContent(event.target.value)}
            placeholder="Patient asked if whitening will make their teeth sensitive before a wedding..."
          />
          <div className="flex items-center gap-3">
            <Button type="button" disabled={!content.trim() || isPending} onClick={saveNote}>
              {isPending ? "Saving..." : "Save note"}
            </Button>
            {error ? <p className="text-sm text-destructive">{error}</p> : null}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Timeline</CardTitle>
          <CardDescription>Recent notes are used as generation context.</CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-3">
              <div className="h-20 animate-pulse rounded-md bg-muted" />
              <div className="h-20 animate-pulse rounded-md bg-muted" />
            </div>
          ) : notes.length === 0 ? (
            <div className="rounded-md border border-dashed p-8 text-center text-sm text-muted-foreground">
              No notes yet.
            </div>
          ) : (
            <div className="space-y-3">
              {notes.map((note) => (
                <article key={note.id} className="rounded-md border p-4">
                  <div className="mb-2 flex items-center justify-between gap-3">
                    <time className="text-xs text-muted-foreground">
                      {new Intl.DateTimeFormat(undefined, {
                        month: "short",
                        day: "numeric",
                        hour: "numeric",
                        minute: "2-digit",
                      }).format(new Date(note.createdAt))}
                    </time>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      disabled={isPending}
                      onClick={() => deleteNote(note.id)}
                    >
                      Delete
                    </Button>
                  </div>
                  <p className="whitespace-pre-wrap text-sm leading-6">{note.content}</p>
                </article>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
