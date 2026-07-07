import { db } from './db/index.js';
import { friendships, users } from './db/schema.js';
import { eq, or, and, inArray } from 'drizzle-orm';

export async function getAcceptedFriendIds(userId) {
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

export async function getMutualFriends(viewerId, profileUserId, limit = 3) {
    const [viewerFriendIds, profileFriendIds] = await Promise.all([
        getAcceptedFriendIds(viewerId),
        getAcceptedFriendIds(profileUserId),
    ]);

    const profileSet = new Set(profileFriendIds);
    const mutualIds = viewerFriendIds.filter((id) => profileSet.has(id));

    if (mutualIds.length === 0) {
        return { count: 0, preview: [] };
    }

    const previewIds = mutualIds.slice(0, limit);
    const previewUsers = await db
        .select({
            id: users.id,
            username: users.username,
            displayname: users.displayname,
            pfpUrl: users.pfpUrl,
        })
        .from(users)
        .where(inArray(users.id, previewIds));

    // preserve mutualIds order (arbitrary but stable) rather than whatever the DB returns
    const byId = new Map(previewUsers.map((u) => [u.id, u]));
    const preview = previewIds.map((id) => byId.get(id)).filter(Boolean);

    return { count: mutualIds.length, preview };
}