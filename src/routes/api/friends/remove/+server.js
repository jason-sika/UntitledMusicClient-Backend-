import { db } from '$lib/server/db/index.js';
import { friendships } from '$lib/server/db/schema.js';
import { eq, or, and } from 'drizzle-orm';
import { json } from '@sveltejs/kit';
import { createNotification, deleteNotificationByFriendship } from '$lib/server/notifications.js';

export async function POST({ request, locals }) {
    if (!locals.user) {
        return json({ error: 'Not authenticated' }, { status: 401 });
    }

    const { friendshipId } = await request.json();

    const [existing] = await db.select().from(friendships).where(
        and(
            eq(friendships.id, friendshipId),
            or(eq(friendships.requesterId, locals.user.id), eq(friendships.addresseeId, locals.user.id))
        )
    );

    if (!existing) {
        return json({ error: 'Friendship not found' }, { status: 404 });
    }

    await db.delete(friendships).where(eq(friendships.id, friendshipId));
    await deleteNotificationByFriendship(locals.user.id, friendshipId);

    if (existing.status === 'accepted') {
        const otherId = existing.requesterId === locals.user.id ? existing.addresseeId : existing.requesterId;
        await createNotification(
            otherId,
            'friend_removal',
            'Friend removed',
            `@${locals.user.username} removed you as a friend`,
            null,
            locals.user.id
        );
    } else if (existing.status === 'pending' && locals.user.id === existing.addresseeId) {
        // the addressee is the one declining — notify the original requester
        await createNotification(
            existing.requesterId,
            'friend_declined',
            'Friend request declined',
            `@${locals.user.username} declined your friend request`,
            null,
            locals.user.id
        );
    }

    return json({ success: true });
}