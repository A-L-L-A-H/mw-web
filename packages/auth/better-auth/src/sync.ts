import type { PocketBaseAuthOptions } from './index';

export interface UserSyncEvent {
  readonly type: 'signup' | 'login' | 'password_change' | 'email_change' | 'delete';
  readonly userId: string;
  readonly email?: string;
  readonly displayName?: string;
  readonly locale?: 'id' | 'en' | 'ar';
  readonly at?: string;
}

export interface UserSyncStore {
  upsertMemberProfile(input: {
    userId: string; publicId: string; displayName: string; locale: 'id' | 'en' | 'ar';
  }): Promise<void>;
  updateLastLogin(userId: string, at: string): Promise<void>;
  updatePassword(userId: string, at: string): Promise<void>;
  updateEmail(userId: string, email: string): Promise<void>;
  deleteMemberProfile(userId: string): Promise<void>;
}

export interface SyncDeps {
  readonly store: UserSyncStore;
  readonly now?: () => string;
  readonly publicId?: (userId: string) => string;
}

export function createUserSync(deps: SyncDeps) {
  const now = deps.now ?? (() => new Date().toISOString());
  const publicId = deps.publicId ?? ((userId: string) => `MBR-${userId}`);
  return {
    async apply(event: UserSyncEvent): Promise<void> {
      const at = event.at ?? now();
      switch (event.type) {
        case 'signup':
          await deps.store.upsertMemberProfile({
            userId: event.userId,
            publicId: publicId(event.userId),
            displayName: event.displayName ?? event.email ?? event.userId,
            locale: event.locale ?? 'id',
          });
          return;
        case 'login':
          await deps.store.updateLastLogin(event.userId, at);
          return;
        case 'password_change':
          await deps.store.updatePassword(event.userId, at);
          return;
        case 'email_change':
          if (!event.email) throw new Error('email required for email_change');
          await deps.store.updateEmail(event.userId, event.email);
          return;
        case 'delete':
          await deps.store.deleteMemberProfile(event.userId);
          return;
      }
    },
  };
}

export type PocketBaseSyncConfig = PocketBaseAuthOptions;
