import { getEffectiveStatus } from '$lib/server/presence.js';
import { json } from '@sveltejs/kit';

export async function GET({ params, locals }) {
    if (!locals.user) {
        return json({ error: 'Not authenticated' }, { status: 401 });
    }
    return json({ userId: params.userId, status: getEffectiveStatus(params.userId) });
}