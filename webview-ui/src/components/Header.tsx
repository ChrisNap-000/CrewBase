import React, { useState } from 'react';
import { Maximize2, Plus, RefreshCw, Bug, LayoutGrid, List, Users } from 'lucide-react';
import { Collaborator } from '../types';

interface HeaderProps {
  currentUser: Collaborator | null;
  repoUrl: string | null;
  collaborators: Collaborator[];
  ticketCount: number;
  view: 'board' | 'list';
  onViewChange: (v: 'board' | 'list') => void;
  onNewTicket: () => void;
  onExpandPanel: () => void;
  onScanFixMe: () => void;
}

export function Header({
  currentUser, repoUrl, collaborators, ticketCount,
  view, onViewChange, onNewTicket, onExpandPanel, onScanFixMe
}: HeaderProps) {
  const [showCollaborators, setShowCollaborators] = useState(false);

  const repoName = repoUrl
    ? repoUrl.split('/').slice(-2).join('/').replace('.git', '')
    : 'Local Repo';

  return (
    <div style={{
      background: 'var(--bg-surface)',
      borderBottom: '1px solid var(--border)',
      flexShrink: 0,
    }}>
      {/* Top bar */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '10px 12px 8px',
        gap: 8,
      }}>
        {/* Logo + Repo */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
          <div style={{
            width: 28, height: 28,
            background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
            borderRadius: 8,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 13, fontWeight: 700, color: 'white', flexShrink: 0,
            boxShadow: '0 2px 8px rgba(99,102,241,0.4)',
          }}>C</div>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontWeight: 700, fontSize: 13, color: 'var(--text-primary)', letterSpacing: '-0.01em' }}>
              CrewBase
            </div>
            <div style={{
              fontSize: 10, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)',
              overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: 120,
            }}>
              {repoName}
            </div>
          </div>
        </div>

        {/* Actions */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          <IconBtn title="Scan FIX ME comments" onClick={onScanFixMe}>
            <Bug size={14} />
          </IconBtn>
          <IconBtn title="Expand to full panel" onClick={onExpandPanel}>
            <Maximize2 size={14} />
          </IconBtn>
          {currentUser && (
            <div
              title={currentUser.name}
              style={{ cursor: 'default' }}
            >
              {currentUser.avatar_url ? (
                <img src={currentUser.avatar_url} className="avatar" alt={currentUser.login} style={{ width: 26, height: 26 }} />
              ) : (
                <div className="avatar-placeholder" style={{ width: 26, height: 26 }}>
                  {currentUser.login[0].toUpperCase()}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Stats + Controls */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0 12px 10px',
      }}>
        {/* Stats */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Chip label={`${ticketCount} tickets`} color="var(--accent)" />
          <div
            style={{
              display: 'flex', alignItems: 'center', gap: 4, cursor: 'pointer',
              color: 'var(--text-secondary)', fontSize: 11,
            }}
            onClick={() => setShowCollaborators(!showCollaborators)}
          >
            <Users size={11} />
            <span>{collaborators.length} members</span>
          </div>
        </div>

        {/* Controls */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          {/* View toggle */}
          <div style={{
            display: 'flex', background: 'var(--bg-elevated)',
            borderRadius: 'var(--radius-sm)', padding: 2, gap: 1,
            border: '1px solid var(--border)',
          }}>
            <ViewBtn active={view === 'board'} onClick={() => onViewChange('board')} title="Board view">
              <LayoutGrid size={12} />
            </ViewBtn>
            <ViewBtn active={view === 'list'} onClick={() => onViewChange('list')} title="List view">
              <List size={12} />
            </ViewBtn>
          </div>

          {/* New Ticket */}
          <button
            onClick={onNewTicket}
            style={{
              display: 'flex', alignItems: 'center', gap: 4,
              background: 'var(--accent)', color: 'white',
              border: 'none', borderRadius: 'var(--radius-sm)',
              padding: '5px 10px', fontSize: 12, fontWeight: 600,
              cursor: 'pointer',
              boxShadow: '0 2px 8px var(--accent-glow)',
            }}
          >
            <Plus size={13} strokeWidth={2.5} />
            New
          </button>
        </div>
      </div>

      {/* Collaborators dropdown */}
      {showCollaborators && collaborators.length > 0 && (
        <div style={{
          position: 'absolute', top: 80, right: 12, zIndex: 100,
          background: 'var(--bg-elevated)', border: '1px solid var(--border)',
          borderRadius: 'var(--radius)', padding: 8, minWidth: 180,
          boxShadow: 'var(--shadow-lg)', animation: 'fadeIn 0.15s ease',
        }}>
          <div style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 8, padding: '0 4px' }}>
            Team Members
          </div>
          {collaborators.map(c => (
            <div key={c.login} style={{
              display: 'flex', alignItems: 'center', gap: 8,
              padding: '5px 6px', borderRadius: 6,
            }}>
              {c.avatar_url ? (
                <img src={c.avatar_url} className="avatar" alt={c.login} />
              ) : (
                <div className="avatar-placeholder">{c.login[0].toUpperCase()}</div>
              )}
              <div>
                <div style={{ fontSize: 12, fontWeight: 500, color: 'var(--text-primary)' }}>{c.name}</div>
                <div style={{ fontSize: 10, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>@{c.login}</div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function IconBtn({ children, title, onClick }: { children: React.ReactNode; title: string; onClick?: () => void }) {
  return (
    <button
      title={title}
      onClick={onClick}
      style={{
        width: 28, height: 28,
        background: 'transparent',
        color: 'var(--text-secondary)',
        borderRadius: 'var(--radius-sm)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        border: '1px solid transparent',
      }}
      onMouseEnter={e => {
        (e.currentTarget as HTMLElement).style.background = 'var(--bg-elevated)';
        (e.currentTarget as HTMLElement).style.color = 'var(--text-primary)';
        (e.currentTarget as HTMLElement).style.borderColor = 'var(--border)';
      }}
      onMouseLeave={e => {
        (e.currentTarget as HTMLElement).style.background = 'transparent';
        (e.currentTarget as HTMLElement).style.color = 'var(--text-secondary)';
        (e.currentTarget as HTMLElement).style.borderColor = 'transparent';
      }}
    >
      {children}
    </button>
  );
}

function ViewBtn({ children, active, onClick, title }: { children: React.ReactNode; active: boolean; onClick: () => void; title?: string }) {
  return (
    <button
      title={title}
      onClick={onClick}
      style={{
        padding: '4px 6px',
        background: active ? 'var(--bg-hover)' : 'transparent',
        color: active ? 'var(--text-primary)' : 'var(--text-muted)',
        borderRadius: 4,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        border: 'none',
        transition: 'all 0.1s',
      }}
    >
      {children}
    </button>
  );
}

function Chip({ label, color }: { label: string; color: string }) {
  return (
    <div style={{
      fontSize: 10, fontWeight: 600, color, padding: '2px 7px',
      background: `${color}18`, borderRadius: 99,
      border: `1px solid ${color}30`,
    }}>
      {label}
    </div>
  );
}
