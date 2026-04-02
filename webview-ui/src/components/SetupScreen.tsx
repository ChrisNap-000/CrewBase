import React from 'react';
import { Settings, Zap, Users, Bug, RefreshCw } from 'lucide-react';

export function SetupScreen({ onConfigure }: { onConfigure: () => void }) {
  return (
    <div style={{
      height: '100vh', display: 'flex', flexDirection: 'column',
      alignItems: 'center', justifyContent: 'center',
      padding: '24px 20px', textAlign: 'center',
      background: 'var(--bg-base)',
    }}>
      {/* Logo */}
      <div style={{
        width: 52, height: 52,
        background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
        borderRadius: 16,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontSize: 22, fontWeight: 800, color: 'white',
        boxShadow: '0 4px 24px rgba(99,102,241,0.45)',
        marginBottom: 14,
        letterSpacing: '-0.02em',
      }}>C</div>

      <div style={{ fontWeight: 800, fontSize: 18, color: 'var(--text-primary)', letterSpacing: '-0.02em', marginBottom: 4 }}>
        CrewBase
      </div>
      <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginBottom: 28, maxWidth: 220 }}>
        Team ticket tracking, right inside VS Code
      </div>

      {/* Features */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 28, width: '100%', maxWidth: 260 }}>
        <Feature icon={<Zap size={13} color="#6366f1" />} text="Real-time sync across your team" />
        <Feature icon={<Bug size={13} color="#ef4444" />} text="Auto-detect FIX ME comments" />
        <Feature icon={<Users size={13} color="#22c55e" />} text="Assign tickets to collaborators" />
        <Feature icon={<RefreshCw size={13} color="#f59e0b" />} text="Kanban board with custom columns" />
      </div>

      <button
        onClick={onConfigure}
        style={{
          display: 'flex', alignItems: 'center', gap: 8,
          padding: '11px 22px',
          background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
          color: 'white', border: 'none',
          borderRadius: 10, fontSize: 13, fontWeight: 700,
          cursor: 'pointer',
          boxShadow: '0 4px 20px rgba(99,102,241,0.4)',
          letterSpacing: '-0.01em',
          transition: 'all 0.15s',
        }}
      >
        <Settings size={14} />
        Configure CrewBase
      </button>

      <div style={{ marginTop: 16, fontSize: 10, color: 'var(--text-muted)', maxWidth: 220 }}>
        You'll need a Firebase project and a GitHub token to get started
      </div>
    </div>
  );
}

function Feature({ icon, text }: { icon: React.ReactNode; text: string }) {
  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: 10,
      padding: '8px 12px',
      background: 'var(--bg-surface)',
      border: '1px solid var(--border)',
      borderRadius: 8, textAlign: 'left',
    }}>
      <div style={{
        width: 26, height: 26,
        background: 'var(--bg-elevated)',
        borderRadius: 7,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        flexShrink: 0,
      }}>
        {icon}
      </div>
      <span style={{ fontSize: 11, color: 'var(--text-secondary)', fontWeight: 500 }}>{text}</span>
    </div>
  );
}
