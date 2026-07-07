// src/routes/api/collections/+server.js  (POST, publish a local playlist/album)
export async function POST({ request, locals }) {
    const { kind, name, description, entries, artworkBlob } = await request.json();
    // entries: [{ trackId, title, artist, position, disc }] — read from local list.md by the client, sent up once

    const id = generateId();
    let artworkUrl = null;
    if (artworkBlob) {
        artworkUrl = await saveUpload(artworkBlob, 'collection-art'); // reuse your banner/pfp upload logic
    }

    await db.insert(collections).values({
        id, kind, ownerId: locals.user.id, name, description,
        isPublic: true, artworkUrl, createdAt: Date.now(), updatedAt: Date.now()
    });
    await db.insert(collectionEntries).values(
        entries.map(e => ({ collectionId: id, ...e }))
    );

    return json({ id });
}