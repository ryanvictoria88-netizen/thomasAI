export interface User {
  id: string;
  name: string;
  email: string;
  preferences?: string;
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
  status: 'pending' | 'submitted' | 'approved' | 'rejected';
  compensationAmount?: number;
  createdAt: Date;
}
