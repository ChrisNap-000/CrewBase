import React, { useState } from 'react';
import { Calendar, FileCode, MoreHorizontal, Trash2, ExternalLink, Bug } from 'lucide-react';
import { Ticket, Collaborator, TAG_COLORS, getBucketColor } from '../types';
import { format, parseISO, isPast, isToday } from 'date-fns';

interface TicketCardProps {
  ticket: Ticket;
  collaborators: Collaborator[];
  onClick: () => void;
  onDelete: () => void;
  onOpenFile: (filePath: string, lineNumber: number) => void;
  compact?: boolean;
}

export function TicketCard({ ticket, collaborators, onClick, onDelete, onOpenFile, compact = true }: TicketCardProps) {
  const [showMenu, setShowMenu] = useState(false);
  const [hovered, setHovered] = useState(false);

  const assignee = collaborators.find(c => c.login === ticket.assignee);
  const tagStyle = TAG_COLORS[ticket.tag] || TAG_COLORS['chore'];
  const bucketColor = getBucketColor(ticket.bucket);

  const isOverdue = ticket.dueDate && isPast(parseISO(ticket.dueDate)) && !isToday(parseISO(ticket.dueDate));
  const isDueToday = ticket.dueDate && isToday(parseISO(ticket.dueDate));

  const dueDateColor = isOverdue ? 'var(--red)' : isDueToday ? 'var(--yellow)' : 'var(--text-muted)';

  const fileName = ticket.filePath
    ? ticket.filePath.split('/').pop() || ticket.filePath
    : null;

  return (
    <div
      onClick={onClick}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => { setHovered(false); setShowMenu(false); }}
      style={{
        background: hovered ? 'var(--bg-hover)' : 'var(--bg-elevated)',
        border: `1px solid ${hovered ? 'var(--border-light)' : 'var(--border)'}`,
        borderRadius: 'var(--radius)',
        padding: compact ? '9px 10px' : '11px 14px',
        cursor: 'pointer',
        transition: 'all 0.12s ease',
        position: 'relative',
        borderLeft: `3px solid ${bucketColor}`,
      }}
    >
      {/* Top row: tag + menu */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 5 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
          <span style={{
            fontSize: 10, fontWeight: 700, padding: '1px 6px',
            background: tagStyle.bg, color: tagStyle.text,
            border: `1px solid ${tagStyle.border}`,
            borderRadius: 99,
            letterSpacing: '0.02em',
          }}>
            {ticket.tag}
          </span>
          {ticket.source === 'fixme-scanner' && (
            <span title="Auto-created from FIX ME comment" style={{ color: 'var(--red)', display: 'flex' }}>
              <Bug size={10} />
            </span>
          )}
        </div>

        {hovered && (
          <div style={{ position: 'relative' }} onClick={e => e.stopPropagation()}>
            <button
              onClick={() => setShowMenu(!showMenu)}
              style={{
                width: 20, height: 20, background: 'transparent',
                color: 'var(--text-secondary)', border: 'none', borderRadius: 4,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                cursor: 'pointer',
              }}
            >
              <MoreHorizontal size={13} />
            </button>
            {showMenu && (
              <div style={{
                position: 'absolute', right: 0, top: 22, zIndex: 50,
                background: 'var(--bg-elevated)', border: '1px solid var(--border)',
                borderRadius: 'var(--radius-sm)', boxShadow: 'var(--shadow-lg)',
                minWidth: 120, animation: 'fadeIn 0.12s ease',
              }}>
                {ticket.filePath && (
                  <MenuItem
                    icon={<ExternalLink size={11} />}
                    label="Go to file"
                    onClick={() => onOpenFile(ticket.filePath!, ticket.lineNumber || 1)}
                  />
                )}
                <MenuItem
                  icon={<Trash2 size={11} />}
                  label="Delete"
                  onClick={onDelete}
                  danger
                />
              </div>
            )}
          </div>
        )}
      </div>

      {/* Title */}
      <div style={{
        fontSize: 12, fontWeight: 600, color: 'var(--text-primary)',
        lineHeight: 1.35, marginBottom: compact ? 6 : 8,
        overflow: 'hidden', display: '-webkit-box',
        WebkitLineClamp: 2, WebkitBoxOrient: 'vertical',
      }}>
        {ticket.title}
      </div>

      {/* Description (list view only) */}
      {!compact && ticket.description && (
        <div style={{
          fontSize: 11, color: 'var(--text-secondary)',
          lineHeight: 1.45, marginBottom: 8,
          overflow: 'hidden', display: '-webkit-box',
          WebkitLineClamp: 2, WebkitBoxOrient: 'vertical',
        }}>
          {ticket.description}
        </div>
      )}

      {/* File reference */}
      {ticket.filePath && (
        <div
          style={{
            display: 'flex', alignItems: 'center', gap: 4,
            fontSize: 10, color: 'var(--text-muted)',
            fontFamily: 'var(--font-mono)',
            marginBottom: 6,
            cursor: 'pointer',
          }}
          onClick={e => { e.stopPropagation(); onOpenFile(ticket.filePath!, ticket.lineNumber || 1); }}
          title={`${ticket.filePath}:${ticket.lineNumber}`}
        >
          <FileCode size={10} />
          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: 130 }}>
            {fileName}:{ticket.lineNumber}
          </span>
        </div>
      )}

      {/* Bottom row: assignee + due date */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 4 }}>
        {assignee ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
            {assignee.avatar_url ? (
              <img src={assignee.avatar_url} className="avatar" alt={assignee.login} style={{ width: 18, height: 18 }} />
            ) : (
              <div className="avatar-placeholder" style={{ width: 18, height: 18, fontSize: 8 }}>
                {assignee.login[0].toUpperCase()}
              </div>
            )}
            <span style={{ fontSize: 10, color: 'var(--text-secondary)', fontWeight: 500 }}>
              {assignee.name || assignee.login}
            </span>
          </div>
        ) : (
          <div style={{ fontSize: 10, color: 'var(--text-muted)' }}>Unassigned</div>
        )}

        {ticket.dueDate && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 3, color: dueDateColor, fontSize: 10 }}>
            <Calendar size={10} />
            <span style={{ fontWeight: isOverdue || isDueToday ? 600 : 400 }}>
              {isOverdue ? 'Overdue' : isDueToday ? 'Today' : format(parseISO(ticket.dueDate), 'MMM d')}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

function MenuItem({ icon, label, onClick, danger }: { icon: React.ReactNode; label: string; onClick: () => void; danger?: boolean }) {
  return (
    <button
      onClick={onClick}
      style={{
        width: '100%', padding: '7px 10px',
        background: 'transparent',
        color: danger ? 'var(--red)' : 'var(--text-secondary)',
        display: 'flex', alignItems: 'center', gap: 7,
        fontSize: 12, fontWeight: 500,
        border: 'none', textAlign: 'left', cursor: 'pointer',
        transition: 'all 0.1s',
      }}
      onMouseEnter={e => {
        (e.currentTarget as HTMLElement).style.background = danger ? 'var(--red-light)' : 'var(--bg-hover)';
        (e.currentTarget as HTMLElement).style.color = danger ? 'var(--red)' : 'var(--text-primary)';
      }}
      onMouseLeave={e => {
        (e.currentTarget as HTMLElement).style.background = 'transparent';
        (e.currentTarget as HTMLElement).style.color = danger ? 'var(--red)' : 'var(--text-secondary)';
      }}
    >
      {icon} {label}
    </button>
  );
}
