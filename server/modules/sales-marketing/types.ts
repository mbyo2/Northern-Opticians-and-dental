// Sales & Marketing Types and Interfaces

export interface ContactInfo {
  firstName: string;
  lastName: string;
  company?: string;
  phone: string;
  email: string;
  address?: string;
}

export interface Note {
  id: string;
  content: string;
  createdBy: number;
  createdAt: Date;
}

export interface Lead {
  id: number;
  source: 'website' | 'referral' | 'walk_in' | 'campaign' | 'social_media';
  contactInfo: ContactInfo;
  requirements: string;
  stage: 'new' | 'qualified' | 'proposal' | 'negotiation' | 'closed_won' | 'closed_lost';
  assignedTo: number;
  estimatedValue: number;
  probability: number;
  expectedCloseDate: Date;
  notes: Note[];
}

export interface MarketingCampaign {
  id: number;
  name: string;
  type: 'email' | 'sms' | 'social' | 'print' | 'radio' | 'tv';
  startDate: Date;
  endDate: Date;
  budget: number;
  targetAudience: string;
  message: string;
  metrics: {
    reach: number;
    impressions: number;
    clicks: number;
    conversions: number;
    cost: number;
    roi: number;
  };
  status: 'draft' | 'active' | 'paused' | 'completed';
}

export interface SalesOpportunity {
  id: number;
  leadId: number;
  name: string;
  value: number;
  stage: string;
  probability: number;
  expectedCloseDate: Date;
  assignedTo: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface SalesActivity {
  id: number;
  leadId?: number;
  opportunityId?: number;
  type: 'call' | 'email' | 'meeting' | 'demo' | 'proposal';
  description: string;
  scheduledDate?: Date;
  completedDate?: Date;
  outcome?: string;
  createdBy: number;
}