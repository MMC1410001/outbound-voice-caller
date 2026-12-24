export interface Recipient {
  id: string;
  name: string;
  phone_number: string;
  region: string;
  [key: string]: string; // Allow additional dynamic columns
}

export interface BatchCall {
  id: string;
  name: string;
  status: 'pending' | 'in_progress' | 'completed' | 'failed';
  recipientCount: number;
  createdAt: Date;
  scheduledAt?: Date;
  sipTrunkId: string;
  agentId: string;
  completedCalls?: number;
  failedCalls?: number;
}

export interface SipTrunk {
  id: string;
  name: string;
  phoneNumber: string;
}

export interface Agent {
  id: string;
  name: string;
  description?: string;
}

export const COUNTRY_REGIONS = [
  { code: 'US', name: 'United States', dialCode: '+1' },
  { code: 'IN', name: 'India', dialCode: '+91' },
  { code: 'GB', name: 'United Kingdom', dialCode: '+44' },
  { code: 'DE', name: 'Germany', dialCode: '+49' },
  { code: 'FR', name: 'France', dialCode: '+33' },
  { code: 'AU', name: 'Australia', dialCode: '+61' },
  { code: 'CA', name: 'Canada', dialCode: '+1' },
  { code: 'JP', name: 'Japan', dialCode: '+81' },
  { code: 'BR', name: 'Brazil', dialCode: '+55' },
  { code: 'MX', name: 'Mexico', dialCode: '+52' },
  { code: 'PL', name: 'Poland', dialCode: '+48' },
  { code: 'ES', name: 'Spain', dialCode: '+34' },
  { code: 'IT', name: 'Italy', dialCode: '+39' },
  { code: 'NL', name: 'Netherlands', dialCode: '+31' },
  { code: 'SG', name: 'Singapore', dialCode: '+65' },
] as const;