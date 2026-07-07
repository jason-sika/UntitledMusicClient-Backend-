import { assignTagIfMissing, removeTagFromUser } from '$lib/server/tags.js';
import { json } from '@sveltejs/kit';
import { createNotification } from '$lib/server/notifications.js';


export async function POST({ request, params, locals }) {
    if (!locals.user) return json({ error: 'Not authenticated' }, { status: 401 });
    if (!locals.user.isAdmin) return json({ error: 'Forbidden' }, { status: 403 });

    const { tagName } = await request.json();
    if (!tagName) return json({ error: 'tagName is required' }, { status: 400 });

    const tag = await assignTagIfMissing(params.userId, tagName, locals.user.id);
    if (!tag) return json({ error: 'Unknown tag' }, { status: 404 });

    await createNotification(
        params.userId,
        'tag_assigned',
        'New tag assigned',
        `You were given the "${tag.label}" tag`,
        { tagName: tag.name },
        locals.user.id   // actor = the admin who assigned it
    );

    return json({ success: true });
}

export async function DELETE({ request, params, locals }) {
    if (!locals.user) return json({ error: 'Not authenticated' }, { status: 401 });
    if (!locals.user.isAdmin) return json({ error: 'Forbidden' }, { status: 403 });

    const { tagName } = await request.json();
    if (!tagName) return json({ error: 'tagName is required' }, { status: 400 });

    const tag = await removeTagFromUser(params.userId, tagName);
    if (!tag) return json({ error: 'Unknown tag' }, { status: 404 });

    return json({ success: true });
}