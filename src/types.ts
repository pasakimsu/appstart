export type RecordType = 'sent' | 'received';

export type EventType = 'wedding' | 'funeral' | 'birthday' | 'sixty' | 'other';

export interface BojogumRecord {
  id: string;
  type: RecordType;
  eventType: EventType;
  name: string;
  amount: number;
  date: string;
  relationship: string;
  memo: string;
  attended: boolean;
  mealOption: 'none' | 'eat' | 'with_guest';
}

export interface ContactSummary {
  name: string;
  relationship: string;
  sentTotal: number;
  receivedTotal: number;
  balance: number;
  records: BojogumRecord[];
}
