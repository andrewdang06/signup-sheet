export async function logActivity(
  supabase: any,
  {
    organizationId,
    locationId,
    actorUserId,
    action,
    entityType,
    entityId,
    message,
    metadata,
  }: {
    organizationId: string;
    locationId?: string | null;
    actorUserId?: string | null;
    action: string;
    entityType: string;
    entityId?: string | null;
    message: string;
    metadata?: Record<string, unknown>;
  },
) {
  await supabase.from("activity_logs").insert({
    organization_id: organizationId,
    location_id: locationId ?? null,
    actor_user_id: actorUserId ?? null,
    action,
    entity_type: entityType,
    entity_id: entityId ?? null,
    message,
    metadata: metadata ?? {},
  });
}
