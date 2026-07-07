import { db } from '$lib/server/db/index.js';
import { friendships } from '$lib/server/db/schema.js';
import { eq, or, and } from 'drizzle-orm';
import { json } from '@sveltejs/kit';
import { setAutoAway, getEffectiveStatus, broadcastToUsers, getWatchers } from '$lib/server/presence.js';


export async function POST({ request, locals }) {
    if (!locals.user) {
        return json({ error: 'Not authenticated' }, { status: 401 });
    }

    const { away } = await request.json();
    setAutoAway(locals.user.id, !!away);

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


    broadcastToUsers(recipients, {
        type: 'status',
        userId: locals.user.id,
        status: getEffectiveStatus(locals.user.id)
    });

    return json({ success: true });
}