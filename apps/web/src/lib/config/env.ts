/** Central, validated access to public environment variables. */
const DEFAULT_API_BASE_URL = "http://localhost:8000";

export const env = {
  apiBaseUrl: (process.env.NEXT_PUBLIC_API_BASE_URL ?? DEFAULT_API_BASE_URL).replace(/\/+$/, ""),
} as const;

export const API_V1_PREFIX = "/api/v1";
