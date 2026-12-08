export enum HoldStatus {
  ACTIVE = 'ACTIVE',
  RELEASED = 'RELEASED',
  EXPIRED = 'EXPIRED',
  CONFIRMED = 'CONFIRMED',
}

export interface HoldModel {
  id: string;
  userId: string;
  status: HoldStatus;
  expiresAt: Date;
  extensionUsed: boolean;
}
