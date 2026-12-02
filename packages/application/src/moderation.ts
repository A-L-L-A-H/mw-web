export type ModerationAction = 'flag' | 'hide' | 'restore' | 'ban';

export function assertModerationAction(action: ModerationAction, actorPermissions: readonly string[]): void {
  if (!actorPermissions.includes('community.moderate')) throw new Error('moderation permission required');
  if (!['flag', 'hide', 'restore', 'ban'].includes(action)) throw new Error('invalid moderation action');
}
