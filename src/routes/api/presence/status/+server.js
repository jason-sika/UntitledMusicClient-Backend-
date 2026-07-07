import { db } from '$lib/server/db/index.js';
import { users, friendships } from '$lib/server/db/schema.js';
import { eq, or, and } from 'drizzle-orm';
import { json } from '@sveltejs/kit';
import {
    setManualStatus,
    getEffectiveStatus,
    broadcastToUsers,
    getWatchers,
    removeAllConnections
} from '$lib/server/presence.js';


const VALID_STATUSES = new Set(['online', 'away', 'dnd', 'offline']);

export async function POST({ request, locals }) {
    if (!locals.user) {
        return json({ error: 'Not authenticated' }, { status: 401 });
    }

    const { status } = await request.json();
    if (!VALID_STATUSES.has(status)) {
        return json({ error: 'Invalid status' }, { status: 400 });
    }

    const rows = await db
        .select()
        .from(friendships)
        .where(
            and(
                or(eq(friendships.requesterId, locals.user.id), eq(friendships.addresseeId, locals.user.id)),
                eq(friendships.status, 'accepted')
            )
        );
    const friendIds = rows.map((r) =>
        r.requesterId === locals.user.id ? r.addresseeId : r.requesterId
    );
    const recipients = [...new Set([...friendIds, ...getWatchers(locals.user.id)])];
    let effectiveStatus;

    if (status === 'offline') {
        removeAllConnections(locals.user.id);
        effectiveStatus = 'offline';
    } else {
        await db.update(users).set({ status }).where(eq(users.id, locals.user.id));
        setManualStatus(locals.user.id, status);
        effectiveStatus = getEffectiveStatus(locals.user.id);
    }

    broadcastToUsers(recipients, {
        type: 'status',
        userId: locals.user.id,
        status: effectiveStatus
    });

    return json({ success: true, status: effectiveStatus });
}
