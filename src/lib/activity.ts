import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";

// D2 — Activity Log & Audit Trail.
// Every meaningful write the client performs is mirrored here so admins can
// audit who did what (actor, action, entity, and any JSON meta).

export type LogMeta = Record<string, Json>;

export async function logActivity(
  actorId: string | null | undefined,
  action: string,
  entityType = "",
  entityId?: string | null,
  meta: LogMeta = {},
): Promise<void> {
  if (!actorId) return;
  try {
    await supabase.from("activity_logs").insert({
      actor_id: actorId,
      action,
      entity_type: entityType,
      entity_id: entityId ?? null,
      meta,
    });
  } catch {
    // Logging must never break the primary action.
  }
}

// Notification helper (enrollment confirmations, quiz availability, grades).
export async function notifyUser(
  userId: string | null | undefined,
  title: string,
  body = "",
  link?: string,
): Promise<void> {
  if (!userId) return;
  try {
    await supabase.from("notifications").insert({
      user_id: userId,
      title,
      body,
      link: link ?? null,
    });
  } catch {
    // Non-fatal.
  }
}

export async function notifyMany(
  userIds: string[],
  title: string,
  body = "",
  link?: string,
): Promise<void> {
  if (userIds.length === 0) return;
  try {
    await supabase
      .from("notifications")
      .insert(userIds.map((user_id) => ({ user_id, title, body, link: link ?? null })));
  } catch {
    // Non-fatal.
  }
}

const STORAGE_BUCKET = "course-files";

export function publicFileUrl(path: string): string {
  const url = supabase.storage.from(STORAGE_BUCKET).getPublicUrl(path).data.publicUrl;
  return url;
}

export async function uploadFile(
  path: string,
  file: File,
): Promise<{ url: string; error: string | null }> {
  const { error } = await supabase.storage.from(STORAGE_BUCKET).upload(path, file, {
    upsert: true,
  });
  if (error) return { url: "", error: error.message };
  return { url: publicFileUrl(path), error: null };
}
