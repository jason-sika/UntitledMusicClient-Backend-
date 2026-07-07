import { db } from './db/index.js';
import { tags, userTags, friendships } from './db/schema.js';
import { eq, and, or } from 'drizzle-orm';

export async function getStoredTags(userId) {
    return db
        .select({ name: tags.name, label: tags.label, color: tags.color })
        .from(userTags)
        .innerJoin(tags, eq(userTags.tagId, tags.id))
        .where(eq(userTags.userId, userId));
}

export async function getComputedTags(viewerId, profileUserId) {
    const computed = [];
    if (viewerId && viewerId !== profileUserId) {
        const [friendship] = await db.select().from(friendships).where(
            and(
                eq(friendships.status, 'accepted'),
                or(
                    and(eq(friendships.requesterId, viewerId), eq(friendships.addresseeId, profileUserId)),
                    and(eq(friendships.requesterId, profileUserId), eq(friendships.addresseeId, viewerId)),
                )
            )
        );
        if (friendship) computed.push({ name: 'friend', label: 'Your Friend', color: null });
    }
    return computed;
}

export async function getAllTags(userId, viewerId) {
    const stored = await getStoredTags(userId);
    const computed = await getComputedTags(viewerId, userId);
    return [...stored, ...computed];
}

export async function assignTagIfMissing(userId, tagName, assignedBy = null) {
    const [tag] = await db.select().from(tags).where(eq(tags.name, tagName));
    if (!tag) return null;

    await db.insert(userTags).values({
        id: crypto.randomUUID(),
        userId,
        tagId: tag.id,
        assignedBy,
        assignedAt: new Date(),
    }).onConflictDoNothing();

    return tag;
}

export async function removeTagFromUser(userId, tagName) {
    const [tag] = await db.select().from(tags).where(eq(tags.name, tagName));
    if (!tag) return null;

    await db.delete(userTags).where(and(eq(userTags.userId, userId), eq(userTags.tagId, tag.id)));
    return tag;
}