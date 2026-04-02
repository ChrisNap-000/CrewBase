import * as vscode from 'vscode';
import { CrewBasePanel } from './panels/CrewBasePanel';
import { CrewBaseSidebarProvider } from './panels/CrewBaseSidebarProvider';
import { FixMeScanner } from './services/FixMeScanner';
import { FirebaseService } from './services/FirebaseService';

let sidebarProvider: CrewBaseSidebarProvider;

export function activate(context: vscode.ExtensionContext) {
  console.log('CrewBase is now active');

  // Initialize Firebase
  FirebaseService.initialize(context);

  // Register sidebar
  sidebarProvider = new CrewBaseSidebarProvider(context);
  context.subscriptions.push(
    vscode.window.registerWebviewViewProvider(
      'crewbase.mainView',
      sidebarProvider,
      { webviewOptions: { retainContextWhenHidden: true } }
    )
  );

  // Register commands
  context.subscriptions.push(
    vscode.commands.registerCommand('crewbase.openPanel', () => {
      CrewBasePanel.createOrShow(context);
    })
  );

  context.subscriptions.push(
    vscode.commands.registerCommand('crewbase.newTicket', () => {
      sidebarProvider.postMessage({ type: 'openNewTicket' });
    })
  );

  context.subscriptions.push(
    vscode.commands.registerCommand('crewbase.scanForFixMe', async () => {
      const scanner = new FixMeScanner(context);
      await scanner.scan();
      vscode.window.showInformationMessage('CrewBase: Scan complete!');
    })
  );

  context.subscriptions.push(
    vscode.commands.registerCommand('crewbase.configure', async () => {
      await openConfigurationWizard(context);
    })
  );

  // Auto-scan on file save
  context.subscriptions.push(
    vscode.workspace.onDidSaveTextDocument(async (doc) => {
      const scanner = new FixMeScanner(context);
      await scanner.scanFile(doc);
    })
  );

  // Check if configured
  const config = vscode.workspace.getConfiguration('crewbase');
  const firebaseConfig = config.get('firebaseConfig') as any;
  if (!firebaseConfig || !firebaseConfig.projectId) {
    vscode.window.showInformationMessage(
      'CrewBase: Configure Firebase to get started!',
      'Configure Now'
    ).then(action => {
      if (action === 'Configure Now') {
        vscode.commands.executeCommand('crewbase.configure');
      }
    });
  }
}

async function openConfigurationWizard(context: vscode.ExtensionContext) {
  const panel = vscode.window.createWebviewPanel(
    'crewbaseConfig',
    'CrewBase Configuration',
    vscode.ViewColumn.One,
    { enableScripts: true }
  );

  panel.webview.html = getConfigHtml();

  panel.webview.onDidReceiveMessage(async (message) => {
    if (message.type === 'saveConfig') {
      const config = vscode.workspace.getConfiguration('crewbase');
      await config.update('firebaseConfig', message.firebaseConfig, vscode.ConfigurationTarget.Global);
      await config.update('githubToken', message.githubToken, vscode.ConfigurationTarget.Global);
      FirebaseService.initialize(context);
      vscode.window.showInformationMessage('CrewBase: Configuration saved!');
      panel.dispose();
    }
  });
}

function getConfigHtml(): string {
  return `<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, sans-serif; padding: 32px; max-width: 600px; margin: 0 auto; background: #0f1117; color: #e2e8f0; }
    h1 { color: #6366f1; font-size: 24px; margin-bottom: 8px; }
    p { color: #94a3b8; margin-bottom: 24px; }
    label { display: block; font-size: 13px; font-weight: 600; margin-bottom: 6px; color: #cbd5e1; }
    input, textarea { width: 100%; padding: 10px 12px; background: #1e2130; border: 1px solid #2d3148; border-radius: 8px; color: #e2e8f0; font-size: 13px; margin-bottom: 16px; box-sizing: border-box; }
    textarea { height: 160px; font-family: monospace; resize: vertical; }
    button { background: #6366f1; color: white; border: none; padding: 12px 24px; border-radius: 8px; font-size: 14px; font-weight: 600; cursor: pointer; width: 100%; }
    button:hover { background: #4f46e5; }
    .hint { font-size: 11px; color: #64748b; margin-top: -12px; margin-bottom: 16px; }
    .section { background: #1a1d2e; border: 1px solid #2d3148; border-radius: 12px; padding: 20px; margin-bottom: 20px; }
  </style>
</head>
<body>
  <h1>⚙️ CrewBase Setup</h1>
  <p>Connect CrewBase to Firebase for real-time team sync and GitHub for collaborator detection.</p>

  <div class="section">
    <label>Firebase Config (JSON)</label>
    <textarea id="firebaseConfig" placeholder='{"apiKey":"...","authDomain":"...","projectId":"...","storageBucket":"...","messagingSenderId":"...","appId":"..."}'></textarea>
    <div class="hint">From Firebase Console → Project Settings → Your apps → SDK setup and configuration</div>

    <label>GitHub Personal Access Token</label>
    <input id="githubToken" type="password" placeholder="ghp_xxxxxxxxxxxxxxxxxxxx" />
    <div class="hint">From GitHub → Settings → Developer settings → Personal access tokens (needs repo scope)</div>
  </div>

  <button onclick="save()">Save & Connect</button>

  <script>
    const vscode = acquireVsCodeApi();
    function save() {
      const raw = document.getElementById('firebaseConfig').value;
      const githubToken = document.getElementById('githubToken').value;
      try {
        const firebaseConfig = JSON.parse(raw);
        vscode.postMessage({ type: 'saveConfig', firebaseConfig, githubToken });
      } catch(e) {
        alert('Invalid Firebase JSON. Please check and try again.');
      }
    }
  </script>
</body>
</html>`;
}

export function deactivate() {}
