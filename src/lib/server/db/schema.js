import { sqliteTable, text, integer, unique } from 'drizzle-orm/sqlite-core';

export const users = sqliteTable('users', {
  id: text('id').primaryKey(),
  username: text('username').notNull().unique(),
  displayname: text('displayname'),
  email: text('email').unique().notNull(),
  emailVerified: integer('email_verified', { mode: 'boolean' }).notNull().default(false),
  passwordHash: text('password_hash').notNull(),
  metadata: text('metadata'),
  pfpUrl: text('pfp_url'),
  bannerUrl: text('banner_url'),
  isAdmin: integer('is_admin', { mode: 'boolean' }).default(false),
  status: text('status').notNull().default('online'), // 'online' | 'away' | 'dnd'
  shareLibraryActivity: integer('share_library_activity', { mode: 'boolean' }).notNull().default(true),
  shareListenActivity: integer('share_listen_activity', { mode: 'boolean' }).notNull().default(true),
});

export const sessions = sqliteTable('sessions', {
  id: text('id').primaryKey(),
  userId: text('user_id').notNull().references(() => users.id),
  expiresAt: integer('expires_at').notNull()
});

export const verificationCodes = sqliteTable('verification_codes', {
  id: text('id').primaryKey(),
  userId: text('user_id').notNull().references(() => users.id),
  codeHash: text('code_hash').notNull(),
  expiresAt: integer('expires_at', { mode: 'timestamp' }).notNull(),
  attempts: integer('attempts').notNull().default(0),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull(),
});

export const friendships = sqliteTable('friendships', {
  id: text('id').primaryKey(),
  requesterId: text('requester_id').notNull().references(() => users.id),
  addresseeId: text('addressee_id').notNull().references(() => users.id),
  status: text('status').notNull().default('pending'), // 'pending' | 'accepted'
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull(),
});

export const notifications = sqliteTable('notifications', {
  id: text('id').primaryKey(),
  userId: text('user_id').notNull().references(() => users.id), // recipient
  actorId: text('actor_id').references(() => users.id),          // who caused it, nullable for system events
  type: text('type').notNull(),
  title: text('title').notNull(),
  subtitle: text('subtitle'),
  data: text('data'),
  read: integer('read', { mode: 'boolean' }).notNull().default(false),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull(),
});

export const tags = sqliteTable('tags', {
  id: text('id').primaryKey(),
  name: text('name').notNull().unique(),
  label: text('label').notNull(),
  color: text('color'),
  description: text('description'),
  source: text('source').notNull().default('admin'), // 'admin' | 'system'
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull(),
});

export const userTags = sqliteTable('user_tags', {
  id: text('id').primaryKey(),
  userId: text('user_id').notNull().references(() => users.id),
  tagId: text('tag_id').notNull().references(() => tags.id),
  assignedBy: text('assigned_by').references(() => users.id),
  assignedAt: integer('assigned_at', { mode: 'timestamp' }).notNull(),
}, (table) => ({
  uniqueUserTag: unique().on(table.userId, table.tagId),
}));

export const accountDeletions = sqliteTable('account_deletions', {
  id: text('id').primaryKey(),
  userId: text('user_id').notNull().references(() => users.id),
  tokenHash: text('token_hash').notNull(),
  expiresAt: integer('expires_at', { mode: 'timestamp' }).notNull(),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull(),
});

export const pings = sqliteTable('pings', {
  id: text('id').primaryKey(),
  senderId: text('sender_id').notNull().references(() => users.id),
  receiverId: text('receiver_id').notNull().references(() => users.id),
  message: text('message'),
  pongMessage: text('pong_message'),
  status: text('status').notNull().default('pending'),
  trackId: text('track_id'),         // new, nullable
  trackTitle: text('track_title'),   // new, nullable
  trackArtist: text('track_artist'), // new, nullable
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull(),
  pongedAt: integer('ponged_at', { mode: 'timestamp' }),
});

export const collections = sqliteTable('collections', {
  id: text('id').primaryKey(),
  kind: text('kind').notNull(), // 'album' | 'playlist'
  ownerId: text('owner_id').notNull().references(() => users.id),
  name: text('name').notNull(),
  description: text('description'),
  isPublic: integer('is_public', { mode: 'boolean' }).notNull().default(false),
  unpublishedAt: integer('unpublished_at', { mode: 'timestamp' }), // new, nullable
  artworkUrl: text('artwork_url'),
  animatedArtUrl: text('animated_art_url'),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull(),
  updatedAt: integer('updated_at', { mode: 'timestamp' }).notNull(),
});

export const collectionEntries = sqliteTable('collection_entries', {
  id: text('id').primaryKey(),
  collectionId: text('collection_id').notNull().references(() => collections.id),
  trackId: text('track_id').notNull(),       // 6-char song id from the owner's/adder's local library
  trackTitle: text('track_title').notNull(), // denormalized — viewers can't read the owner's local metadata
  trackArtist: text('track_artist').notNull(),
  position: integer('position').notNull(),
  disc: integer('disc').notNull().default(1),
  addedBy: text('added_by').notNull().references(() => users.id),
});

export const collectionCollaborators = sqliteTable('collection_collaborators', {
  id: text('id').primaryKey(),
  collectionId: text('collection_id').notNull().references(() => collections.id),
  userId: text('user_id').notNull().references(() => users.id),
  addedAt: integer('added_at', { mode: 'timestamp' }).notNull(),
}, (table) => ({
  uniqueCollab: unique().on(table.collectionId, table.userId),
}));

export const artists = sqliteTable('artists', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  normalizedName: text('normalized_name').notNull().unique(), // lowercase/trimmed, for identity + reuse
  createdBy: text('created_by').references(() => users.id),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull(),
});

export const librarySongs = sqliteTable('library_songs', {
  id: text('id').primaryKey(),
  userId: text('user_id').notNull().references(() => users.id),
  localId: text('local_id').notNull(),        // the 6-char scrambled id from the on-device filename
  title: text('title').notNull(),
  artistId: text('artist_id').notNull().references(() => artists.id),
  normalizedKey: text('normalized_key').notNull(), // normalize(title) + '|' + artistId — the identity check
  fileExt: text('file_ext').notNull().default('wav'),
  addedAt: integer('added_at', { mode: 'timestamp' }).notNull(),
}, (table) => ({
  uniqueUserSong: unique().on(table.userId, table.normalizedKey), // can't import the same song twice
}));

export const recentlyPlayed = sqliteTable('recently_played', {
  id: text('id').primaryKey(),
  userId: text('user_id').notNull().references(() => users.id),
  trackId: text('track_id').notNull(),       // localId of the librarySongs row
  trackTitle: text('track_title').notNull(), // denormalized for feed/ping-pong display
  trackArtist: text('track_artist').notNull(),
  playedAt: integer('played_at', { mode: 'timestamp' }).notNull(),
});

export const feedEvents = sqliteTable('feed_events', {
  id: text('id').primaryKey(),
  userId: text('user_id').notNull().references(() => users.id), // whose activity this is
  type: text('type').notNull(), // 'library_add' | 'listen' | 'album_publish' | 'playlist_publish'
  refTitle: text('ref_title'),
  refArtist: text('ref_artist'),
  refId: text('ref_id'),         // collection id, if applicable
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull(),
});