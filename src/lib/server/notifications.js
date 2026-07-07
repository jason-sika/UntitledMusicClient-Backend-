import { db } from './db/index.js';
import { notifications, users } from './db/schema.js';
import { eq, desc } from 'drizzle-orm';
import { alias } from 'drizzle-orm/sqlite-core';
import crypto from 'node:crypto';
import { broadcastToUser } from './presence.js';

export async function createNotification(userId, type, title, subtitle, data = null, actorId = null) {
    const id = crypto.randomUUID();
    const createdAt = new Date();

    await db.insert(notifications).values({
        id,
        userId,
        actorId,
        type, title, subtitle,
        data: data ? JSON.stringify(data) : null,
        read: false,
        createdAt,
    });

    let actorUsername = null;
    let actorPfp = null;
    if (actorId) {
        const [actor] = await db
            .select({ username: users.username, pfpUrl: users.pfpUrl })
            .from(users)
            .where(eq(users.id, actorId));
        actorUsername = actor?.username ?? null;
        actorPfp = actor?.pfpUrl ?? null;
    }

    broadcastToUser(userId, {
        type: 'notification:new',
        notification: {
            id,
            type,
            title,
            subtitle,
            data,
            read: false,
            createdAt,
            actorUsername,
            actorPfp,
        },
    });
}

export async function getNotifications(userId) {
    const actor = alias(users, 'actor');
    const rows = await db
        .select({
            id: notifications.id,
            type: notifications.type,
            title: notifications.title,
            subtitle: notifications.subtitle,
            data: notifications.data,
            read: notifications.read,
            createdAt: notifications.createdAt,
            actorUsername: actor.username,
            actorPfp: actor.pfpUrl,
        })
        .from(notifications)
        .leftJoin(actor, eq(notifications.actorId, actor.id))
        .where(eq(notifications.userId, userId))
        .orderBy(desc(notifications.createdAt));

    return rows.map((row) => ({ ...row, data: row.data ? JSON.parse(row.data) : null }));
}

export async function deleteNotificationByFriendship(userId, friendshipId) {
    const rows = await db.select().from(notifications).where(eq(notifications.userId, userId));
    const match = rows.find((n) => {
        if (!n.data) return false;
        try {
            return JSON.parse(n.data).friendshipId === friendshipId;
        } catch {
            return false;
        }
    });
    if (match) {
        await db.delete(notifications).where(eq(notifications.id, match.id));
    }
}

export async function deleteNotificationsByPingId(userId, pingId) {
    const rows = await db.select().from(notifications).where(eq(notifications.userId, userId));
    const matches = rows.filter((n) => {
        if (!n.data) return false;
        try {
            return JSON.parse(n.data).pingId === pingId;
        } catch {
            return false;
        }
    });
    for (const match of matches) {
        await db.delete(notifications).where(eq(notifications.id, match.id));
    }
    return matches.map((m) => m.id);
}