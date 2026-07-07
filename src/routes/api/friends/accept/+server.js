import { db } from '$lib/server/db/index.js';
import { friendships } from '$lib/server/db/schema.js';
import { eq, and } from 'drizzle-orm';
import { json } from '@sveltejs/kit';
import { deleteNotificationByFriendship } from '$lib/server/notifications.js';

export async function POST({ request, locals }) {
    if (!locals.user) {
        return json({ error: 'Not authenticated' }, { status: 401 });
    }

    const { friendshipId } = await request.json();

    const [req] = await db
        .select()
        .from(friendships)
        .where(and(eq(friendships.id, friendshipId), eq(friendships.addresseeId, locals.user.id)));

    if (!req) {
        return json({ error: 'Request not found' }, { status: 404 });
    }

    await db.update(friendships).set({ status: 'accepted' }).where(eq(friendships.id, friendshipId));
    await deleteNotificationByFriendship(locals.user.id, friendshipId);

    return json({ success: true });
}