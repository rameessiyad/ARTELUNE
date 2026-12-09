"use client";

import { useEffect, useState } from "react";
import { ApiError } from "@/lib/api/client";
import { projectsApi } from "@/lib/api/projects";

/** Inline-editable project name. Saved to the project record (separate from canvas autosave). */
export function ProjectTitle({ projectId, initial }: { projectId: string; initial: string }) {
  const [saved, setSaved] = useState(initial);
  const [value, setValue] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => setValue(saved), [saved]);

  async function commit() {
    const name = value.trim();
    if (!name || name === saved) return setValue(saved);
    try {
      await projectsApi.update(projectId, { name });
      setSaved(name);
      setError(null);
    } catch (err) {
      setValue(saved);
      setError(err instanceof ApiError ? err.message : "Couldn't rename");
      setTimeout(() => setError(null), 4000);
    }
  }
  return (
    <div className="relative min-w-0">
      <input
        aria-label="Design name"
        value={value}
        maxLength={120}
        onChange={(e) => setValue(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => { if (e.key === "Enter") (e.target as HTMLInputElement).blur(); if (e.key === "Escape") { setValue(saved); (e.target as HTMLInputElement).blur(); } }}
        className="h-8 w-40 max-w-full rounded-md border border-transparent bg-transparent px-2 text-sm font-medium transition-colors hover:border-border focus:border-primary focus:bg-background focus:outline-none focus:ring-2 focus:ring-primary/25 sm:w-56"
      />
      {error && <p role="alert" className="absolute left-2 top-full mt-1 whitespace-nowrap rounded bg-danger-soft px-2 py-1 text-xs text-danger">{error}</p>}
    </div>
  );
}