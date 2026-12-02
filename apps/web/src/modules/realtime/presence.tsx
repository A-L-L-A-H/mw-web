export interface PresenceState {
  readonly onlineCount: number;
  readonly viewerPublicIds: readonly string[];
}

export function PresenceIndicator({ state }: { readonly state: PresenceState }) {
  return <aside aria-label="Realtime presence">{state.onlineCount} online</aside>;
}
