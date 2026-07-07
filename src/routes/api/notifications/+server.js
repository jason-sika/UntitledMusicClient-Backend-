import { getNotifications } from '$lib/server/notifications.js';
import { db } from '$lib/server/db/index.js';
import { notifications } from '$lib/server/db/schema.js';
import { eq } from 'drizzle-orm';
import { json } from '@sveltejs/kit';
import { broadcastToUser } from '$lib/server/presence.js';

export async function GET({ locals }) {
    if (!locals.user) return json({ error: 'Not authenticated' }, { status: 401 });
    const list = await getNotifications(locals.user.id);
    return json({ notifications: list });
}

export async function DELETE({ locals }) {
    if (!locals.user) return json({ error: 'Not authenticated' }, { status: 401 });

    await db.delete(notifications).where(eq(notifications.userId, locals.user.id));

    broadcastToUser(locals.user.id, { type: 'notifications:cleared' });

    return json({ success: true });
}