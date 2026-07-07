import { db } from '$lib/server/db/index.js';
import { users } from '$lib/server/db/schema.js';
import { getMutualFriends } from '$lib/server/friends.js';
import { eq } from 'drizzle-orm';
import { json } from '@sveltejs/kit';

export async function GET({ params, locals }) {
    if (!locals.user) {
        return json({ error: 'Not authenticated' }, { status: 401 });
    }

    const [profileUser] = await db
        .select()
        .from(users)
        .where(eq(users.username, params.username.toLowerCase()));

    if (!profileUser) {
        return json({ error: 'User not found' }, { status: 404 });
    }

    if (locals.user.id === profileUser.id) {
        return json({ count: 0, preview: [] });
    }

    const result = await getMutualFriends(locals.user.id, profileUser.id);
    return json(result);
}