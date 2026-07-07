// src/lib/server/music.js
export function normalizeKey(title, artistId) {
    const t = title.trim().toLowerCase().replace(/\s+/g, ' ');
    return `${t}|${artistId}`;
}

export function normalizeArtistName(name) {
    return name.trim().toLowerCase().replace(/\s+/g, ' ');
}

// given a viewing user + a collectionEntry (trackTitle, trackArtist as plain strings)
// we don't have their artistId, so match on normalized title+artist NAME, not artistId
export async function userOwnsTrack(userId, trackTitle, trackArtist) {
    const normTitle = trackTitle.trim().toLowerCase().replace(/\s+/g, ' ');
    const normArtist = trackArtist.trim().toLowerCase().replace(/\s+/g, ' ');

    const [match] = await db
        .select({ id: librarySongs.id })
        .from(librarySongs)
        .innerJoin(artists, eq(librarySongs.artistId, artists.id))
        .where(and(
            eq(librarySongs.userId, userId),
            like(librarySongs.title, trackTitle), // placeholder, see note below
            eq(artists.normalizedName, normArtist)
        ));

    return !!match;
}