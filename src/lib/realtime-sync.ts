// shared-core/lib/realtime-sync.ts
// Global cross-tab real-time invalidation bus (Rule 53).
// Uses BroadcastChannel with localStorage storage-event fallback so any
// mutation in one tab immediately refreshes all other open tabs.

export type SyncDomain =
  | "product-media"
  | "gallery"
  | "catalog"
  | "coding"
  | "equipment"
  | "documents"
  | "projects"
  | "tasks"
  | "settings";

export interface SyncEventPayload {
  domain: SyncDomain;
  entityId?: string;
  action?: "create" | "update" | "replace" | "delete" | "refresh";
  ts: number;
  sourceId: string;
}

const CHANNEL_NAME = "core-realtime-sync";
const STORAGE_KEY = "core-realtime-sync-event";
const LOCAL_EVENT_NAME = "core:realtime-sync";

export const TAB_ID =
  typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
    ? crypto.randomUUID()
    : `tab-${Math.random().toString(36).slice(2)}`;

let channel: BroadcastChannel | null = null;

function getChannel(): BroadcastChannel | null {
  if (typeof window === "undefined" || typeof BroadcastChannel === "undefined") {
    return null;
  }
  if (!channel) {
    try {
      channel = new BroadcastChannel(CHANNEL_NAME);
    } catch {
      return null;
    }
  }
  return channel;
}

/**
 * Broadcasts a domain invalidation event to all open tabs (and same-tab listeners).
 */
export function emitSyncEvent(
  domain: SyncDomain,
  meta?: { entityId?: string; action?: SyncEventPayload["action"] }
): void {
  if (typeof window === "undefined") return;
  const payload: SyncEventPayload = {
    domain,
    entityId: meta?.entityId,
    action: meta?.action ?? "update",
    ts: Date.now(),
    sourceId: TAB_ID,
  };

  try {
    getChannel()?.postMessage(payload);
  } catch {
    // ignore channel errors
  }

  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // ignore storage quota / private mode errors
  }

  try {
    window.dispatchEvent(new CustomEvent<SyncEventPayload>(LOCAL_EVENT_NAME, { detail: payload }));
  } catch {
    // ignore
  }
}

/**
 * Subscribes to one or more domain invalidation events across all tabs.
 * Returns a cleanup function suitable for React useEffect.
 */
export function subscribeSyncEvent(
  domains: SyncDomain | SyncDomain[],
  handler: (event: SyncEventPayload) => void,
  options?: { ignoreSelf?: boolean }
): () => void {
  if (typeof window === "undefined") return () => {};

  const allowed = new Set(Array.isArray(domains) ? domains : [domains]);
  const seenKeys = new Set<string>();

  const deliver = (payload: SyncEventPayload | null | undefined) => {
    if (!payload || !allowed.has(payload.domain)) return;
    if (options?.ignoreSelf && payload.sourceId === TAB_ID) return;
    const dedupeKey = `${payload.sourceId}:${payload.domain}:${payload.entityId || ""}:${payload.ts}`;
    if (seenKeys.has(dedupeKey)) return;
    seenKeys.add(dedupeKey);
    if (seenKeys.size > 200) {
      const first = seenKeys.values().next().value;
      if (first) seenKeys.delete(first);
    }
    handler(payload);
  };

  const bc = getChannel();
  const onMessage = (e: MessageEvent<SyncEventPayload>) => deliver(e.data);
  if (bc) bc.addEventListener("message", onMessage);

  const onStorage = (e: StorageEvent) => {
    if (e.key !== STORAGE_KEY || !e.newValue) return;
    try {
      deliver(JSON.parse(e.newValue) as SyncEventPayload);
    } catch {
      // ignore malformed JSON
    }
  };
  window.addEventListener("storage", onStorage);

  const onLocal = (e: Event) => {
    deliver((e as CustomEvent<SyncEventPayload>).detail);
  };
  window.addEventListener(LOCAL_EVENT_NAME, onLocal);

  return () => {
    if (bc) bc.removeEventListener("message", onMessage);
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(LOCAL_EVENT_NAME, onLocal);
  };
}
