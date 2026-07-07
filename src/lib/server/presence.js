const connections = new Map(); // userId -> Set<controller>
const onlineUsers = new Set();
const manualStatus = new Map(); // userId -> 'online' | 'away' | 'dnd'
const autoAway = new Map();     // userId -> boolean, set by tab-visibility pings

const watcherTargets = new Map(); // watcherId -> Set<targetId>
const watchedBy = new Map();      // targetId -> Set<watcherId>

export function isOnline(userId) {
    return onlineUsers.has(userId);
}

export function getEffectiveStatus(userId) {
    if (!onlineUsers.has(userId)) return 'offline';
    const manual = manualStatus.get(userId) ?? 'online';
    if (manual === 'dnd') return 'dnd';
    if (manual === 'away') return 'away';
    if (autoAway.get(userId)) return 'away';
    return 'online';
}

export function setManualStatus(userId, status) {
    manualStatus.set(userId, status);
}

export function setAutoAway(userId, isAway) {
    autoAway.set(userId, isAway);
}

export function addConnection(userId, controller, initialStatus) {
    if (!connections.has(userId)) connections.set(userId, new Set());
    connections.get(userId).add(controller);
    const wasOffline = !onlineUsers.has(userId);
    onlineUsers.add(userId);
    if (!manualStatus.has(userId)) manualStatus.set(userId, initialStatus ?? 'online');
    return wasOffline;
}

export function removeConnection(userId, controller) {
    const set = connections.get(userId);
    if (!set) return false;
    set.delete(controller);
    if (set.size === 0) {
        connections.delete(userId);
        onlineUsers.delete(userId);
        autoAway.delete(userId);

        const targets = watcherTargets.get(userId);
        if (targets) {
            for (const targetId of targets) {
                watchedBy.get(targetId)?.delete(userId);
            }
            watcherTargets.delete(userId);
        }
        return true;
    }
    return false;
}

export function removeAllConnections(userId) {
    const set = connections.get(userId);
    const wasOnline = onlineUsers.has(userId);

    if (set) {
        for (const controller of set) {
            try {
                controller.close();
            } catch {
                // The client may already be gone.
            }
        }
        connections.delete(userId);
    }

    onlineUsers.delete(userId);
    autoAway.delete(userId);

    const targets = watcherTargets.get(userId);
    if (targets) {
        for (const targetId of targets) {
            watchedBy.get(targetId)?.delete(userId);
        }
        watcherTargets.delete(userId);
    }

    return wasOnline;
}

export function watchUser(watcherId, targetId) {
    if (!watcherTargets.has(watcherId)) watcherTargets.set(watcherId, new Set());
    watcherTargets.get(watcherId).add(targetId);
    if (!watchedBy.has(targetId)) watchedBy.set(targetId, new Set());
    watchedBy.get(targetId).add(watcherId);
}

export function unwatchUser(watcherId, targetId) {
    watcherTargets.get(watcherId)?.delete(targetId);
    watchedBy.get(targetId)?.delete(watcherId);
}

export function getWatchers(targetId) {
    return [...(watchedBy.get(targetId) ?? [])];
}

export function broadcastToUsers(userIds, event) {
    const payload = `data: ${JSON.stringify(event)}\n\n`;
    for (const uid of userIds) {
        const set = connections.get(uid);
        if (!set) continue;
        for (const controller of set) {
            try {
                controller.enqueue(payload);
            } catch {
                // stale/closed controller — cleanup happens via cancel()
            }
        }
    }
}

export function broadcastToUser(userId, event) {
    broadcastToUsers([userId], event);
}