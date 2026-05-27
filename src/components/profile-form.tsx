"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

type PracticeTone = "FRIENDLY" | "PROFESSIONAL" | "FUN";

type PracticeProfile = {
  id: string;
  userId: string;
  practiceName: string;
  specialty: string;
  location: string;
  tone: PracticeTone;
  voiceSample: string;
  contentPillars: string[];
  createdAt: string;
  updatedAt: string;
};

export function ProfileForm() {
  const [practiceName, setPracticeName] = useState("");
  const [specialty, setSpecialty] = useState("");
  const [location, setLocation] = useState("");
  const [tone, setTone] = useState<PracticeTone>("FRIENDLY");
  const [voiceSample, setVoiceSample] = useState("");
  const [contentPillars, setContentPillars] = useState("");

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  // Fetch existing profile on mount
  useEffect(() => {
    async function loadProfile() {
      try {
        setIsLoading(true);
        setError("");

        const response = await fetch("/api/practice");

        if (response.status === 404) {
          // No profile exists yet - this is fine, form will be empty
          setIsLoading(false);
          return;
        }

        if (!response.ok) {
          throw new Error("Failed to load profile");
        }

        const profile: PracticeProfile = await response.json();

        setPracticeName(profile.practiceName);
        setSpecialty(profile.specialty);
        setLocation(profile.location);
        setTone(profile.tone);
        setVoiceSample(profile.voiceSample);
        setContentPillars(profile.contentPillars?.join(", ") || "");
      } catch (err) {
        console.error("Error loading profile:", err);
        setError("Failed to load your profile. Please refresh the page.");
      } finally {
        setIsLoading(false);
      }
    }

    loadProfile();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess(false);

    // Validate required fields
    if (!practiceName.trim()) {
      setError("Practice name is required");
      return;
    }

    if (!specialty.trim()) {
      setError("Specialty is required");
      return;
    }

    if (!location.trim()) {
      setError("Location is required");
      return;
    }

    try {
      setIsSaving(true);

      const response = await fetch("/api/practice", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          practiceName: practiceName.trim(),
          specialty: specialty.trim(),
          location: location.trim(),
          tone,
          voiceSample: voiceSample.trim(),
          contentPillars: contentPillars
            .split(",")
            .map((p) => p.trim())
            .filter((p) => p),
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to save profile");
      }

      setSuccess(true);

      // Clear success message after 3 seconds
      setTimeout(() => setSuccess(false), 3000);
    } catch (err) {
      console.error("Error saving profile:", err);
      setError(err instanceof Error ? err.message : "Failed to save profile");
    } finally {
      setIsSaving(false);
    }
  }

  if (isLoading) {
    return (
      <Card className="w-full max-w-2xl mx-auto">
        <CardHeader>
          <CardTitle>Loading Profile...</CardTitle>
        </CardHeader>
        <CardContent className="h-32 flex items-center justify-center">
          <p className="text-gray-500">Loading your practice profile...</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="w-full max-w-2xl mx-auto">
      <CardHeader>
        <CardTitle>Practice Profile</CardTitle>
        <CardDescription>
          Update your practice information, tone, and voice sample for caption generation
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Error Message */}
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-md text-red-700 text-sm">
              {error}
            </div>
          )}

          {/* Success Message */}
          {success && (
            <div className="p-3 bg-green-50 border border-green-200 rounded-md text-green-700 text-sm">
              ✓ Profile saved successfully
            </div>
          )}

          {/* Practice Name */}
          <div className="space-y-2">
            <label htmlFor="practiceName" className="block text-sm font-medium">
              Practice Name *
            </label>
            <Input
              id="practiceName"
              placeholder="e.g., Smile Dental Studio"
              value={practiceName}
              onChange={(e) => setPracticeName(e.target.value)}
              disabled={isSaving}
            />
          </div>

          {/* Specialty */}
          <div className="space-y-2">
            <label htmlFor="specialty" className="block text-sm font-medium">
              Specialty *
            </label>
            <Input
              id="specialty"
              placeholder="e.g., Cosmetic Dentistry"
              value={specialty}
              onChange={(e) => setSpecialty(e.target.value)}
              disabled={isSaving}
            />
          </div>

          {/* Location */}
          <div className="space-y-2">
            <label htmlFor="location" className="block text-sm font-medium">
              Location *
            </label>
            <Input
              id="location"
              placeholder="e.g., New York, NY"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              disabled={isSaving}
            />
          </div>

          {/* Tone Select */}
          <div className="space-y-2">
            <label htmlFor="tone" className="block text-sm font-medium">
              Tone
            </label>
            <select
              id="tone"
              value={tone}
              onChange={(e) => setTone(e.target.value as PracticeTone)}
              disabled={isSaving}
              className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-50 disabled:cursor-not-allowed"
            >
              <option value="FRIENDLY">Friendly</option>
              <option value="PROFESSIONAL">Professional</option>
              <option value="FUN">Fun</option>
            </select>
          </div>

          {/* Content Pillars */}
          <div className="space-y-2">
            <label htmlFor="contentPillars" className="block text-sm font-medium">
              Content Pillars
            </label>
            <Input
              id="contentPillars"
              placeholder="e.g., Prevention, Cosmetic, Family Care (comma-separated)"
              value={contentPillars}
              onChange={(e) => setContentPillars(e.target.value)}
              disabled={isSaving}
            />
            <p className="text-xs text-gray-500">
              Separate topics with commas for better caption targeting
            </p>
          </div>

          {/* Voice Sample */}
          <div className="space-y-2">
            <label htmlFor="voiceSample" className="block text-sm font-medium">
              Voice Sample
            </label>
            <Textarea
              id="voiceSample"
              placeholder="Write a sample message in your practice's voice. This helps us match the tone and style in generated captions."
              value={voiceSample}
              onChange={(e) => setVoiceSample(e.target.value)}
              disabled={isSaving}
              rows={4}
              className="resize-none"
            />
            <p className="text-xs text-gray-500">
              {voiceSample.length}/500 characters (optional)
            </p>
          </div>

          {/* Submit Button */}
          <Button
            type="submit"
            disabled={isSaving}
            className="w-full"
          >
            {isSaving ? "Saving..." : "Save Profile"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
