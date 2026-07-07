// src/routes/api/me/+server.js
import { db } from '$lib/server/db/index.js';
import { users, youtubeAccounts } from '$lib/server/db/schema.js';
import { eq } from 'drizzle-orm';
import { json } from '@sveltejs/kit';
import { RESERVED_USERNAMES } from '$lib/server/reservedusers.js';
import { Filter } from 'bad-words';
import { getStoredTags } from '$lib/server/tags.js';

const filter = new Filter();
const USERNAME_REGEX = /^[a-z0-9_]{3,20}$/;
const RESERVED = ['api', 'admin', 'login', 'signup', 'settings', 'app'];

export async function GET({ locals }) {
    if (!locals.user) {
        return json({ user: null });
    }

    const [ytAccount] = await db
        .select({ id: youtubeAccounts.id })
        .from(youtubeAccounts)
        .where(eq(youtubeAccounts.userId, locals.user.id));

    return json({
        user: {
            ...locals.user,
            youtubeConnected: !!ytAccount,
        },
    });
}


export async function PATCH({ request, locals }) {
    if (!locals.user) {
        return json({ error: 'Not authenticated' }, { status: 401 });
    }

    const { displayname, username } = await request.json();
    const updates = {};

    if (displayname !== undefined) {
        updates.displayname = displayname.trim() || null;
    }

    if (username !== undefined) {
        const normalized = username.trim().toLowerCase().replace(/^@/, '');

        if (!USERNAME_REGEX.test(normalized)) {
            return json(
                { error: 'Username must be 3-20 characters: letters, numbers, underscores only' },
                { status: 400 }
            );
        }
        if (RESERVED.includes(normalized)) {
            return json({ error: 'This username is reserved' }, { status: 400 });
        }
        if (RESERVED_USERNAMES.includes(normalized)) {
            return json({ error: 'This username is reserved' }, { status: 400 });
        }
        if (filter.isProfane(normalized)) {
            return json({ error: 'This username is not allowed' }, { status: 400 });
        }

        if (normalized !== locals.user.username) {
            const existing = await db.query.users.findFirst({
                where: eq(users.username, normalized),
            });
            if (existing) {
                return json({ error: 'Username already taken' }, { status: 400 });
            }
        }

        updates.username = normalized;
    }

    if (Object.keys(updates).length === 0) {
        return json({ error: 'No fields to update' }, { status: 400 });
    }

    try {
        await db.update(users).set(updates).where(eq(users.id, locals.user.id));
    } catch (err) {
        console.error('Profile update error:', err);
        if (err?.code === 'SQLITE_CONSTRAINT_UNIQUE') {
            return json({ error: 'Username already taken' }, { status: 400 });
        }
        return json({ error: 'Could not update profile' }, { status: 500 });
    }

    return json({ success: true, ...updates });
}