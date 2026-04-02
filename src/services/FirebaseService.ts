import * as vscode from 'vscode';
import { FIREBASE_CONFIG } from '../config/firebaseConfig';

let _app: any = null;
let _db: any = null;
let _initialized = false;

export class FirebaseService {
  static async initialize(_context: vscode.ExtensionContext) {
    try {
      const { initializeApp, getApps, getApp } = await import('firebase/app');
      const { getFirestore } = await import('firebase/firestore');

      if (getApps().length === 0) {
        _app = initializeApp(FIREBASE_CONFIG);
      } else {
        _app = getApp();
      }
      _db = getFirestore(_app);
      _initialized = true;
      console.log('CrewBase: Firebase initialized');
    } catch (err) {
      console.error('CrewBase: Firebase initialization failed', err);
      vscode.window.showErrorMessage('CrewBase: Failed to initialize Firebase.');
    }
  }

  static get app() {
    return _app;
  }

  static get db() {
    return _db;
  }

  static get isInitialized() {
    return _initialized;
  }

  static getRepoId(repoUrl: string): string {
    return repoUrl
      .replace(/https?:\/\//g, '')
      .replace(/git@/g, '')
      .replace(/\.git$/g, '')
      .replace(/[^a-zA-Z0-9]/g, '_')
      .substring(0, 100);
  }
}
