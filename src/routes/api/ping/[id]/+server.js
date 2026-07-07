import { db } from '$lib/server/db/index.js';
import { pings } from '$lib/server/db/schema.js';
import { eq } from 'drizzle-orm';
import { json } from '@sveltejs/kit';
import { deleteNotificationsByPingId } from '$lib/server/notifications.js';
import { broadcastToUser } from '$lib/server/presence.js';

export async function DELETE({ params, locals }) {
    if (!locals.user) {
        return json({ error: 'Not authenticated' }, { status: 401 });
    }

    const [ping] = await db.select().from(pings).where(eq(pings.id, params.id));
    if (!ping) {
        return json({ error: 'Ping not found' }, { status: 404 });
    }
    // only the original sender (who's looking at the pong) can finalize this
    if (ping.senderId !== locals.user.id) {
        return json({ error: 'Not authorized to close this ping' }, { status: 403 });
    }

    const senderDeletedIds = await deleteNotificationsByPingId(ping.senderId, ping.id);
    const receiverDeletedIds = await deleteNotificationsByPingId(ping.receiverId, ping.id);

    await db.delete(pings).where(eq(pings.id, ping.id));

    for (const id of senderDeletedIds) {
        broadcastToUser(ping.senderId, { type: 'notification:deleted', id });
    }
    for (const id of receiverDeletedIds) {
        broadcastToUser(ping.receiverId, { type: 'notification:deleted', id });
    }

    return json({ success: true });
}