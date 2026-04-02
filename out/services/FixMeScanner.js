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
exports.FixMeScanner = void 0;
const vscode = __importStar(require("vscode"));
const FirebaseService_1 = require("./FirebaseService");
const GitHubService_1 = require("./GitHubService");
const AuthService_1 = require("./AuthService");
const SUPPORTED_EXTENSIONS = [
    '.ts', '.js', '.tsx', '.jsx', '.py', '.java', '.cs', '.go',
    '.rb', '.php', '.swift', '.kt', '.cpp', '.c', '.h', '.rs', '.vue', '.svelte'
];
const FIXME_PATTERN = /FIX\s?ME/i;
// Matches @username or github:username in a comment
const USERNAME_PATTERN = /@([a-zA-Z0-9_-]+)/;
class FixMeScanner {
    constructor(context) {
        this.context = context;
        this.seenKeys = new Set(context.globalState.get('crewbase.seenFixMe', []));
    }
    async scan() {
        if (!FirebaseService_1.FirebaseService.isInitialized || !AuthService_1.AuthService.isAuthenticated) {
            vscode.window.showWarningMessage('CrewBase: Sign in with GitHub first to sync FIX ME tickets.');
            return;
        }
        const files = await vscode.workspace.findFiles('**/*.{ts,js,tsx,jsx,py,java,cs,go,rb,php,swift,kt,cpp,c,h,rs,vue,svelte}', '**/node_modules/**');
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
    async scanFile(doc) {
        if (!FirebaseService_1.FirebaseService.isInitialized || !AuthService_1.AuthService.isAuthenticated)
            return;
        const ext = '.' + doc.fileName.split('.').pop();
        if (!SUPPORTED_EXTENSIONS.includes(ext))
            return;
        await this.scanDocument(doc);
    }
    async scanDocument(doc) {
        let created = 0;
        const text = doc.getText();
        const lines = text.split('\n');
        for (let i = 0; i < lines.length; i++) {
            const line = lines[i];
            if (!FIXME_PATTERN.test(line))
                continue;
            // Create a unique key for this fixme to avoid duplicates
            const key = `${doc.uri.fsPath}:${i}:${line.trim()}`;
            if (this.seenKeys.has(key))
                continue;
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
                createdBy: AuthService_1.AuthService.currentUser?.uid || 'auto-scanner',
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
    async createTicket(ticket) {
        try {
            const { collection, addDoc } = await Promise.resolve().then(() => __importStar(require('firebase/firestore')));
            const db = FirebaseService_1.FirebaseService.db;
            const remoteUrl = await GitHubService_1.GitHubService.getRepoRemoteUrl();
            const repoId = remoteUrl ? FirebaseService_1.FirebaseService.getRepoId(remoteUrl) : 'default';
            const ref = await addDoc(collection(db, 'repos', repoId, 'tickets'), ticket);
            console.log(`CrewBase: Created FIX ME ticket ${ref.id}`);
        }
        catch (err) {
            console.error('CrewBase: Failed to create FIX ME ticket', err);
        }
    }
}
exports.FixMeScanner = FixMeScanner;
//# sourceMappingURL=FixMeScanner.js.map