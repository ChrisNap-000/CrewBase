import React, { useState, useEffect, useCallback } from 'react';
import { useVsCode } from './hooks/useVsCode';
import { initFirebase, signInToFirebase, signOutFirebase, useRealtimeTickets } from './hooks/useFirebase';
import { FIREBASE_CONFIG } from './config/firebaseConfig';
import { AppState, Ticket } from './types';
import { BoardView } from './components/BoardView';
import { Header } from './components/Header';
import { TicketModal } from './components/TicketModal';
import { SetupScreen } from './components/SetupScreen';
import { LoadingScreen } from './components/LoadingScreen';
import {
  collection, addDoc, updateDoc, deleteDoc, doc, setDoc, getDoc
} from 'firebase/firestore';

const initialState: AppState = {
  isAuthenticated: false,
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
  const [isAuthReady, setIsAuthReady] = useState(false);
  const [ticketModal, setTicketModal] = useState<{
    open: boolean;
    ticket?: Ticket;
    defaultBucket?: string;
  }>({ open: false });
  const [view, setView] = useState<'board' | 'list'>('board');

  // Listen for messages from VS Code extension host
  useEffect(() => {
    const handler = async (event: MessageEvent) => {
      const msg = event.data;
      switch (msg.type) {
        case 'init': {
          const { isAuthenticated, githubToken, repoId, collaborators, currentUser, remoteUrl } = msg.payload;

          // Update non-repo state immediately (shows board or setup screen)
          setState(prev => ({
            ...prev,
            isAuthenticated,
            repoId: null, // Hold off on repoId until Firebase Auth is ready
            remoteUrl,
            collaborators: collaborators || [],
            currentUser,
            isLoading: false,
            buckets: prev.buckets.length ? prev.buckets : ['Pending Action', 'Scheduled', 'In Progress', 'Roadblock', 'Completed'],
          }));

          if (isAuthenticated && githubToken) {
            try {
              initFirebase(FIREBASE_CONFIG);
              await signInToFirebase(githubToken);
              setIsAuthReady(true);
              // Now it's safe to start Firestore listeners
              setState(prev => ({ ...prev, repoId }));
            } catch (err) {
              console.error('CrewBase: Firebase sign-in failed', err);
            }
          }
          break;
        }

        case 'signedOut':
          await signOutFirebase();
          setIsAuthReady(false);
          setState(prev => ({
            ...prev,
            isAuthenticated: false,
            repoId: null,
            currentUser: null,
            collaborators: [],
            tickets: [],
          }));
          break;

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

  // Real-time Firebase listeners — only start after Firebase Auth is ready
  useRealtimeTickets(
    state.repoId,
    isAuthReady,
    (tickets) => setState(prev => ({ ...prev, tickets })),
    (buckets) => setState(prev => ({ ...prev, buckets }))
  );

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

  const handleSignIn = () => {
    postMessage({ type: 'signIn' });
  };

  const handleSignOut = () => {
    postMessage({ type: 'signOut' });
  };

  if (state.isLoading) return <LoadingScreen />;

  if (!state.isAuthenticated) {
    return <SetupScreen onSignIn={handleSignIn} />;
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
        onSignOut={handleSignOut}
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
