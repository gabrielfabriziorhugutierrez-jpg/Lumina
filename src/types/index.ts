export const ROLE = { user: 1, moderator: 2, admin: 3 } as const;
export const ROLE_LABEL: Record<number, string> = { 1: "Usuario", 2: "Moderador", 3: "Administrador" };

export type DownloadPermission = "public" | "authenticated" | "owner";
export type ImageStatus = "published" | "hidden" | "removed";

export interface Profile {
  id: string;
  username: string;
  display_name: string | null;
  bio: string | null;
  avatar_url: string | null;
  role_id: number;
  is_banned: boolean;
  created_at: string;
  updated_at: string;
}
export interface Category { id: number; name: string; slug: string; description?: string | null }
export interface Tag { id: number; name: string; slug: string }

export interface ImageRow {
  id: string;
  user_id: string;
  category_id: number | null;
  title: string;
  description: string | null;
  storage_path: string;
  preview_path: string;
  width: number;
  height: number;
  size_bytes: number;
  mime_type: string;
  download_permission: DownloadPermission;
  status: ImageStatus;
  views_count: number;
  downloads_count: number;
  favorites_count: number;
  created_at: string;
  updated_at: string;
}
export interface ImageWithRelations extends ImageRow {
  profiles: Pick<Profile, "username" | "display_name" | "avatar_url">;
  categories: Pick<Category, "id" | "name" | "slug"> | null;
  tags: Tag[];
}
export interface Collection {
  id: string;
  user_id: string;
  name: string;
  description: string | null;
  is_public: boolean;
  created_at: string;
}
export interface Paginated<T> { items: T[]; page: number; hasMore: boolean }
export interface Viewer { id: string; role_id: number }
