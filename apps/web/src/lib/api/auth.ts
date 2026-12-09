import type { SessionResponse } from "@/types/api";
import { apiClient, setCsrfToken } from "./client";

export interface RegisterInput {
  full_name: string;
  email: string;
  password: string;
  confirm_password: string;
}

const withCsrf = async (p: Promise<SessionResponse>) => {
  const session = await p;
  setCsrfToken(session.csrf_token);
  return session;
};

export const authApi = {
  register: (input: RegisterInput) => withCsrf(apiClient.post("/auth/register", input)),
  login: (input: { email: string; password: string; remember_me: boolean }) => withCsrf(apiClient.post("/auth/login", input)),
  me: () => withCsrf(apiClient.get("/auth/me")),
  logout: async () => {
    await apiClient.post("/auth/logout");
    setCsrfToken(null);
  },
};