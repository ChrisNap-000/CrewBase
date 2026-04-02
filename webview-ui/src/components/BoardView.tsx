import React, { useState } from 'react';
import { Plus, Trash2, GripVertical } from 'lucide-react';
import { Ticket, Collaborator, getBucketColor } from '../types';
import { TicketCard } from './TicketCard';

interface BoardViewProps {
  tickets: Ticket[];
  buckets: string[];
  collaborators: Collaborator[];
  view: 'board' | 'list';
  onTicketClick: (ticket: Ticket) => void;
  onMoveToBucket: (ticketId: string, bucket: string) => void;
  onNewTicket: (bucket: string) => void;
  onDeleteTicket: (ticketId: string) => void;
  onCreateBucket: (name: string) => void;
  onDeleteBucket: (name: string) => void;
  onOpenFile: (filePath: string, lineNumber: number) => void;
}

export function BoardView({
  tickets, buckets, collaborators, view,
  onTicketClick, onMoveToBucket, onNewTicket,
  onDeleteTicket, onCreateBucket, onDeleteBucket, onOpenFile,
}: BoardViewProps) {
  const [dragging, setDragging] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState<string | null>(null);
  const [addingBucket, setAddingBucket] = useState(false);
  const [newBucketName, setNewBucketName] = useState('');

  const ticketsByBucket = (bucket: string) =>
    tickets.filter(t => t.bucket === bucket);

  const handleDragStart = (e: React.DragEvent, ticketId: string) => {
    setDragging(ticketId);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e: React.DragEvent, bucket: string) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    setDragOver(bucket);
  };

  const handleDrop = (e: React.DragEvent, bucket: string) => {
    e.preventDefault();
    if (dragging) {
      onMoveToBucket(dragging, bucket);
    }
    setDragging(null);
    setDragOver(null);
  };

  const handleDragEnd = () => {
    setDragging(null);
    setDragOver(null);
  };

  const handleAddBucket = () => {
    const name = newBucketName.trim();
    if (name) {
      onCreateBucket(name);
      setNewBucketName('');
      setAddingBucket(false);
    }
  };

  if (view === 'list') {
    return <ListView tickets={tickets} collaborators={collaborators} buckets={buckets} onTicketClick={onTicketClick} onMoveToBucket={onMoveToBucket} onDeleteTicket={onDeleteTicket} onOpenFile={onOpenFile} />;
  }

  return (
    <div style={{
      flex: 1,
      overflowX: 'auto',
      overflowY: 'hidden',
      display: 'flex',
      flexDirection: 'column',
      padding: '0',
    }}>
      <div style={{
        display: 'flex',
        gap: 10,
        padding: '12px 12px 12px',
        height: '100%',
        overflowX: 'auto',
        overflowY: 'hidden',
        alignItems: 'flex-start',
      }}>
        {buckets.map(bucket => {
          const bucketTickets = ticketsByBucket(bucket);
          const color = getBucketColor(bucket);
          const isOver = dragOver === bucket;

          return (
            <div
              key={bucket}
              onDragOver={e => handleDragOver(e, bucket)}
              onDrop={e => handleDrop(e, bucket)}
              onDragLeave={() => setDragOver(null)}
              style={{
                display: 'flex',
                flexDirection: 'column',
                minWidth: 240,
                width: 240,
                maxHeight: '100%',
                background: isOver ? 'var(--bg-hover)' : 'var(--bg-surface)',
                border: `1px solid ${isOver ? color + '60' : 'var(--border)'}`,
                borderRadius: 'var(--radius-lg)',
                transition: 'all 0.15s ease',
                boxShadow: isOver ? `0 0 0 2px ${color}30` : 'none',
              }}
            >
              {/* Column Header */}
              <div style={{
                padding: '10px 12px 8px',
                borderBottom: '1px solid var(--border)',
                flexShrink: 0,
              }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                    <div style={{
                      width: 8, height: 8, borderRadius: '50%',
                      background: color,
                      boxShadow: `0 0 6px ${color}80`,
                    }} />
                    <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-primary)', letterSpacing: '-0.01em' }}>
                      {bucket}
                    </span>
                    <span style={{
                      fontSize: 10, fontWeight: 700,
                      color: color,
                      background: `${color}18`,
                      border: `1px solid ${color}30`,
                      borderRadius: 99,
                      padding: '1px 6px',
                      minWidth: 18, textAlign: 'center',
                    }}>
                      {bucketTickets.length}
                    </span>
                  </div>
                  <div style={{ display: 'flex', gap: 2 }}>
                    <SmallBtn title="Add ticket" onClick={() => onNewTicket(bucket)}>
                      <Plus size={12} />
                    </SmallBtn>
                    <SmallBtn title="Delete column" onClick={() => onDeleteBucket(bucket)} danger>
                      <Trash2 size={11} />
                    </SmallBtn>
                  </div>
                </div>
              </div>

              {/* Ticket List */}
              <div style={{
                flex: 1,
                overflowY: 'auto',
                padding: '8px',
                display: 'flex',
                flexDirection: 'column',
                gap: 6,
              }}>
                {bucketTickets.map(ticket => (
                  <div
                    key={ticket.id}
                    draggable
                    onDragStart={e => handleDragStart(e, ticket.id)}
                    onDragEnd={handleDragEnd}
                    style={{
                      opacity: dragging === ticket.id ? 0.4 : 1,
                      cursor: 'grab',
                      animation: 'fadeIn 0.15s ease',
                    }}
                  >
                    <TicketCard
                      ticket={ticket}
                      collaborators={collaborators}
                      onClick={() => onTicketClick(ticket)}
                      onDelete={() => onDeleteTicket(ticket.id)}
                      onOpenFile={onOpenFile}
                      compact
                    />
                  </div>
                ))}

                {bucketTickets.length === 0 && (
                  <div
                    onClick={() => onNewTicket(bucket)}
                    style={{
                      padding: '20px 12px',
                      textAlign: 'center',
                      color: 'var(--text-muted)',
                      fontSize: 11,
                      borderRadius: 8,
                      border: '1.5px dashed var(--border)',
                      cursor: 'pointer',
                      transition: 'all 0.15s',
                    }}
                    onMouseEnter={e => {
                      (e.currentTarget as HTMLElement).style.borderColor = color;
                      (e.currentTarget as HTMLElement).style.color = color;
                    }}
                    onMouseLeave={e => {
                      (e.currentTarget as HTMLElement).style.borderColor = 'var(--border)';
                      (e.currentTarget as HTMLElement).style.color = 'var(--text-muted)';
                    }}
                  >
                    + Add ticket
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {/* Add Column */}
        <div style={{ minWidth: 200, flexShrink: 0 }}>
          {addingBucket ? (
            <div style={{
              background: 'var(--bg-surface)',
              border: '1px solid var(--border)',
              borderRadius: 'var(--radius-lg)',
              padding: 12,
            }}>
              <input
                autoFocus
                value={newBucketName}
                onChange={e => setNewBucketName(e.target.value)}
                onKeyDown={e => {
                  if (e.key === 'Enter') handleAddBucket();
                  if (e.key === 'Escape') { setAddingBucket(false); setNewBucketName(''); }
                }}
                placeholder="Column name..."
                style={{
                  width: '100%', padding: '7px 10px',
                  background: 'var(--bg-elevated)',
                  border: '1px solid var(--border-light)',
                  borderRadius: 'var(--radius-sm)',
                  color: 'var(--text-primary)', fontSize: 12,
                  marginBottom: 8,
                }}
              />
              <div style={{ display: 'flex', gap: 6 }}>
                <button
                  onClick={handleAddBucket}
                  style={{
                    flex: 1, padding: '6px', background: 'var(--accent)',
                    color: 'white', borderRadius: 'var(--radius-sm)',
                    fontSize: 12, fontWeight: 600,
                  }}
                >Add</button>
                <button
                  onClick={() => { setAddingBucket(false); setNewBucketName(''); }}
                  style={{
                    flex: 1, padding: '6px', background: 'var(--bg-elevated)',
                    color: 'var(--text-secondary)', borderRadius: 'var(--radius-sm)',
                    fontSize: 12,
                  }}
                >Cancel</button>
              </div>
            </div>
          ) : (
            <button
              onClick={() => setAddingBucket(true)}
              style={{
                width: '100%', padding: '10px 14px',
                background: 'transparent',
                border: '1.5px dashed var(--border)',
                borderRadius: 'var(--radius-lg)',
                color: 'var(--text-muted)',
                fontSize: 12, fontWeight: 600,
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
                transition: 'all 0.15s',
              }}
              onMouseEnter={e => {
                (e.currentTarget as HTMLElement).style.borderColor = 'var(--accent)';
                (e.currentTarget as HTMLElement).style.color = 'var(--accent)';
                (e.currentTarget as HTMLElement).style.background = 'var(--accent-light)';
              }}
              onMouseLeave={e => {
                (e.currentTarget as HTMLElement).style.borderColor = 'var(--border)';
                (e.currentTarget as HTMLElement).style.color = 'var(--text-muted)';
                (e.currentTarget as HTMLElement).style.background = 'transparent';
              }}
            >
              <Plus size={13} /> Add Column
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function ListView({ tickets, collaborators, buckets, onTicketClick, onMoveToBucket, onDeleteTicket, onOpenFile }: any) {
  const [filterBucket, setFilterBucket] = useState<string>('all');

  const filtered = filterBucket === 'all' ? tickets : tickets.filter((t: Ticket) => t.bucket === filterBucket);

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      {/* Filter bar */}
      <div style={{
        display: 'flex', gap: 6, padding: '8px 12px',
        borderBottom: '1px solid var(--border)',
        overflowX: 'auto', flexShrink: 0,
      }}>
        <FilterChip label="All" active={filterBucket === 'all'} onClick={() => setFilterBucket('all')} />
        {buckets.map((b: string) => (
          <FilterChip key={b} label={b} active={filterBucket === b} onClick={() => setFilterBucket(b)} color={getBucketColor(b)} />
        ))}
      </div>

      <div style={{ flex: 1, overflowY: 'auto', padding: '8px 12px', display: 'flex', flexDirection: 'column', gap: 4 }}>
        {filtered.length === 0 && (
          <div style={{ textAlign: 'center', color: 'var(--text-muted)', fontSize: 12, padding: '32px 0' }}>
            No tickets found
          </div>
        )}
        {filtered.map((ticket: Ticket) => (
          <TicketCard
            key={ticket.id}
            ticket={ticket}
            collaborators={collaborators}
            onClick={() => onTicketClick(ticket)}
            onDelete={() => onDeleteTicket(ticket.id)}
            onOpenFile={onOpenFile}
            compact={false}
          />
        ))}
      </div>
    </div>
  );
}

function FilterChip({ label, active, onClick, color }: { label: string; active: boolean; onClick: () => void; color?: string }) {
  const c = color || 'var(--accent)';
  return (
    <button
      onClick={onClick}
      style={{
        padding: '3px 10px', borderRadius: 99, fontSize: 11, fontWeight: 600,
        background: active ? `${c}20` : 'var(--bg-elevated)',
        color: active ? c : 'var(--text-secondary)',
        border: `1px solid ${active ? c + '50' : 'var(--border)'}`,
        whiteSpace: 'nowrap', flexShrink: 0,
        transition: 'all 0.12s',
      }}
    >
      {label}
    </button>
  );
}

function SmallBtn({ children, title, onClick, danger }: { children: React.ReactNode; title: string; onClick: () => void; danger?: boolean }) {
  return (
    <button
      title={title}
      onClick={onClick}
      style={{
        width: 22, height: 22,
        background: 'transparent',
        color: danger ? 'var(--text-muted)' : 'var(--text-muted)',
        borderRadius: 4,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        border: 'none',
        transition: 'all 0.1s',
      }}
      onMouseEnter={e => {
        (e.currentTarget as HTMLElement).style.background = danger ? 'var(--red-light)' : 'var(--bg-hover)';
        (e.currentTarget as HTMLElement).style.color = danger ? 'var(--red)' : 'var(--text-primary)';
      }}
      onMouseLeave={e => {
        (e.currentTarget as HTMLElement).style.background = 'transparent';
        (e.currentTarget as HTMLElement).style.color = 'var(--text-muted)';
      }}
    >
      {children}
    </button>
  );
}
