import * as vscode from 'vscode';
import { CrewBasePanel } from './panels/CrewBasePanel';
import { CrewBaseSidebarProvider } from './panels/CrewBaseSidebarProvider';
import { FixMeScanner } from './services/FixMeScanner';
import { FirebaseService } from './services/FirebaseService';
import { AuthService } from './services/AuthService';

let sidebarProvider: CrewBaseSidebarProvider;

export async function activate(context: vscode.ExtensionContext) {
  console.log('CrewBase is now active');

  // Initialize Firebase with hardcoded config (always succeeds)
  await FirebaseService.initialize(context);

  // Attempt silent sign-in from a stored session; don't prompt yet
  const session = await vscode.authentication.getSession(
    'github',
    ['read:user', 'repo'],
    { createIfNone: false }
  );
  if (session) {
    await AuthService.initialize(context);
  }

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
    vscode.commands.registerCommand('crewbase.signIn', async () => {
      const success = await AuthService.initialize(context);
      if (success) {
        // Re-send initial data to the webview now that auth is complete
        await sidebarProvider.sendInitialDataPublic();
      } else {
        vscode.window.showWarningMessage('CrewBase: GitHub sign-in was cancelled.');
      }
    })
  );

  context.subscriptions.push(
    vscode.commands.registerCommand('crewbase.signOut', async () => {
      await AuthService.signOut(context);
      sidebarProvider.postMessage({ type: 'signedOut' });
      vscode.window.showInformationMessage('CrewBase: Signed out.');
    })
  );

  // Auto-scan on file save
  context.subscriptions.push(
    vscode.workspace.onDidSaveTextDocument(async (doc) => {
      const scanner = new FixMeScanner(context);
      await scanner.scanFile(doc);
    })
  );
}

export function deactivate() {}
