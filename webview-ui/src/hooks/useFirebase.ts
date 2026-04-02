import { useEffect, useRef } from 'react';
import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getFirestore,
  collection,
  onSnapshot,
  doc,
  query,
  orderBy,
  Firestore,
} from 'firebase/firestore';
import {
  getAuth,
  signInWithCredential,
  signOut,
  GithubAuthProvider,
  Auth,
} from 'firebase/auth';

let db: Firestore | null = null;
let auth: Auth | null = null;

export function initFirebase(config: any) {
  try {
    const app = getApps().length === 0 ? initializeApp(config) : getApp();
    db = getFirestore(app);
    auth = getAuth(app);
    return db;
  } catch (err) {
    console.error('Firebase init error', err);
    return null;
  }
}

export async function signInToFirebase(githubToken: string): Promise<void> {
  if (!auth) throw new Error('Firebase not initialized');
  const credential = GithubAuthProvider.credential(githubToken);
  await signInWithCredential(auth, credential);
}

export async function signOutFirebase(): Promise<void> {
  if (!auth) return;
  await signOut(auth);
  db = null;
  auth = null;
}

export function getDb() {
  return db;
}

export function useRealtimeTickets(
  repoId: string | null,
  isAuthReady: boolean,
  onTickets: (tickets: any[]) => void,
  onBuckets: (buckets: string[]) => void
) {
  const unsubTickets = useRef<(() => void) | null>(null);
  const unsubRepo = useRef<(() => void) | null>(null);

  useEffect(() => {
    if (!repoId || !db || !isAuthReady) return;

    const ticketsQ = query(
      collection(db, 'repos', repoId, 'tickets'),
      orderBy('createdAt', 'desc')
    );
    unsubTickets.current = onSnapshot(ticketsQ, (snap) => {
      const tickets = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      onTickets(tickets);
    });

    unsubRepo.current = onSnapshot(doc(db, 'repos', repoId), (snap) => {
      if (snap.exists()) {
        const data = snap.data();
        if (data.buckets) onBuckets(data.buckets);
      }
    });

    return () => {
      unsubTickets.current?.();
      unsubRepo.current?.();
    };
  }, [repoId, isAuthReady]);
}
