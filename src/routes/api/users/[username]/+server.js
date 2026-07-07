// src/routes/api/users/[username]/+server.js
import { db } from '$lib/server/db/index.js';
import { users } from '$lib/server/db/schema.js';
import { getAllTags } from '$lib/server/tags.js';
import { eq } from 'drizzle-orm';
import { json } from '@sveltejs/kit';

export async function GET({ params, locals }) {
    const username = params.username.toLowerCase();

    const user = await db.query.users.findFirst({
        where: eq(users.username, username),
        columns: {
            id: true,
            username: true,
            displayname: true,
            pfpUrl: true,
            bannerUrl: true,
            // explicitly select only public-safe fields
            // never include: email, passwordHash, etc.
        },
    });

    if (!user) {
        return json({ error: 'User not found' }, { status: 404 });
    }

    const tags = await getAllTags(user.id, locals.user?.id);

    return json({ user: { ...user, tags } });
}