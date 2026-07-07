import { db } from '$lib/server/db/index.js';
import { notifications } from '$lib/server/db/schema.js';
import { eq, and } from 'drizzle-orm';
import { json } from '@sveltejs/kit';
import { broadcastToUser } from '$lib/server/presence.js';

export async function PATCH({ params, locals }) {
    if (!locals.user) return json({ error: 'Not authenticated' }, { status: 401 });

    await db.update(notifications)
        .set({ read: true })
        .where(and(eq(notifications.id, params.id), eq(notifications.userId, locals.user.id)));

    broadcastToUser(locals.user.id, { type: 'notification:read', id: params.id });

    return json({ success: true });
}

export async function DELETE({ params, locals }) {
    if (!locals.user) return json({ error: 'Not authenticated' }, { status: 401 });

    await db.delete(notifications)
        .where(and(eq(notifications.id, params.id), eq(notifications.userId, locals.user.id)));

    broadcastToUser(locals.user.id, { type: 'notification:deleted', id: params.id });

    return json({ success: true });
}