import * as vscode from 'vscode';

// Dynamic import wrapper for Firebase (ESM module in CommonJS context)
let _app: any = null;
let _db: any = null;
let _initialized = false;

export class FirebaseService {
  static async initialize(context: vscode.ExtensionContext) {
    const config = vscode.workspace.getConfiguration('crewbase');
    const firebaseConfig = config.get('firebaseConfig') as any;

    if (!firebaseConfig || !firebaseConfig.projectId) {
      console.log('CrewBase: No Firebase config found, skipping initialization');
      return;
    }

    try {
      const { initializeApp, getApps, getApp } = await import('firebase/app');
      const { getFirestore } = await import('firebase/firestore');

      if (getApps().length === 0) {
        _app = initializeApp(firebaseConfig);
      } else {
        _app = getApp();
      }
      _db = getFirestore(_app);
      _initialized = true;
      console.log('CrewBase: Firebase initialized successfully');
    } catch (err) {
      console.error('CrewBase: Firebase initialization failed', err);
      vscode.window.showErrorMessage('CrewBase: Failed to connect to Firebase. Check your configuration.');
    }
  }

  static get db() {
    return _db;
  }

  static get isInitialized() {
    return _initialized;
  }

  // Get or create a project document based on repo remote URL
  static getRepoId(repoUrl: string): string {
    // Normalize the repo URL to a safe Firestore document ID
    return repoUrl
      .replace(/https?:\/\//g, '')
      .replace(/git@/g, '')
      .replace(/\.git$/g, '')
      .replace(/[^a-zA-Z0-9]/g, '_')
      .substring(0, 100);
  }
}
