import { db } from '$lib/server/db/index.js';
import { pings } from '$lib/server/db/schema.js';
import { eq } from 'drizzle-orm';
import { json } from '@sveltejs/kit';
import { createNotification, deleteNotificationsByPingId } from '$lib/server/notifications.js';

const MAX_PONG_LENGTH = 240;

export async function POST({ request, locals }) {
    if (!locals.user) {
        return json({ error: 'Not authenticated' }, { status: 401 });
    }

    const { pingId, message } = await request.json();
    if (!pingId) {
        return json({ error: 'pingId is required' }, { status: 400 });
    }

    const trimmed = message?.trim() || null;
    if (trimmed && trimmed.length > MAX_PONG_LENGTH) {
        return json({ error: `Message too long (max ${MAX_PONG_LENGTH} characters)` }, { status: 400 });
    }

    const [ping] = await db.select().from(pings).where(eq(pings.id, pingId));
    if (!ping) {
        return json({ error: 'Ping not found' }, { status: 404 });
    }
    if (ping.receiverId !== locals.user.id) {
        return json({ error: 'This ping is not yours to answer' }, { status: 403 });
    }
    if (ping.status === 'ponged') {
        return json({ error: 'This ping has already been ponged' }, { status: 409 });
    }

    await db
        .update(pings)
        .set({ status: 'ponged', pongMessage: trimmed, pongedAt: new Date() })
        .where(eq(pings.id, pingId));

    // the original ping notification on the receiver's (our) side is resolved now
    await deleteNotificationsByPingId(locals.user.id, pingId);

    await createNotification(
        ping.senderId,
        'pong',
        `@${locals.user.username} ponged you back`,
        trimmed,
        { pingId },
        locals.user.id
    );

    return json({ success: true });
}