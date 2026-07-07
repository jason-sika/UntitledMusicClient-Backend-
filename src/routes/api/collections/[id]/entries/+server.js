// src/routes/api/collections/[id]/entries/+server.js
export async function POST({ params, request, locals }) {
    if (!locals.user) return json({ error: 'Not authenticated' }, { status: 401 });

    const collection = await getCollection(params.id);
    if (!collection) return json({ error: 'Collection not found' }, { status: 404 });

    const isCollaborator = await checkCollaborator(params.id, locals.user.id);
    const isOwner = collection.ownerId === locals.user.id;
    if (!isCollaborator && !isOwner) return json({ error: 'forbidden' }, { status: 403 });

    const { trackId, title, artist, position, disc } = await request.json();
    if (!trackId || !title || !artist || typeof position !== 'number') {
        return json({ error: 'Missing required fields' }, { status: 400 });
    }

    await db.insert(collectionEntries).values({
        id: generateId(),
        collectionId: params.id,
        trackId, trackTitle: title, trackArtist: artist,
        position, disc: disc ?? 1,
        addedBy: locals.user.id,
    });

    return json({ ok: true });
}