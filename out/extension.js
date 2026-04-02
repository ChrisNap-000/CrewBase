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
exports.activate = activate;
exports.deactivate = deactivate;
const vscode = __importStar(require("vscode"));
const CrewBasePanel_1 = require("./panels/CrewBasePanel");
const CrewBaseSidebarProvider_1 = require("./panels/CrewBaseSidebarProvider");
const FixMeScanner_1 = require("./services/FixMeScanner");
const FirebaseService_1 = require("./services/FirebaseService");
const AuthService_1 = require("./services/AuthService");
let sidebarProvider;
async function activate(context) {
    console.log('CrewBase is now active');
    // Initialize Firebase with hardcoded config (always succeeds)
    await FirebaseService_1.FirebaseService.initialize(context);
    // Attempt silent sign-in from a stored session; don't prompt yet
    const session = await vscode.authentication.getSession('github', ['read:user', 'repo'], { createIfNone: false });
    if (session) {
        await AuthService_1.AuthService.initialize(context);
    }
    // Register sidebar
    sidebarProvider = new CrewBaseSidebarProvider_1.CrewBaseSidebarProvider(context);
    context.subscriptions.push(vscode.window.registerWebviewViewProvider('crewbase.mainView', sidebarProvider, { webviewOptions: { retainContextWhenHidden: true } }));
    // Register commands
    context.subscriptions.push(vscode.commands.registerCommand('crewbase.openPanel', () => {
        CrewBasePanel_1.CrewBasePanel.createOrShow(context);
    }));
    context.subscriptions.push(vscode.commands.registerCommand('crewbase.newTicket', () => {
        sidebarProvider.postMessage({ type: 'openNewTicket' });
    }));
    context.subscriptions.push(vscode.commands.registerCommand('crewbase.scanForFixMe', async () => {
        const scanner = new FixMeScanner_1.FixMeScanner(context);
        await scanner.scan();
        vscode.window.showInformationMessage('CrewBase: Scan complete!');
    }));
    context.subscriptions.push(vscode.commands.registerCommand('crewbase.signIn', async () => {
        const success = await AuthService_1.AuthService.initialize(context);
        if (success) {
            // Re-send initial data to the webview now that auth is complete
            await sidebarProvider.sendInitialDataPublic();
        }
        else {
            vscode.window.showWarningMessage('CrewBase: GitHub sign-in was cancelled.');
        }
    }));
    context.subscriptions.push(vscode.commands.registerCommand('crewbase.signOut', async () => {
        await AuthService_1.AuthService.signOut(context);
        sidebarProvider.postMessage({ type: 'signedOut' });
        vscode.window.showInformationMessage('CrewBase: Signed out.');
    }));
    // Auto-scan on file save
    context.subscriptions.push(vscode.workspace.onDidSaveTextDocument(async (doc) => {
        const scanner = new FixMeScanner_1.FixMeScanner(context);
        await scanner.scanFile(doc);
    }));
}
function deactivate() { }
//# sourceMappingURL=extension.js.map