import React, { useState, useEffect } from 'react';
import { X, Trash2, FileCode, ExternalLink } from 'lucide-react';
import { Ticket, Collaborator, TAG_COLORS, getBucketColor, TicketTag } from '../types';

const TAGS: TicketTag[] = ['bug', 'feature', 'enhancement', 'chore', 'design', 'docs', 'question', 'urgent'];

interface TicketModalProps {
  ticket?: Ticket;
  defaultBucket?: string;
  buckets: string[];
  collaborators: Collaborator[];
  currentUser: Collaborator | null;
  onSave: (data: Partial<Ticket>) => Promise<void>;
  onDelete?: () => Promise<void>;
  onClose: () => void;
  onOpenFile: (filePath: string, lineNumber: number) => void;
}

export function TicketModal({
  ticket, defaultBucket, buckets, collaborators, currentUser,
  onSave, onDelete, onClose, onOpenFile,
}: TicketModalProps) {
  const [title, setTitle] = useState(ticket?.title || '');
  const [description, setDescription] = useState(ticket?.description || '');
  const [assignee, setAssignee] = useState(ticket?.assignee || '');
  const [dueDate, setDueDate] = useState(ticket?.dueDate || '');
  const [tag, setTag] = useState<TicketTag>(ticket?.tag || 'feature');
  const [bucket, setBucket] = useState(ticket?.bucket || defaultBucket || buckets[0] || 'Pending Action');
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  const handleSave = async () => {
    if (!title.trim()) return;
    setSaving(true);
    await onSave({ title: title.trim(), description, assignee, dueDate, tag, bucket });
    setSaving(false);
  };

  const isEditing = !!ticket;

  return (
    <div
      style={{
        position: 'fixed', inset: 0, zIndex: 200,
        background: 'rgba(0,0,0,0.7)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        padding: 16,
        animation: 'fadeIn 0.15s ease',
        backdropFilter: 'blur(4px)',
      }}
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div
        style={{
          background: 'var(--bg-surface)',
          border: '1px solid var(--border-light)',
          borderRadius: 'var(--radius-xl)',
          width: '100%', maxWidth: 480,
          maxHeight: '90vh',
          display: 'flex', flexDirection: 'column',
          boxShadow: 'var(--shadow-lg)',
          animation: 'slideUp 0.2s ease',
          overflow: 'hidden',
        }}
      >
        {/* Header */}
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '16px 18px 14px',
          borderBottom: '1px solid var(--border)',
          flexShrink: 0,
        }}>
          <div>
            <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-primary)', letterSpacing: '-0.02em' }}>
              {isEditing ? 'Edit Ticket' : 'New Ticket'}
            </div>
            {ticket?.source === 'fixme-scanner' && (
              <div style={{ fontSize: 10, color: 'var(--red)', marginTop: 2, fontWeight: 500 }}>
                🐛 Auto-created from FIX ME comment
              </div>
            )}
          </div>
          <button
            onClick={onClose}
            style={{
              width: 28, height: 28, background: 'var(--bg-elevated)',
              border: '1px solid var(--border)', borderRadius: 8,
              color: 'var(--text-secondary)', display: 'flex',
              alignItems: 'center', justifyContent: 'center', cursor: 'pointer',
            }}
          >
            <X size={14} />
          </button>
        </div>

        {/* Body */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '16px 18px', display: 'flex', flexDirection: 'column', gap: 14 }}>

          {/* File reference (if from scanner) */}
          {ticket?.filePath && (
            <div
              onClick={() => onOpenFile(ticket.filePath!, ticket.lineNumber || 1)}
              style={{
                display: 'flex', alignItems: 'center', gap: 8,
                padding: '8px 12px',
                background: 'var(--bg-elevated)',
                border: '1px solid var(--border)',
                borderRadius: 'var(--radius-sm)',
                cursor: 'pointer',
                transition: 'all 0.12s',
              }}
              onMouseEnter={e => (e.currentTarget as HTMLElement).style.borderColor = 'var(--accent)'}
              onMouseLeave={e => (e.currentTarget as HTMLElement).style.borderColor = 'var(--border)'}
            >
              <FileCode size={13} color="var(--accent)" />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-primary)', fontFamily: 'var(--font-mono)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {ticket.filePath}:{ticket.lineNumber}
                </div>
                {ticket.lineContent && (
                  <div style={{ fontSize: 10, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {ticket.lineContent}
                  </div>
                )}
              </div>
              <ExternalLink size={11} color="var(--text-muted)" />
            </div>
          )}

          {/* Title */}
          <div>
            <Label>Title *</Label>
            <input
              autoFocus={!ticket?.filePath}
              value={title}
              onChange={e => setTitle(e.target.value)}
              placeholder="What needs to be done?"
              style={inputStyle}
            />
          </div>

          {/* Description */}
          <div>
            <Label>Description</Label>
            <textarea
              value={description}
              onChange={e => setDescription(e.target.value)}
              placeholder="Add more context, steps to reproduce, acceptance criteria..."
              rows={3}
              style={{ ...inputStyle, resize: 'vertical', lineHeight: 1.5 }}
            />
          </div>

          {/* Tag + Bucket row */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            <div>
              <Label>Tag</Label>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                {TAGS.map(t => {
                  const ts = TAG_COLORS[t];
                  const active = tag === t;
                  return (
                    <button
                      key={t}
                      onClick={() => setTag(t)}
                      style={{
                        padding: '3px 8px', borderRadius: 99,
                        fontSize: 10, fontWeight: 700, cursor: 'pointer',
                        background: active ? ts.bg : 'transparent',
                        color: active ? ts.text : 'var(--text-muted)',
                        border: `1px solid ${active ? ts.border : 'var(--border)'}`,
                        transition: 'all 0.1s',
                        letterSpacing: '0.02em',
                      }}
                    >
                      {t}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <Label>Column</Label>
              <select
                value={bucket}
                onChange={e => setBucket(e.target.value)}
                style={{ ...inputStyle, cursor: 'pointer' }}
              >
                {buckets.map(b => (
                  <option key={b} value={b}>{b}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Assignee + Due Date row */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            <div>
              <Label>Assign To</Label>
              <select
                value={assignee}
                onChange={e => setAssignee(e.target.value)}
                style={{ ...inputStyle, cursor: 'pointer' }}
              >
                <option value="">Unassigned</option>
                {collaborators.map(c => (
                  <option key={c.login} value={c.login}>@{c.login}</option>
                ))}
              </select>
            </div>

            <div>
              <Label>Due Date</Label>
              <input
                type="date"
                value={dueDate}
                onChange={e => setDueDate(e.target.value)}
                style={{ ...inputStyle, cursor: 'pointer' }}
              />
            </div>
          </div>

          {/* Bucket color preview */}
          <div style={{
            display: 'flex', alignItems: 'center', gap: 8,
            padding: '7px 10px',
            background: 'var(--bg-elevated)',
            borderRadius: 'var(--radius-sm)',
            border: '1px solid var(--border)',
          }}>
            <div style={{
              width: 10, height: 10, borderRadius: '50%',
              background: getBucketColor(bucket),
              boxShadow: `0 0 6px ${getBucketColor(bucket)}80`,
            }} />
            <span style={{ fontSize: 11, color: 'var(--text-secondary)' }}>
              Will appear in <strong style={{ color: 'var(--text-primary)' }}>{bucket}</strong>
            </span>
          </div>
        </div>

        {/* Footer */}
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '12px 18px',
          borderTop: '1px solid var(--border)',
          flexShrink: 0,
          background: 'var(--bg-surface)',
        }}>
          {onDelete ? (
            confirmDelete ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ fontSize: 11, color: 'var(--red)' }}>Are you sure?</span>
                <button onClick={onDelete} style={{ ...dangerBtnStyle }}>Delete</button>
                <button onClick={() => setConfirmDelete(false)} style={{ ...ghostBtnStyle }}>Cancel</button>
              </div>
            ) : (
              <button onClick={() => setConfirmDelete(true)} style={ghostBtnStyle}>
                <Trash2 size={12} /> Delete
              </button>
            )
          ) : <div />}

          <div style={{ display: 'flex', gap: 8 }}>
            <button onClick={onClose} style={ghostBtnStyle}>Cancel</button>
            <button
              onClick={handleSave}
              disabled={!title.trim() || saving}
              style={{
                ...primaryBtnStyle,
                opacity: !title.trim() || saving ? 0.5 : 1,
                cursor: !title.trim() || saving ? 'not-allowed' : 'pointer',
              }}
            >
              {saving ? 'Saving...' : isEditing ? 'Save Changes' : 'Create Ticket'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function Label({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 6 }}>
      {children}
    </div>
  );
}

const inputStyle: React.CSSProperties = {
  width: '100%', padding: '8px 10px',
  background: 'var(--bg-elevated)',
  border: '1px solid var(--border)',
  borderRadius: 'var(--radius-sm)',
  color: 'var(--text-primary)',
  fontSize: 12,
};

const primaryBtnStyle: React.CSSProperties = {
  padding: '8px 18px',
  background: 'var(--accent)',
  color: 'white',
  border: 'none',
  borderRadius: 'var(--radius-sm)',
  fontSize: 12, fontWeight: 700,
  cursor: 'pointer',
  boxShadow: '0 2px 8px var(--accent-glow)',
};

const ghostBtnStyle: React.CSSProperties = {
  padding: '7px 14px',
  background: 'var(--bg-elevated)',
  color: 'var(--text-secondary)',
  border: '1px solid var(--border)',
  borderRadius: 'var(--radius-sm)',
  fontSize: 12, fontWeight: 500,
  cursor: 'pointer',
  display: 'flex', alignItems: 'center', gap: 5,
};

const dangerBtnStyle: React.CSSProperties = {
  padding: '5px 12px',
  background: 'var(--red-light)',
  color: 'var(--red)',
  border: '1px solid var(--red)',
  borderRadius: 'var(--radius-sm)',
  fontSize: 11, fontWeight: 600,
  cursor: 'pointer',
};
