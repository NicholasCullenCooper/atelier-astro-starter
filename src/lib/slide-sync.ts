// Lightweight dual-window widget state sync (BroadcastChannel + localStorage fallback)
// Safely no-ops outside of slide decks.

export function createSlideWidgetSync<T>(widgetId: string, onRemote: (state: T) => void) {
  if (typeof window === 'undefined') return { broadcast: (_state: T) => {}, close: () => {} };
  if (!location.pathname.includes('/slides/')) return { broadcast: (_state: T) => {}, close: () => {} };

  const senderId = Math.random().toString(36).slice(2, 9);
  const channelName = 'atelier-widget:' + location.pathname.replace(/\/+$/, '') + ':' + widgetId;
  const storageKey = `${channelName}:sync`;
  let ch: BroadcastChannel | null = null;

  const handle = (msg: { type?: string; sender?: string; payload?: T } | null) => {
    if (!msg || msg.type !== 'widget-state' || msg.sender === senderId) return;
    if (msg.payload !== undefined) onRemote(msg.payload);
  };

  try {
    ch = new BroadcastChannel(channelName);
    ch.onmessage = (ev) => handle(ev.data);
  } catch {}

  const onStorage = (ev: StorageEvent) => {
    if (ev.key !== storageKey || !ev.newValue) return;
    try { handle(JSON.parse(ev.newValue)); } catch {}
  };
  window.addEventListener('storage', onStorage);

  return {
    broadcast(state: T) {
      const msg = { type: 'widget-state', sender: senderId, payload: state, ts: Date.now() };
      try { ch?.postMessage(msg); } catch {}
      try { localStorage.setItem(storageKey, JSON.stringify(msg)); } catch {}
    },
    close() {
      window.removeEventListener('storage', onStorage);
      ch?.close();
    },
  };
}
