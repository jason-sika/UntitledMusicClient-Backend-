import { db } from '$lib/server/db/index.js';
import { tags } from '$lib/server/db/schema.js';
import { json } from '@sveltejs/kit';
import crypto from 'node:crypto';

export async function GET({ locals }) {
    if (!locals.user) return json({ error: 'Not authenticated' }, { status: 401 });
    if (!locals.user.isAdmin) return json({ error: 'Forbidden' }, { status: 403 });

    const allTags = await db.select().from(tags);
    return json({ tags: allTags });
}

export async function POST({ request, locals }) {
    if (!locals.user) return json({ error: 'Not authenticated' }, { status: 401 });
    if (!locals.user.isAdmin) return json({ error: 'Forbidden' }, { status: 403 });

    const { name, label, color, description } = await request.json();

    if (!name || !label) {
        return json({ error: 'name and label are required' }, { status: 400 });
    }

    const normalized = name.trim().toLowerCase().replace(/\s+/g, '-');

    try {
        await db.insert(tags).values({
            id: crypto.randomUUID(),
            name: normalized,
            label: label.trim(),
            color: color ?? null,
            description: description ?? null,
            source: 'admin',
            createdAt: new Date(),
        });
    } catch (err) {
        if (err?.code === 'SQLITE_CONSTRAINT_UNIQUE') {
            return json({ error: 'A tag with this name already exists' }, { status: 400 });
        }
        console.error('Tag creation error:', err);
        return json({ error: 'Could not create tag' }, { status: 500 });
    }

    return json({ success: true });
}