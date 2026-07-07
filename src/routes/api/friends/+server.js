// src/routes/api/friends/+server.js
import { db } from '$lib/server/db/index.js';
import { friendships, users, tags, userTags } from '$lib/server/db/schema.js';
import { eq, or, and, inArray } from 'drizzle-orm';
import { json } from '@sveltejs/kit';
import { alias } from 'drizzle-orm/sqlite-core';
import { createNotification } from '$lib/server/notifications.js';


export async function GET({ locals }) {
    if (!locals.user) {
        return json({ error: 'Not authenticated' }, { status: 401 });
    }

    const requester = alias(users, 'requester');
    const addressee = alias(users, 'addressee');

    const rows = await db
        .select({
            friendshipId: friendships.id,
            status: friendships.status,
            requesterId: friendships.requesterId,
            addresseeId: friendships.addresseeId,
            requesterUsername: requester.username,
            requesterDisplayname: requester.displayname,
            requesterPfp: requester.pfpUrl,
            addresseeUsername: addressee.username,
            addresseeDisplayname: addressee.displayname,
            addresseePfp: addressee.pfpUrl,
        })
        .from(friendships)
        .leftJoin(requester, eq(friendships.requesterId, requester.id))
        .leftJoin(addressee, eq(friendships.addresseeId, addressee.id))
        .where(or(eq(friendships.requesterId, locals.user.id), eq(friendships.addresseeId, locals.user.id)));

    const friends = [];
    const incomingRequests = [];
    const outgoingRequests = [];
    const otherIds = [];

    for (const row of rows) {
        const isRequester = row.requesterId === locals.user.id;
        const otherId = isRequester ? row.addresseeId : row.requesterId;
        const other = {
            userId: otherId,
            friendshipId: row.friendshipId,
            username: isRequester ? row.addresseeUsername : row.requesterUsername,
            displayname: isRequester ? row.addresseeDisplayname : row.requesterDisplayname,
            pfpUrl: isRequester ? row.addresseePfp : row.requesterPfp,
            tags: [],
        };

        otherIds.push(otherId);

        if (row.status === 'accepted') {
            // we already know this — no need to re-query friendships for it
            other.tags.push({ name: 'friend', label: 'Your Friend', color: null });
            friends.push(other);
        } else if (isRequester) {
            outgoingRequests.push(other);
        } else {
            incomingRequests.push(other);
        }
    }

    // batch-fetch stored (admin/system-assigned) tags for everyone involved
    if (otherIds.length > 0) {
        const tagRows = await db
            .select({
                userId: userTags.userId,
                name: tags.name,
                label: tags.label,
                color: tags.color,
            })
            .from(userTags)
            .innerJoin(tags, eq(userTags.tagId, tags.id))
            .where(inArray(userTags.userId, otherIds));

        const tagsByUser = {};
        for (const t of tagRows) {
            (tagsByUser[t.userId] ??= []).push({ name: t.name, label: t.label, color: t.color });
        }

        for (const person of [...friends, ...incomingRequests, ...outgoingRequests]) {
            person.tags.push(...(tagsByUser[person.userId] ?? []));
        }
    }

    return json({ friends, incomingRequests, outgoingRequests });
}

export async function POST({ request, locals }) {
    if (!locals.user) {
        return json({ error: 'Not authenticated' }, { status: 401 });
    }

    const { username } = await request.json();
    if (!username) {
        return json({ error: 'username is required' }, { status: 400 });
    }

    const [target] = await db.select().from(users).where(eq(users.username, username));
    if (!target) {
        return json({ error: 'User not found' }, { status: 404 });
    }

    if (target.id === locals.user.id) {
        return json({ error: "You can't friend yourself" }, { status: 400 });
    }

    // check if any friendship (either direction, any status) already exists
    const [existing] = await db
        .select()
        .from(friendships)
        .where(
            or(
                and(eq(friendships.requesterId, locals.user.id), eq(friendships.addresseeId, target.id)),
                and(eq(friendships.requesterId, target.id), eq(friendships.addresseeId, locals.user.id))
            )
        );

    if (existing) {
        return json({ error: 'A friendship or request already exists', status: existing.status }, { status: 409 });
    }

    const friendshipId = crypto.randomUUID();

    await db.insert(friendships).values({
        id: friendshipId,
        requesterId: locals.user.id,
        addresseeId: target.id,
        status: 'pending',
        createdAt: new Date(),
    });

    await createNotification(
        target.id,
        'friend_request',
        'New friend request',
        `@${locals.user.username} wants to be friends`,
        { friendshipId },
        locals.user.id   // actor = the person sending the request
    );

    return json({ success: true, friendshipId });
}