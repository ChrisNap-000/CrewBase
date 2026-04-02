export interface Ticket {
  id: string;
  title: string;
  description: string;
  assignee: string;
  dueDate: string;
  tag: TicketTag;
  bucket: string;
  filePath?: string;
  lineNumber?: number;
  lineContent?: string;
  createdAt: string;
  updatedAt?: string;
  createdBy: string;
  source?: 'manual' | 'fixme-scanner';
  repoId?: string;
}

export type TicketTag =
  | 'bug'
  | 'feature'
  | 'enhancement'
  | 'chore'
  | 'design'
  | 'docs'
  | 'question'
  | 'urgent';

export interface Collaborator {
  login: string;
  name: string;
  avatar_url: string;
}

export interface AppState {
  isConfigured: boolean;
  firebaseConfig: any | null;
  repoId: string | null;
  remoteUrl: string | null;
  collaborators: Collaborator[];
  currentUser: Collaborator | null;
  tickets: Ticket[];
  buckets: string[];
  isLoading: boolean;
}

export const TAG_COLORS: Record<string, { bg: string; text: string; border: string }> = {
  bug:         { bg: '#fef2f2', text: '#dc2626', border: '#fecaca' },
  feature:     { bg: '#eff6ff', text: '#2563eb', border: '#bfdbfe' },
  enhancement: { bg: '#f0fdf4', text: '#16a34a', border: '#bbf7d0' },
  chore:       { bg: '#fafafa', text: '#525252', border: '#e5e5e5' },
  design:      { bg: '#fdf4ff', text: '#9333ea', border: '#e9d5ff' },
  docs:        { bg: '#fff7ed', text: '#ea580c', border: '#fed7aa' },
  question:    { bg: '#fffbeb', text: '#d97706', border: '#fde68a' },
  urgent:      { bg: '#fff1f2', text: '#e11d48', border: '#fecdd3' },
};

export const BUCKET_COLORS: Record<string, string> = {
  'Pending Action': '#f59e0b',
  'Scheduled':      '#6366f1',
  'In Progress':    '#3b82f6',
  'Roadblock':      '#ef4444',
  'Completed':      '#22c55e',
};

export function getBucketColor(bucket: string): string {
  return BUCKET_COLORS[bucket] || '#8b5cf6';
}
