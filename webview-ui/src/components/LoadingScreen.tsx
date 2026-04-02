import React from 'react';

export function LoadingScreen() {
  return (
    <div style={{
      height: '100vh', display: 'flex', flexDirection: 'column',
      alignItems: 'center', justifyContent: 'center',
      background: 'var(--bg-base)', gap: 14,
    }}>
      <div style={{
        width: 40, height: 40,
        background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
        borderRadius: 12,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontSize: 16, fontWeight: 800, color: 'white',
        boxShadow: '0 4px 20px rgba(99,102,241,0.4)',
        animation: 'pulse-dot 1.5s ease-in-out infinite',
      }}>C</div>
      <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Loading CrewBase...</div>
    </div>
  );
}
