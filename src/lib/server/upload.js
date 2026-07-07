import sharp from 'sharp';
import crypto from 'node:crypto';
import path from 'node:path';
import { unlink } from 'node:fs/promises';

const MAX_SIZE = 5 * 1024 * 1024; // 5MB for static images
const MAX_ANIMATED_SIZE = 10 * 1024 * 1024; // 10MB for gifs — they're bigger by nature
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const ANIMATED_TYPES = ['image/gif', 'image/webp'];

export function validateImageFile(file) {
    if (!file || !(file instanceof File)) {
        return 'No file provided';
    }
    if (!ALLOWED_TYPES.includes(file.type)) {
        return 'Only JPEG, PNG, WebP, or GIF images allowed';
    }
    const limit = ANIMATED_TYPES.includes(file.type) ? MAX_ANIMATED_SIZE : MAX_SIZE;
    if (file.size > limit) {
        return `File too large (max ${limit / (1024 * 1024)}MB)`;
    }
    return null;
}

/**
 * Resizes/compresses an incoming file and writes it to disk as .webp.
 * Animated GIFs (and animated WebPs) are read frame-by-frame and re-encoded
 * as animated WebP so the animation survives; everything else collapses to
 * a single still frame as before.
 * Returns the final filename.
 */
export async function processAndSaveImage(file, { uploadDir, userId, maxWidth, maxHeight }) {
    const buffer = Buffer.from(await file.arrayBuffer());
    const isAnimated = ANIMATED_TYPES.includes(file.type);

    const image = sharp(buffer, { animated: isAnimated, limitInputPixels: false });

    if (isAnimated) {
        const metadata = await image.metadata();
        if ((metadata.pages ?? 1) > 60) {
            throw new Error('Animated image has too many frames (max 60)');
        }
    }

    const resized = await image
        .resize(maxWidth, maxHeight, { fit: 'cover' })
        .webp({ quality: 80, loop: 0 })
        .toBuffer();

    const filename = `${userId}-${crypto.randomUUID()}.webp`;
    const filepath = path.join(uploadDir, filename);
    await Bun.write(filepath, resized);
    return filename;
}

/**
 * Deletes an old uploaded file given its public URL, if it exists.
 * Safe to call even if the file is missing (e.g. never uploaded before).
 */
export async function deleteOldFile(oldUrl, uploadDir) {
    if (!oldUrl) return;

    const filename = oldUrl.split('/').pop();
    const filepath = path.join(uploadDir, filename);

    try {
        await unlink(filepath);
    } catch (err) {
        if (err.code !== 'ENOENT') {
            console.error('Failed to delete old file:', err);
        }
    }
}