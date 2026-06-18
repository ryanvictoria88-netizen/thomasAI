export interface User {
  id: string;
  name: string;
  email: string;
  preferences?: string;
  tier?: 'Free' | 'Plus';
  role?: 'USER' | 'B2B_MANAGER' | 'ADMIN';
  company_id?: string;
  discord_id?: string;
  pioneer_code?: string;
  discord_link_token?: string;
  referral_code?: string;
  referred_by?: string;
  plus_expiry?: string;
  stripe_customer_id?: string;
  subscription_status?: string;
  payment_method_saved?: boolean;
}

export interface Company {
  id: string;
  name: string;
  admin_id: string;
  created_at: string;
}

export interface SearchRecord {
  id: string;
  userId: string;
  rawQuery: string;
  parsedQuery: string; // JSON string of StructuredJourneyQuery
  timestamp: Date;
}

export interface Claim {
  id: string;
  bookingId: string;
  status: 'pending' | 'submitted' | 'approved' | 'rejected' | 'ELIGIBLE_FOR_CLAIM' | 'AWAITING_USER_APPROVAL';
  compensationAmount?: number;
  estimated_value?: number;
  fee_charged?: boolean;
  createdAt: Date;
}

export interface HistoricalDelay {
  date: string;
  std: string;
  atd: string;
  delayMinutes: number;
  origin: string;
  destination: string;
  isClaimable: boolean;
  isCancelled?: boolean;
  cancelReason?: string | null;
}

export interface AccountingConnection {
  id: string;
  user_id: string;
  platform: 'Xero' | 'QuickBooks' | 'FreeAgent';
  access_token: string;
  refresh_token: string;
  expires_at: string;
  config?: string; // JSON
  created_at: string;
  updated_at: string;
}

export interface SyncLog {
  id: string;
  user_id: string;
  booking_id?: string;
  claim_id?: string;
  platform: string;
  status: 'SUCCESS' | 'FAILED' | 'RETRYING';
  external_id?: string;
  error_message?: string;
  created_at: string;
}
