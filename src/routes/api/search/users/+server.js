// src/routes/api/search/users/+server.js
import { db } from '$lib/server/db/index.js';
import { users } from '$lib/server/db/schema.js';
import { like, or } from 'drizzle-orm';
import { json } from '@sveltejs/kit';
import { getEffectiveStatus } from '$lib/server/presence.js'; // swap import

export async function GET({ url, locals }) {
    if (!locals.user) {
        return json({ error: 'Not authenticated' }, { status: 401 });
    }

    const query = url.searchParams.get('q')?.trim().toLowerCase();
    if (!query || query.length < 2) {
        return json({ users: [] });
    }

    const results = await db
        .select({
            id: users.id,
            username: users.username,
            displayname: users.displayname,
            pfpUrl: users.pfpUrl,
            bannerUrl: users.bannerUrl,
        })
        .from(users)
        .where(
            or(
                like(users.username, `%${query}%`),
                like(users.displayname, `%${query}%`)
            )
        )
        .limit(20);

    const withPresence = results.map((user) => ({
        ...user,
        status: getEffectiveStatus(user.id), // was: online: isOnline(user.id)
    }));

    return json({ users: withPresence });
}