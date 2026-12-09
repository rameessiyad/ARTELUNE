"use client";

import { useCallback, useState } from "react";
import { assetsApi } from "@/lib/api/assets";
import { ApiError } from "@/lib/api/client";
import type { Asset } from "@/types/api";

export const MAX_UPLOAD_MB = 10;
const ALLOWED = ["image/png", "image/jpeg", "image/gif", "image/webp"];

/** Client-side pre-check for fast feedback. The server re-validates by file content. */
export function validateImageFile(file: File): string | null {
  if (!ALLOWED.includes(file.type)) return "Unsupported file type. Use PNG, JPEG, GIF or WebP.";
  if (file.size > MAX_UPLOAD_MB * 1024 * 1024) return `File is too large (max ${MAX_UPLOAD_MB} MB).`;
  if (file.size === 0) return "That file is empty.";
  return null;
}

export function useImageUpload(workspaceId: string) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const upload = useCallback(
    async (file: File): Promise<Asset | null> => {
      const invalid = validateImageFile(file);
      if (invalid) {
        setError(invalid);
        return null;
      }
      setBusy(true);
      setError(null);
      try {
        return await assetsApi.upload(workspaceId, file);
      } catch (err) {
        setError(err instanceof ApiError ? err.message : "Upload failed. Please try again.");
        return null;
      } finally {
        setBusy(false);
      }
    },
    [workspaceId],
  );

  return { upload, busy, error, clearError: () => setError(null) };
}