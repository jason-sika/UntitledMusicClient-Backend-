import { db } from '$lib/server/db/index.js';
import { friendships } from '$lib/server/db/schema.js';
import { eq, or, and } from 'drizzle-orm';
import {
    addConnection,
    removeConnection,
    getEffectiveStatus,
    broadcastToUsers,
    getWatchers
} from '$lib/server/presence.js';

async function getFriendIds(userId) {
    const rows = await db
        .select()
        .from(friendships)
        .where(
            and(
                or(eq(friendships.requesterId, userId), eq(friendships.addresseeId, userId)),
                eq(friendships.status, 'accepted')
            )
        );
    return rows.map((r) => (r.requesterId === userId ? r.addresseeId : r.requesterId));
}

export async function GET({ request, locals }) {
    if (!locals.user) {
        return new Response('Unauthorized', { status: 401 });
    }

    const userId = locals.user.id;
    const friendIds = await getFriendIds(userId);
    let keepaliveInterval;
    let controller;
    let cleanedUp = false;

    function cleanup() {
        if (cleanedUp || !controller) return;
        cleanedUp = true;
        clearInterval(keepaliveInterval);

        const wentOffline = removeConnection(userId, controller);
        if (wentOffline) {
            getFriendIds(userId).then((friendIds) => {
                const recipients = [...new Set([...friendIds, ...getWatchers(userId)])];
                broadcastToUsers(recipients, { type: 'status', userId, status: 'offline' });
            });
        }
    }

    const stream = new ReadableStream({
        start(streamController) {
            controller = streamController;
            const wasOffline = addConnection(userId, controller, locals.user.status);

            const initialStatuses = friendIds.map((id) => ({
                userId: id,
                status: getEffectiveStatus(id)
            }));
            controller.enqueue(
                `data: ${JSON.stringify({ type: 'init', statuses: initialStatuses })}\n\n`
            );

            if (wasOffline) {
                const recipients = [...new Set([...friendIds, ...getWatchers(userId)])];
                broadcastToUsers(recipients, { type: 'status', userId, status: getEffectiveStatus(userId) });
            }

            keepaliveInterval = setInterval(() => {
                try {
                    controller.enqueue(`: ping\n\n`);
                } catch {
                    clearInterval(keepaliveInterval);
                }
            }, 25000);

            request.signal.addEventListener('abort', cleanup, { once: true });
        },
        cancel() {
            cleanup();
        }
    });

    return new Response(stream, {
        headers: {
            'Content-Type': 'text/event-stream',
            'Cache-Control': 'no-cache',
            Connection: 'keep-alive'
        }
    });
}
