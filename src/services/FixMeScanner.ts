import * as vscode from 'vscode';
import { FirebaseService } from './FirebaseService';
import { GitHubService } from './GitHubService';
import { AuthService } from './AuthService';

const SUPPORTED_EXTENSIONS = [
  '.ts', '.js', '.tsx', '.jsx', '.py', '.java', '.cs', '.go',
  '.rb', '.php', '.swift', '.kt', '.cpp', '.c', '.h', '.rs', '.vue', '.svelte'
];

const FIXME_PATTERN = /FIX\s?ME/i;
// Matches @username or github:username in a comment
const USERNAME_PATTERN = /@([a-zA-Z0-9_-]+)/;

export class FixMeScanner {
  private context: vscode.ExtensionContext;
  private seenKeys: Set<string>;

  constructor(context: vscode.ExtensionContext) {
    this.context = context;
    this.seenKeys = new Set(context.globalState.get<string[]>('crewbase.seenFixMe', []));
  }

  async scan() {
    if (!FirebaseService.isInitialized || !AuthService.isAuthenticated) {
      vscode.window.showWarningMessage('CrewBase: Sign in with GitHub first to sync FIX ME tickets.');
      return;
    }

    const files = await vscode.workspace.findFiles(
      '**/*.{ts,js,tsx,jsx,py,java,cs,go,rb,php,swift,kt,cpp,c,h,rs,vue,svelte}',
      '**/node_modules/**'
    );

    let found = 0;
    for (const file of files) {
      const doc = await vscode.workspace.openTextDocument(file);
      const created = await this.scanDocument(doc);
      found += created;
    }

    if (found > 0) {
      vscode.window.showInformationMessage(`CrewBase: Created ${found} ticket(s) from FIX ME comments`);
    }
  }

  async scanFile(doc: vscode.TextDocument) {
    if (!FirebaseService.isInitialized || !AuthService.isAuthenticated) return;
    const ext = '.' + doc.fileName.split('.').pop();
    if (!SUPPORTED_EXTENSIONS.includes(ext)) return;
    await this.scanDocument(doc);
  }

  private async scanDocument(doc: vscode.TextDocument): Promise<number> {
    let created = 0;
    const text = doc.getText();
    const lines = text.split('\n');

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (!FIXME_PATTERN.test(line)) continue;

      // Create a unique key for this fixme to avoid duplicates
      const key = `${doc.uri.fsPath}:${i}:${line.trim()}`;
      if (this.seenKeys.has(key)) continue;

      const usernameMatch = line.match(USERNAME_PATTERN);
      const assignee = usernameMatch ? usernameMatch[1] : null;

      // Extract comment content after FIX ME
      const fixmeIndex = line.search(FIXME_PATTERN);
      const rawDescription = line.substring(fixmeIndex).replace(/FIX\s?ME/i, '').replace(/[:]/g, '').trim();
      const description = rawDescription || `FIX ME found in ${doc.fileName} at line ${i + 1}`;

      const ticket = {
        title: `FIX ME: ${doc.uri.fsPath.split('/').pop()} line ${i + 1}`,
        description: description,
        assignee: assignee || '',
        dueDate: '',
        tag: 'bug',
        bucket: 'Pending Action',
        filePath: doc.uri.fsPath,
        lineNumber: i + 1,
        lineContent: line.trim(),
        createdAt: new Date().toISOString(),
        createdBy: AuthService.currentUser?.uid || 'auto-scanner',
        id: '',
        source: 'fixme-scanner',
      };

      await this.createTicket(ticket);
      this.seenKeys.add(key);
      created++;
    }

    // Persist seen keys
    await this.context.globalState.update('crewbase.seenFixMe', Array.from(this.seenKeys));
    return created;
  }

  private async createTicket(ticket: any) {
    try {
      const { collection, addDoc } = await import('firebase/firestore');
      const db = FirebaseService.db;

      const remoteUrl = await GitHubService.getRepoRemoteUrl();
      const repoId = remoteUrl ? FirebaseService.getRepoId(remoteUrl) : 'default';

      const ref = await addDoc(collection(db, 'repos', repoId, 'tickets'), ticket);
      console.log(`CrewBase: Created FIX ME ticket ${ref.id}`);
    } catch (err) {
      console.error('CrewBase: Failed to create FIX ME ticket', err);
    }
  }
}
