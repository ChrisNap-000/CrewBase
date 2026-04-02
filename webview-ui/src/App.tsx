import React, { useState, useEffect, useCallback } from 'react';
import { useVsCode } from './hooks/useVsCode';
import { initFirebase, useRealtimeTickets } from './hooks/useFirebase';
import { AppState, Ticket } from './types';
import { BoardView } from './components/BoardView';
import { Header } from './components/Header';
import { TicketModal } from './components/TicketModal';
import { SetupScreen } from './components/SetupScreen';
import { LoadingScreen } from './components/LoadingScreen';
import {
  collection, addDoc, updateDoc, deleteDoc, doc, setDoc, getDoc, getFirestore
} from 'firebase/firestore';

const initialState: AppState = {
  isConfigured: false,
  firebaseConfig: null,
  repoId: null,
  remoteUrl: null,
  collaborators: [],
  currentUser: null,
  tickets: [],
  buckets: [],
  isLoading: true,
};

export default function App() {
  const { postMessage } = useVsCode();
  const [state, setState] = useState<AppState>(initialState);
  const [ticketModal, setTicketModal] = useState<{
    open: boolean;
    ticket?: Ticket;
    defaultBucket?: string;
  }>({ open: false });
  const [view, setView] = useState<'board' | 'list'>('board');

  // Listen for messages from VS Code extension host
  useEffect(() => {
    const handler = (event: MessageEvent) => {
      const msg = event.data;
      switch (msg.type) {
        case 'init': {
          const { isConfigured, firebaseConfig, repoId, collaborators, currentUser, remoteUrl } = msg.payload;
          if (isConfigured && firebaseConfig) {
            initFirebase(firebaseConfig);
          }
          setState(prev => ({
            ...prev,
            isConfigured,
            firebaseConfig,
            repoId,
            remoteUrl,
            collaborators: collaborators || [],
            currentUser,
            isLoading: false,
            buckets: prev.buckets.length ? prev.buckets : ['Pending Action', 'Scheduled', 'In Progress', 'Roadblock', 'Completed'],
          }));
          break;
        }
        case 'openNewTicket':
          setTicketModal({ open: true });
          break;
        case 'error':
          console.error('CrewBase error:', msg.message);
          break;
      }
    };

    window.addEventListener('message', handler);
    postMessage({ type: 'ready' });
    return () => window.removeEventListener('message', handler);
  }, []);

  // Real-time Firebase listeners
  useRealtimeTickets(
    state.repoId,
    (tickets) => setState(prev => ({ ...prev, tickets })),
    (buckets) => setState(prev => ({ ...prev, buckets }))
  );

  // Ticket CRUD via Firebase directly from UI (real-time updates mean no need to go through extension host)
  const handleCreateTicket = useCallback(async (ticketData: Partial<Ticket>) => {
    if (!state.repoId) return;
    const { getDb } = await import('./hooks/useFirebase');
    const db = getDb();
    if (!db) return;
    await addDoc(collection(db, 'repos', state.repoId, 'tickets'), {
      ...ticketData,
      repoId: state.repoId,
      createdBy: state.currentUser?.login || 'unknown',
      createdAt: new Date().toISOString(),
      source: 'manual',
    });
  }, [state.repoId, state.currentUser]);

  const handleUpdateTicket = useCallback(async (ticketId: string, updates: Partial<Ticket>) => {
    if (!state.repoId) return;
    const { getDb } = await import('./hooks/useFirebase');
    const db = getDb();
    if (!db) return;
    await updateDoc(doc(db, 'repos', state.repoId, 'tickets', ticketId), {
      ...updates,
      updatedAt: new Date().toISOString(),
    });
  }, [state.repoId]);

  const handleDeleteTicket = useCallback(async (ticketId: string) => {
    if (!state.repoId) return;
    const { getDb } = await import('./hooks/useFirebase');
    const db = getDb();
    if (!db) return;
    await deleteDoc(doc(db, 'repos', state.repoId, 'tickets', ticketId));
  }, [state.repoId]);

  const handleMoveToBucket = useCallback(async (ticketId: string, bucket: string) => {
    await handleUpdateTicket(ticketId, { bucket });
  }, [handleUpdateTicket]);

  const handleCreateBucket = useCallback(async (bucketName: string) => {
    if (!state.repoId) return;
    const { getDb } = await import('./hooks/useFirebase');
    const db = getDb();
    if (!db) return;
    const repoRef = doc(db, 'repos', state.repoId);
    const snap = await getDoc(repoRef);
    const existing = snap.exists() ? snap.data().buckets || [] : [];
    if (!existing.includes(bucketName)) {
      await setDoc(repoRef, { buckets: [...existing, bucketName] }, { merge: true });
    }
  }, [state.repoId]);

  const handleDeleteBucket = useCallback(async (bucketName: string) => {
    if (!state.repoId) return;
    const { getDb } = await import('./hooks/useFirebase');
    const db = getDb();
    if (!db) return;
    const repoRef = doc(db, 'repos', state.repoId);
    const snap = await getDoc(repoRef);
    const existing = snap.exists() ? snap.data().buckets || [] : [];
    await setDoc(repoRef, { buckets: existing.filter((b: string) => b !== bucketName) }, { merge: true });
  }, [state.repoId]);

  const handleOpenFile = (filePath: string, lineNumber: number) => {
    postMessage({ type: 'openFile', filePath, lineNumber });
  };

  const handleConfigure = () => {
    postMessage({ type: 'configure' });
  };

  if (state.isLoading) return <LoadingScreen />;

  if (!state.isConfigured) {
    return <SetupScreen onConfigure={handleConfigure} />;
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', overflow: 'hidden' }}>
      <Header
        currentUser={state.currentUser}
        repoUrl={state.remoteUrl}
        collaborators={state.collaborators}
        ticketCount={state.tickets.length}
        view={view}
        onViewChange={setView}
        onNewTicket={() => setTicketModal({ open: true })}
        onExpandPanel={() => postMessage({ type: 'openFullPanel' })}
        onScanFixMe={() => postMessage({ type: 'scanFixMe' })}
      />

      <BoardView
        tickets={state.tickets}
        buckets={state.buckets}
        collaborators={state.collaborators}
        view={view}
        onTicketClick={(ticket) => setTicketModal({ open: true, ticket })}
        onMoveToBucket={handleMoveToBucket}
        onNewTicket={(bucket) => setTicketModal({ open: true, defaultBucket: bucket })}
        onDeleteTicket={handleDeleteTicket}
        onCreateBucket={handleCreateBucket}
        onDeleteBucket={handleDeleteBucket}
        onOpenFile={handleOpenFile}
      />

      {ticketModal.open && (
        <TicketModal
          ticket={ticketModal.ticket}
          defaultBucket={ticketModal.defaultBucket}
          buckets={state.buckets}
          collaborators={state.collaborators}
          currentUser={state.currentUser}
          onSave={async (data) => {
            if (ticketModal.ticket) {
              await handleUpdateTicket(ticketModal.ticket.id, data);
            } else {
              await handleCreateTicket(data);
            }
            setTicketModal({ open: false });
          }}
          onDelete={ticketModal.ticket ? async () => {
            await handleDeleteTicket(ticketModal.ticket!.id);
            setTicketModal({ open: false });
          } : undefined}
          onClose={() => setTicketModal({ open: false })}
          onOpenFile={handleOpenFile}
        />
      )}
    </div>
  );
}
