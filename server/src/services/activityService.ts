import { getSupabaseAdmin } from '../config/supabase';

interface ActivityInput {
  actorId: string;
  action: string;
  entityType: 'project' | 'task' | 'subtask' | 'team' | 'profile' | 'auth';
  entityId?: string | null;
  entityTitle?: string | null;
  projectId?: string | null;
  details?: Record<string, unknown>;
}

export async function logActivity(input: ActivityInput): Promise<void> {
  try {
    const supabase = getSupabaseAdmin();
    await supabase.from('activity_logs').insert({
      actor_id: input.actorId,
      action: input.action,
      entity_type: input.entityType,
      entity_id: input.entityId ?? null,
      entity_title: input.entityTitle ?? null,
      project_id: input.projectId ?? null,
      details: input.details ?? {},
    });
  } catch {
    // Non-blocking audit log write
  }
}
