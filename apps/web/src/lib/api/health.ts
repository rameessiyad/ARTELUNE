import { apiClient } from "./client";

export interface HealthResponse {
  status: "ok";
  service: string;
  version: string;
  environment: string;
  timestamp: string;
}

export const getHealth = (signal?: AbortSignal) => apiClient.get<HealthResponse>("/health", { signal });