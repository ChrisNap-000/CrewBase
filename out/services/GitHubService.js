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
exports.GitHubService = void 0;
const vscode = __importStar(require("vscode"));
const cp = __importStar(require("child_process"));
class GitHubService {
    static async getRepoRemoteUrl() {
        const workspaceFolders = vscode.workspace.workspaceFolders;
        if (!workspaceFolders || workspaceFolders.length === 0)
            return null;
        const repoPath = workspaceFolders[0].uri.fsPath;
        return new Promise((resolve) => {
            cp.exec('git remote get-url origin', { cwd: repoPath }, (err, stdout) => {
                if (err) {
                    resolve(null);
                }
                else {
                    resolve(stdout.trim());
                }
            });
        });
    }
    static parseRepoFromUrl(remoteUrl) {
        const sshMatch = remoteUrl.match(/git@github\.com[:/]([^/]+)\/(.+?)(?:\.git)?$/);
        if (sshMatch)
            return { owner: sshMatch[1], repo: sshMatch[2] };
        const httpsMatch = remoteUrl.match(/github\.com\/([^/]+)\/(.+?)(?:\.git)?$/);
        if (httpsMatch)
            return { owner: httpsMatch[1], repo: httpsMatch[2] };
        return null;
    }
    static async getCollaborators(token) {
        if (!token)
            return [];
        const remoteUrl = await this.getRepoRemoteUrl();
        if (!remoteUrl)
            return [];
        const parsed = this.parseRepoFromUrl(remoteUrl);
        if (!parsed)
            return [];
        try {
            const response = await fetch(`https://api.github.com/repos/${parsed.owner}/${parsed.repo}/collaborators`, {
                headers: {
                    Authorization: `token ${token}`,
                    Accept: 'application/vnd.github.v3+json',
                },
            });
            if (!response.ok)
                throw new Error(`GitHub API error: ${response.status}`);
            const collaborators = await response.json();
            const enriched = await Promise.all(collaborators.map(async (c) => {
                try {
                    const userRes = await fetch(`https://api.github.com/users/${c.login}`, {
                        headers: { Authorization: `token ${token}` },
                    });
                    const user = await userRes.json();
                    return {
                        login: c.login,
                        name: user.name || c.login,
                        avatar_url: c.avatar_url,
                    };
                }
                catch {
                    return { login: c.login, name: c.login, avatar_url: c.avatar_url };
                }
            }));
            return enriched;
        }
        catch (err) {
            console.error('CrewBase: Failed to fetch collaborators', err);
            return [];
        }
    }
    static async getCurrentUser(token) {
        if (!token)
            return null;
        try {
            const res = await fetch('https://api.github.com/user', {
                headers: { Authorization: `token ${token}` },
            });
            if (!res.ok)
                return null;
            const user = await res.json();
            return { login: user.login, name: user.name || user.login, avatar_url: user.avatar_url };
        }
        catch {
            return null;
        }
    }
}
exports.GitHubService = GitHubService;
//# sourceMappingURL=GitHubService.js.map