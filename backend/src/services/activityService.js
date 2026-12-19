import { ActivityLog } from '../models/ActivityLog.js';
import { Notification } from '../models/Notification.js';

export async function logActivity({
  actor,
  action,
  entityType,
  entityId = '',
  summary,
  metadata = {},
}) {
  try {
    await ActivityLog.create({
      actor: actor?._id || null,
      actorName: actor?.name || 'System',
      actorRole: actor?.role || 'system',
      action,
      entityType,
      entityId: String(entityId || ''),
      summary,
      metadata,
    });
  } catch {
    // Do not break primary workflow if audit write fails
  }
}

export async function createNotification({ userId, title, message, type = 'system', link = '' }) {
  if (!userId) return;
  try {
    await Notification.create({
      user: userId,
      title,
      message,
      type,
      link,
    });
  } catch {
    // Non-blocking notification failure
  }
}
