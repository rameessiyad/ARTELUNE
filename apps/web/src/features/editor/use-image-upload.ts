"use client";

import { useCallback, useState } from "react";
import { validateAssetFile } from "@/features/assets/validation";
import { assetsApi } from "@/lib/api/assets";
import { ApiError } from "@/lib/api/client";
import type { Asset } from "@/types/api";

/** One-off upload used by "Replace image" in the properties panel (uploads into the workspace library). */
export function useImageUpload(workspaceId: string) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const upload = useCallback(
    async (file: File): Promise<Asset | null> => {
      const invalid = validateAssetFile(file);
      if (invalid) { setError(invalid); return null; }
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

  return { upload, busy, error };
}
