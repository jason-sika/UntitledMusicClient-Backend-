import { watchUser, unwatchUser, getEffectiveStatus } from '$lib/server/presence.js';
import { json } from '@sveltejs/kit';

export async function POST({ request, locals }) {
    if (!locals.user) {
        return json({ error: 'Not authenticated' }, { status: 401 });
    }
    const { userId } = await request.json();
    if (!userId) return json({ error: 'Missing userId' }, { status: 400 });

    watchUser(locals.user.id, userId);
    return json({ success: true, status: getEffectiveStatus(userId) });
}

export async function DELETE({ request, locals }) {
    if (!locals.user) {
        return json({ error: 'Not authenticated' }, { status: 401 });
    }
    const { userId } = await request.json();
    if (!userId) return json({ error: 'Missing userId' }, { status: 400 });

    unwatchUser(locals.user.id, userId);
    return json({ success: true });
}