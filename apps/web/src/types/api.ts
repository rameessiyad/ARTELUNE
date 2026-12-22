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
export type AssetFileType = "png" | "jpg" | "webp" | "svg";
export type AssetSort = "newest" | "oldest" | "name" | "size";

export interface Asset {
  id: string;
  workspace_id: string;
  folder_id: string | null;
  name: string;
  original_filename: string;
  file_type: AssetFileType | "gif"; // "gif" only exists for pre-Phase-4 uploads
  mime_type: string;
  file_size: number;
  asset_url: string;
  width: number | null;
  height: number | null;
  is_favorite: boolean;
  uploaded_by: string;
  created_at: string;
  updated_at: string;
}

export interface AssetList {
  items: Asset[];
  total: number;
}

export interface AssetFolder {
  id: string;
  workspace_id: string;
  name: string;
  parent_folder_id: string | null;
  created_by: string;
  created_at: string;
  updated_at: string;
  asset_count: number;
}

export type TemplateCategory =
  | "social_post" | "instagram_story" | "youtube_thumbnail" | "poster" | "presentation"
  | "logo" | "business_card" | "banner" | "invitation" | "custom";
export type TemplateSort = "newest" | "oldest" | "name" | "popular";

export interface Template {
  id: string;
  name: string;
  slug: string;
  description: string;
  category: TemplateCategory;
  category_label: string;
  thumbnail_url: string | null;
  canvas_width: number;
  canvas_height: number;
  is_favorite: boolean;
  created_at: string;
}

export interface TemplateList {
  items: Template[];
  total: number;
}

export interface TemplateCategoryInfo {
  category: TemplateCategory;
  label: string;
  count: number;
}

export interface TemplateUseResult {
  project: Project;
  design: DesignDocument;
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

/* ---- Presentations ---------------------------------------------------------- */
export interface Slide {
  id: string;
  layout: string;
  canvas_json: CanvasJson;
  background_color: string;
  notes: string;
  is_hidden: boolean;
}

export interface Presentation {
  id: string;
  project_id: string;
  workspace_id: string;
  slide_width: number;
  slide_height: number;
  version: number;
  slides: Slide[];
  created_at: string;
  updated_at: string;
}

/** `canvas_json` is omitted for slides whose content hasn't changed since the last save. */
export interface SlideSave extends Omit<Slide, "canvas_json"> {
  canvas_json?: CanvasJson;
}

export interface PresentationSavePayload {
  base_version: number;
  slide_width: number;
  slide_height: number;
  slides: SlideSave[];
}
