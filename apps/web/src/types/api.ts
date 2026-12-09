export interface User {
  id: string;
  full_name: string;
  email: string;
  avatar_url: string | null;
  created_at: string;
}

export interface SessionResponse {
  user: User;
  csrf_token: string;
}

export type WorkspaceRole = "owner" | "admin" | "member";

export interface Workspace {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  owner_id: string;
  role: WorkspaceRole;
  created_at: string;
  updated_at: string;
}

export interface WorkspaceMember {
  id: string;
  user_id: string;
  full_name: string;
  email: string;
  avatar_url: string | null;
  role: WorkspaceRole;
  joined_at: string;
}

export type ProjectType = "social_media" | "presentation" | "logo" | "poster" | "custom";
export type ProjectStatus = "active" | "archived";

export interface Project {
  id: string;
  workspace_id: string;
  created_by: string;
  name: string;
  description: string | null;
  project_type: ProjectType;
  thumbnail_url: string | null;
  status: ProjectStatus;
  created_at: string;
  updated_at: string;
}

export interface ProjectList {
  items: Project[];
  total: number;
}
export interface Asset {
  id: string;
  workspace_id: string;
  filename: string;
  content_type: string;
  size_bytes: number;
  url: string;
  created_at: string;
}

/** Fabric.js serialization; images are referenced by URL, never embedded. */
export interface CanvasJson {
  version?: string;
  objects: Record<string, unknown>[];
}

export interface DesignDocument {
  id: string;
  project_id: string;
  workspace_id: string;
  canvas_width: number;
  canvas_height: number;
  background_color: string;
  canvas_json: CanvasJson;
  version: number;
  created_at: string;
  updated_at: string;
}

export interface DesignSavePayload {
  base_version: number;
  canvas_json: CanvasJson;
  canvas_width: number;
  canvas_height: number;
  background_color: string;
}
