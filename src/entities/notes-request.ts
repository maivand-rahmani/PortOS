/** What one app asks Notes to write. Sent with `openAppWith("notes", { request })`. */
export type NotesExternalRequestDetail = {
  mode?: "create" | "upsert" | "replace";
  id?: string;
  title: string;
  body?: string;
  tags?: string[];
  pinned?: boolean;
  selectAfterWrite?: boolean;
  source?: string;
};
