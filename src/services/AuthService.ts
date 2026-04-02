import * as vscode from 'vscode';
import { FirebaseService } from './FirebaseService';

let _githubToken: string | null = null;
let _currentUser: any | null = null;

export class AuthService {
  // Called once on extension activate. Gets (or requests) a GitHub session via VS Code's
  // built-in auth provider, then uses that token to sign into Firebase.
  static async initialize(context: vscode.ExtensionContext): Promise<boolean> {
    try {
      // Try to get an existing session silently first
      let session = await vscode.authentication.getSession(
        'github',
        ['read:user', 'repo'],
        { createIfNone: false }
      );

      // If no session exists, prompt the user
      if (!session) {
        session = await vscode.authentication.getSession(
          'github',
          ['read:user', 'repo'],
          { createIfNone: true }
        );
      }

      if (!session) {
        return false;
      }

      _githubToken = session.accessToken;
      await context.secrets.store('crewbase.githubToken', _githubToken);
      await AuthService.signInToFirebase(_githubToken);
      return true;
    } catch (err) {
      console.error('CrewBase: Auth initialization failed', err);
      return false;
    }
  }

  // Signs the extension host's Firebase instance in using the GitHub OAuth token.
  static async signInToFirebase(githubToken: string): Promise<void> {
    try {
      const { getAuth, GithubAuthProvider, signInWithCredential } = await import('firebase/auth');
      const auth = getAuth(FirebaseService.app);
      const credential = GithubAuthProvider.credential(githubToken);
      const result = await signInWithCredential(auth, credential);
      _currentUser = result.user;
      console.log('CrewBase: Firebase Auth signed in as', _currentUser?.uid);
    } catch (err) {
      console.error('CrewBase: Firebase sign-in failed', err);
      throw err;
    }
  }

  static async signOut(context: vscode.ExtensionContext): Promise<void> {
    try {
      const { getAuth, signOut } = await import('firebase/auth');
      const auth = getAuth(FirebaseService.app);
      await signOut(auth);
    } catch {
      // Ignore sign-out errors
    }
    _githubToken = null;
    _currentUser = null;
    await context.secrets.delete('crewbase.githubToken');
  }

  static get githubToken(): string | null {
    return _githubToken;
  }

  static get currentUser(): any | null {
    return _currentUser;
  }

  static get isAuthenticated(): boolean {
    return _currentUser !== null;
  }
}
