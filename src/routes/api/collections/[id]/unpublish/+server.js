// src/routes/api/collections/[id]/unpublish/+server.js
export async function POST({ params, locals }) {
    if (!locals.user) return json({ error: 'Not authenticated' }, { status: 401 });

    const collection = await getCollection(params.id);
    if (!collection) return json({ error: 'Collection not found' }, { status: 404 });
    if (collection.ownerId !== locals.user.id) return json({ error: 'forbidden' }, { status: 403 });

    await db.update(collections)
        .set({ isPublic: false, unpublishedAt: new Date() })
        .where(eq(collections.id, params.id));

    return json({ ok: true });
}