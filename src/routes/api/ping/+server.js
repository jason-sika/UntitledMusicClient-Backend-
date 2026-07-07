import { db } from '$lib/server/db/index.js';
import { pings, friendships, users } from '$lib/server/db/schema.js';
import { eq, or, and } from 'drizzle-orm';
import { json } from '@sveltejs/kit';
import { createNotification } from '$lib/server/notifications.js';
import crypto from 'node:crypto';

const MAX_PING_LENGTH = 240;

export async function POST({ request, locals }) {
    if (!locals.user) {
        return json({ error: 'Not authenticated' }, { status: 401 });
    }

    const { username, message } = await request.json();
    if (!username) {
        return json({ error: 'username is required' }, { status: 400 });
    }

    const trimmed = message?.trim() || null;
    if (trimmed && trimmed.length > MAX_PING_LENGTH) {
        return json({ error: `Message too long (max ${MAX_PING_LENGTH} characters)` }, { status: 400 });
    }

    const [target] = await db.select().from(users).where(eq(users.username, username));
    if (!target) {
        return json({ error: 'User not found' }, { status: 404 });
    }
    if (target.id === locals.user.id) {
        return json({ error: "You can't ping yourself" }, { status: 400 });
    }

    const [friendship] = await db
        .select()
        .from(friendships)
        .where(
            and(
                or(
                    and(eq(friendships.requesterId, locals.user.id), eq(friendships.addresseeId, target.id)),
                    and(eq(friendships.requesterId, target.id), eq(friendships.addresseeId, locals.user.id))
                ),
                eq(friendships.status, 'accepted')
            )
        );

    if (!friendship) {
        return json({ error: 'You must be friends to ping this user' }, { status: 403 });
    }

    const pingId = crypto.randomUUID();

    await db.insert(pings).values({
        id: pingId,
        senderId: locals.user.id,
        receiverId: target.id,
        message: trimmed,
        status: 'pending',
        createdAt: new Date(),
    });

    await createNotification(
        target.id,
        'ping',
        `@${locals.user.username} pinged you`,
        trimmed,
        { pingId },
        locals.user.id
    );

    return json({ success: true, pingId });
}