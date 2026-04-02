import * as vscode from 'vscode';
import * as path from 'path';
import * as fs from 'fs';
import { GitHubService } from '../services/GitHubService';
import { FirebaseService } from '../services/FirebaseService';
import { AuthService } from '../services/AuthService';

export class CrewBaseSidebarProvider implements vscode.WebviewViewProvider {
  private _view?: vscode.WebviewView;
  private context: vscode.ExtensionContext;

  constructor(context: vscode.ExtensionContext) {
    this.context = context;
  }

  resolveWebviewView(
    webviewView: vscode.WebviewView,
    _context: vscode.WebviewViewResolveContext,
    _token: vscode.CancellationToken
  ) {
    this._view = webviewView;

    webviewView.webview.options = {
      enableScripts: true,
      localResourceRoots: [
        vscode.Uri.joinPath(this.context.extensionUri, 'webview-ui', 'dist'),
        vscode.Uri.joinPath(this.context.extensionUri, 'media'),
      ],
    };

    webviewView.webview.html = this.getHtmlContent(webviewView.webview);
    this.setupMessageHandlers(webviewView.webview);
  }

  postMessage(message: any) {
    this._view?.webview.postMessage(message);
  }

  // Exposed so extension.ts can trigger a re-send after sign-in
  async sendInitialDataPublic() {
    if (this._view) {
      await this.sendInitialData(this._view.webview);
    }
  }

  private setupMessageHandlers(webview: vscode.Webview) {
    webview.onDidReceiveMessage(async (message) => {
      switch (message.type) {
        case 'ready':
          await this.sendInitialData(webview);
          break;

        case 'signIn':
          await vscode.commands.executeCommand('crewbase.signIn');
          break;

        case 'signOut':
          await vscode.commands.executeCommand('crewbase.signOut');
          break;

        case 'getTickets':
          await this.sendTickets(webview, message.repoId);
          break;

        case 'createTicket':
          await this.createTicket(webview, message.ticket);
          break;

        case 'updateTicket':
          await this.updateTicket(webview, message.repoId, message.ticketId, message.updates);
          break;

        case 'deleteTicket':
          await this.deleteTicket(webview, message.repoId, message.ticketId);
          break;

        case 'getBuckets':
          await this.sendBuckets(webview, message.repoId);
          break;

        case 'createBucket':
          await this.createBucket(webview, message.repoId, message.bucket);
          break;

        case 'deleteBucket':
          await this.deleteBucket(webview, message.repoId, message.bucketName);
          break;

        case 'openFullPanel':
          vscode.commands.executeCommand('crewbase.openPanel');
          break;

        case 'openFile':
          if (message.filePath && message.lineNumber) {
            const uri = vscode.Uri.file(message.filePath);
            const doc = await vscode.workspace.openTextDocument(uri);
            const editor = await vscode.window.showTextDocument(doc);
            const line = message.lineNumber - 1;
            const range = editor.document.lineAt(line).range;
            editor.selection = new vscode.Selection(range.start, range.end);
            editor.revealRange(range, vscode.TextEditorRevealType.InCenter);
          }
          break;

        case 'showError':
          vscode.window.showErrorMessage(`CrewBase: ${message.message}`);
          break;

        case 'showInfo':
          vscode.window.showInformationMessage(`CrewBase: ${message.message}`);
          break;
      }
    });
  }

  private async sendInitialData(webview: vscode.Webview) {
    const token = AuthService.githubToken;
    const isAuthenticated = AuthService.isAuthenticated;

    const remoteUrl = await GitHubService.getRepoRemoteUrl();
    const repoId = remoteUrl ? FirebaseService.getRepoId(remoteUrl) : null;
    const collaborators = token ? await GitHubService.getCollaborators(token) : [];
    const currentUser = token ? await GitHubService.getCurrentUser(token) : null;

    webview.postMessage({
      type: 'init',
      payload: {
        isAuthenticated,
        githubToken: token,
        repoId,
        remoteUrl,
        collaborators,
        currentUser,
      },
    });
  }

  private async sendTickets(webview: vscode.Webview, repoId: string) {
    if (!FirebaseService.isInitialized || !AuthService.isAuthenticated) return;
    try {
      const { collection, getDocs, query, orderBy } = await import('firebase/firestore');
      const db = FirebaseService.db;
      const q = query(collection(db, 'repos', repoId, 'tickets'), orderBy('createdAt', 'desc'));
      const snapshot = await getDocs(q);
      const tickets = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      webview.postMessage({ type: 'tickets', payload: tickets });
    } catch (err) {
      console.error('Failed to get tickets', err);
    }
  }

  private async createTicket(webview: vscode.Webview, ticket: any) {
    if (!FirebaseService.isInitialized || !AuthService.isAuthenticated) {
      webview.postMessage({ type: 'error', message: 'Not authenticated' });
      return;
    }
    try {
      const { collection, addDoc } = await import('firebase/firestore');
      const db = FirebaseService.db;
      const ref = await addDoc(
        collection(db, 'repos', ticket.repoId, 'tickets'),
        { ...ticket, createdAt: new Date().toISOString() }
      );
      webview.postMessage({ type: 'ticketCreated', payload: { id: ref.id, ...ticket } });
    } catch (err) {
      console.error('Failed to create ticket', err);
    }
  }

  private async updateTicket(webview: vscode.Webview, repoId: string, ticketId: string, updates: any) {
    if (!FirebaseService.isInitialized || !AuthService.isAuthenticated) return;
    try {
      const { doc, updateDoc } = await import('firebase/firestore');
      const db = FirebaseService.db;
      await updateDoc(doc(db, 'repos', repoId, 'tickets', ticketId), {
        ...updates,
        updatedAt: new Date().toISOString(),
      });
      webview.postMessage({ type: 'ticketUpdated', payload: { ticketId, updates } });
    } catch (err) {
      console.error('Failed to update ticket', err);
    }
  }

  private async deleteTicket(webview: vscode.Webview, repoId: string, ticketId: string) {
    if (!FirebaseService.isInitialized || !AuthService.isAuthenticated) return;
    try {
      const { doc, deleteDoc } = await import('firebase/firestore');
      const db = FirebaseService.db;
      await deleteDoc(doc(db, 'repos', repoId, 'tickets', ticketId));
      webview.postMessage({ type: 'ticketDeleted', payload: { ticketId } });
    } catch (err) {
      console.error('Failed to delete ticket', err);
    }
  }

  private async sendBuckets(webview: vscode.Webview, repoId: string) {
    if (!FirebaseService.isInitialized || !AuthService.isAuthenticated) return;
    try {
      const { doc, getDoc, setDoc } = await import('firebase/firestore');
      const db = FirebaseService.db;
      const repoDoc = await getDoc(doc(db, 'repos', repoId));
      let buckets = repoDoc.exists() ? repoDoc.data().buckets : null;
      if (!buckets) {
        buckets = ['Pending Action', 'Scheduled', 'In Progress', 'Roadblock', 'Completed'];
        await setDoc(doc(db, 'repos', repoId), { buckets }, { merge: true });
      }
      webview.postMessage({ type: 'buckets', payload: buckets });
    } catch (err) {
      console.error('Failed to get buckets', err);
    }
  }

  private async createBucket(webview: vscode.Webview, repoId: string, bucket: string) {
    if (!FirebaseService.isInitialized || !AuthService.isAuthenticated) return;
    try {
      const { doc, getDoc, setDoc } = await import('firebase/firestore');
      const db = FirebaseService.db;
      const repoDoc = await getDoc(doc(db, 'repos', repoId));
      const existing = repoDoc.exists() ? repoDoc.data().buckets || [] : [];
      if (existing.includes(bucket)) return;
      const updated = [...existing, bucket];
      await setDoc(doc(db, 'repos', repoId), { buckets: updated }, { merge: true });
      webview.postMessage({ type: 'buckets', payload: updated });
    } catch (err) {
      console.error('Failed to create bucket', err);
    }
  }

  private async deleteBucket(webview: vscode.Webview, repoId: string, bucketName: string) {
    if (!FirebaseService.isInitialized || !AuthService.isAuthenticated) return;
    try {
      const { doc, getDoc, setDoc } = await import('firebase/firestore');
      const db = FirebaseService.db;
      const repoDoc = await getDoc(doc(db, 'repos', repoId));
      const existing = repoDoc.exists() ? repoDoc.data().buckets || [] : [];
      const updated = existing.filter((b: string) => b !== bucketName);
      await setDoc(doc(db, 'repos', repoId), { buckets: updated }, { merge: true });
      webview.postMessage({ type: 'buckets', payload: updated });
    } catch (err) {
      console.error('Failed to delete bucket', err);
    }
  }

  private getHtmlContent(webview: vscode.Webview): string {
    const distPath = vscode.Uri.joinPath(this.context.extensionUri, 'webview-ui', 'dist');
    const scriptUri = webview.asWebviewUri(vscode.Uri.joinPath(distPath, 'assets', 'index.js'));
    const styleUri = webview.asWebviewUri(vscode.Uri.joinPath(distPath, 'assets', 'index.css'));
    const nonce = getNonce();

    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src ${webview.cspSource} 'unsafe-inline'; script-src 'nonce-${nonce}' ${webview.cspSource}; img-src ${webview.cspSource} https: data:; connect-src https:;">
  <link rel="stylesheet" href="${styleUri}" />
  <title>CrewBase</title>
</head>
<body>
  <div id="root"></div>
  <script nonce="${nonce}" src="${scriptUri}"></script>
</body>
</html>`;
  }
}

function getNonce(): string {
  let text = '';
  const possible = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  for (let i = 0; i < 32; i++) {
    text += possible.charAt(Math.floor(Math.random() * possible.length));
  }
  return text;
}
