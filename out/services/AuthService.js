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
exports.AuthService = void 0;
const vscode = __importStar(require("vscode"));
const FirebaseService_1 = require("./FirebaseService");
let _githubToken = null;
let _currentUser = null;
class AuthService {
    // Called once on extension activate. Gets (or requests) a GitHub session via VS Code's
    // built-in auth provider, then uses that token to sign into Firebase.
    static async initialize(context) {
        try {
            // Try to get an existing session silently first
            let session = await vscode.authentication.getSession('github', ['read:user', 'repo'], { createIfNone: false });
            // If no session exists, prompt the user
            if (!session) {
                session = await vscode.authentication.getSession('github', ['read:user', 'repo'], { createIfNone: true });
            }
            if (!session) {
                return false;
            }
            _githubToken = session.accessToken;
            await context.secrets.store('crewbase.githubToken', _githubToken);
            await AuthService.signInToFirebase(_githubToken);
            return true;
        }
        catch (err) {
            console.error('CrewBase: Auth initialization failed', err);
            return false;
        }
    }
    // Signs the extension host's Firebase instance in using the GitHub OAuth token.
    static async signInToFirebase(githubToken) {
        try {
            const { getAuth, GithubAuthProvider, signInWithCredential } = await Promise.resolve().then(() => __importStar(require('firebase/auth')));
            const auth = getAuth(FirebaseService_1.FirebaseService.app);
            const credential = GithubAuthProvider.credential(githubToken);
            const result = await signInWithCredential(auth, credential);
            _currentUser = result.user;
            console.log('CrewBase: Firebase Auth signed in as', _currentUser?.uid);
        }
        catch (err) {
            console.error('CrewBase: Firebase sign-in failed', err);
            throw err;
        }
    }
    static async signOut(context) {
        try {
            const { getAuth, signOut } = await Promise.resolve().then(() => __importStar(require('firebase/auth')));
            const auth = getAuth(FirebaseService_1.FirebaseService.app);
            await signOut(auth);
        }
        catch {
            // Ignore sign-out errors
        }
        _githubToken = null;
        _currentUser = null;
        await context.secrets.delete('crewbase.githubToken');
    }
    static get githubToken() {
        return _githubToken;
    }
    static get currentUser() {
        return _currentUser;
    }
    static get isAuthenticated() {
        return _currentUser !== null;
    }
}
exports.AuthService = AuthService;
//# sourceMappingURL=AuthService.js.map