export interface ActionState {
  ok: boolean;
  error?: string;
  message?: string;
  favorited?: boolean;
}
export const fail = (error: string): ActionState => ({ ok: false, error });
export const done = (message?: string): ActionState => ({ ok: true, message });
