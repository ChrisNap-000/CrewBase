"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.CrewBaseSidebarProvider = void 0;
const vscode = __importStar(require("vscode"));
const GitHubService_1 = require("../services/GitHubService");
const FirebaseService_1 = require("../services/FirebaseService");
const AuthService_1 = require("../services/AuthService");
class CrewBaseSidebarProvider {
    constructor(context) {
        this.context = context;
    }
    resolveWebviewView(webviewView, _context, _token) {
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
    postMessage(message) {
        this._view?.webview.postMessage(message);
    }
    // Exposed so extension.ts can trigger a re-send after sign-in
    async sendInitialDataPublic() {
        if (this._view) {
            await this.sendInitialData(this._view.webview);
        }
    }
    setupMessageHandlers(webview) {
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
    async sendInitialData(webview) {
        const token = AuthService_1.AuthService.githubToken;
        const isAuthenticated = AuthService_1.AuthService.isAuthenticated;
        const remoteUrl = await GitHubService_1.GitHubService.getRepoRemoteUrl();
        const repoId = remoteUrl ? FirebaseService_1.FirebaseService.getRepoId(remoteUrl) : null;
        const collaborators = token ? await GitHubService_1.GitHubService.getCollaborators(token) : [];
        const currentUser = token ? await GitHubService_1.GitHubService.getCurrentUser(token) : null;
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
    async sendTickets(webview, repoId) {
        if (!FirebaseService_1.FirebaseService.isInitialized || !AuthService_1.AuthService.isAuthenticated)
            return;
        try {
            const { collection, getDocs, query, orderBy } = await Promise.resolve().then(() => __importStar(require('firebase/firestore')));
            const db = FirebaseService_1.FirebaseService.db;
            const q = query(collection(db, 'repos', repoId, 'tickets'), orderBy('createdAt', 'desc'));
            const snapshot = await getDocs(q);
            const tickets = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
            webview.postMessage({ type: 'tickets', payload: tickets });
        }
        catch (err) {
            console.error('Failed to get tickets', err);
        }
    }
    async createTicket(webview, ticket) {
        if (!FirebaseService_1.FirebaseService.isInitialized || !AuthService_1.AuthService.isAuthenticated) {
            webview.postMessage({ type: 'error', message: 'Not authenticated' });
            return;
        }
        try {
            const { collection, addDoc } = await Promise.resolve().then(() => __importStar(require('firebase/firestore')));
            const db = FirebaseService_1.FirebaseService.db;
            const ref = await addDoc(collection(db, 'repos', ticket.repoId, 'tickets'), { ...ticket, createdAt: new Date().toISOString() });
            webview.postMessage({ type: 'ticketCreated', payload: { id: ref.id, ...ticket } });
        }
        catch (err) {
            console.error('Failed to create ticket', err);
        }
    }
    async updateTicket(webview, repoId, ticketId, updates) {
        if (!FirebaseService_1.FirebaseService.isInitialized || !AuthService_1.AuthService.isAuthenticated)
            return;
        try {
            const { doc, updateDoc } = await Promise.resolve().then(() => __importStar(require('firebase/firestore')));
            const db = FirebaseService_1.FirebaseService.db;
            await updateDoc(doc(db, 'repos', repoId, 'tickets', ticketId), {
                ...updates,
                updatedAt: new Date().toISOString(),
            });
            webview.postMessage({ type: 'ticketUpdated', payload: { ticketId, updates } });
        }
        catch (err) {
            console.error('Failed to update ticket', err);
        }
    }
    async deleteTicket(webview, repoId, ticketId) {
        if (!FirebaseService_1.FirebaseService.isInitialized || !AuthService_1.AuthService.isAuthenticated)
            return;
        try {
            const { doc, deleteDoc } = await Promise.resolve().then(() => __importStar(require('firebase/firestore')));
            const db = FirebaseService_1.FirebaseService.db;
            await deleteDoc(doc(db, 'repos', repoId, 'tickets', ticketId));
            webview.postMessage({ type: 'ticketDeleted', payload: { ticketId } });
        }
        catch (err) {
            console.error('Failed to delete ticket', err);
        }
    }
    async sendBuckets(webview, repoId) {
        if (!FirebaseService_1.FirebaseService.isInitialized || !AuthService_1.AuthService.isAuthenticated)
            return;
        try {
            const { doc, getDoc, setDoc } = await Promise.resolve().then(() => __importStar(require('firebase/firestore')));
            const db = FirebaseService_1.FirebaseService.db;
            const repoDoc = await getDoc(doc(db, 'repos', repoId));
            let buckets = repoDoc.exists() ? repoDoc.data().buckets : null;
            if (!buckets) {
                buckets = ['Pending Action', 'Scheduled', 'In Progress', 'Roadblock', 'Completed'];
                await setDoc(doc(db, 'repos', repoId), { buckets }, { merge: true });
            }
            webview.postMessage({ type: 'buckets', payload: buckets });
        }
        catch (err) {
            console.error('Failed to get buckets', err);
        }
    }
    async createBucket(webview, repoId, bucket) {
        if (!FirebaseService_1.FirebaseService.isInitialized || !AuthService_1.AuthService.isAuthenticated)
            return;
        try {
            const { doc, getDoc, setDoc } = await Promise.resolve().then(() => __importStar(require('firebase/firestore')));
            const db = FirebaseService_1.FirebaseService.db;
            const repoDoc = await getDoc(doc(db, 'repos', repoId));
            const existing = repoDoc.exists() ? repoDoc.data().buckets || [] : [];
            if (existing.includes(bucket))
                return;
            const updated = [...existing, bucket];
            await setDoc(doc(db, 'repos', repoId), { buckets: updated }, { merge: true });
            webview.postMessage({ type: 'buckets', payload: updated });
        }
        catch (err) {
            console.error('Failed to create bucket', err);
        }
    }
    async deleteBucket(webview, repoId, bucketName) {
        if (!FirebaseService_1.FirebaseService.isInitialized || !AuthService_1.AuthService.isAuthenticated)
            return;
        try {
            const { doc, getDoc, setDoc } = await Promise.resolve().then(() => __importStar(require('firebase/firestore')));
            const db = FirebaseService_1.FirebaseService.db;
            const repoDoc = await getDoc(doc(db, 'repos', repoId));
            const existing = repoDoc.exists() ? repoDoc.data().buckets || [] : [];
            const updated = existing.filter((b) => b !== bucketName);
            await setDoc(doc(db, 'repos', repoId), { buckets: updated }, { merge: true });
            webview.postMessage({ type: 'buckets', payload: updated });
        }
        catch (err) {
            console.error('Failed to delete bucket', err);
        }
    }
    getHtmlContent(webview) {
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
exports.CrewBaseSidebarProvider = CrewBaseSidebarProvider;
function getNonce() {
    let text = '';
    const possible = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    for (let i = 0; i < 32; i++) {
        text += possible.charAt(Math.floor(Math.random() * possible.length));
    }
    return text;
}
//# sourceMappingURL=CrewBaseSidebarProvider.js.map