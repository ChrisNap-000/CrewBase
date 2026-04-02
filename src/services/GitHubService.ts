import * as vscode from 'vscode';
import * as cp from 'child_process';

export interface GitHubUser {
  login: string;
  name: string;
  avatar_url: string;
}

export class GitHubService {
  static async getRepoRemoteUrl(): Promise<string | null> {
    const workspaceFolders = vscode.workspace.workspaceFolders;
    if (!workspaceFolders || workspaceFolders.length === 0) return null;

    const repoPath = workspaceFolders[0].uri.fsPath;

    return new Promise((resolve) => {
      cp.exec('git remote get-url origin', { cwd: repoPath }, (err, stdout) => {
        if (err) {
          resolve(null);
        } else {
          resolve(stdout.trim());
        }
      });
    });
  }

  static parseRepoFromUrl(remoteUrl: string): { owner: string; repo: string } | null {
    const sshMatch = remoteUrl.match(/git@github\.com[:/]([^/]+)\/(.+?)(?:\.git)?$/);
    if (sshMatch) return { owner: sshMatch[1], repo: sshMatch[2] };

    const httpsMatch = remoteUrl.match(/github\.com\/([^/]+)\/(.+?)(?:\.git)?$/);
    if (httpsMatch) return { owner: httpsMatch[1], repo: httpsMatch[2] };

    return null;
  }

  static async getCollaborators(token: string): Promise<GitHubUser[]> {
    if (!token) return [];

    const remoteUrl = await this.getRepoRemoteUrl();
    if (!remoteUrl) return [];

    const parsed = this.parseRepoFromUrl(remoteUrl);
    if (!parsed) return [];

    try {
      const response = await fetch(
        `https://api.github.com/repos/${parsed.owner}/${parsed.repo}/collaborators`,
        {
          headers: {
            Authorization: `token ${token}`,
            Accept: 'application/vnd.github.v3+json',
          },
        }
      );

      if (!response.ok) throw new Error(`GitHub API error: ${response.status}`);

      const collaborators = await response.json() as any[];

      const enriched = await Promise.all(
        collaborators.map(async (c: any) => {
          try {
            const userRes = await fetch(`https://api.github.com/users/${c.login}`, {
              headers: { Authorization: `token ${token}` },
            });
            const user = await userRes.json() as any;
            return {
              login: c.login,
              name: user.name || c.login,
              avatar_url: c.avatar_url,
            };
          } catch {
            return { login: c.login, name: c.login, avatar_url: c.avatar_url };
          }
        })
      );

      return enriched;
    } catch (err) {
      console.error('CrewBase: Failed to fetch collaborators', err);
      return [];
    }
  }

  static async getCurrentUser(token: string): Promise<GitHubUser | null> {
    if (!token) return null;

    try {
      const res = await fetch('https://api.github.com/user', {
        headers: { Authorization: `token ${token}` },
      });
      if (!res.ok) return null;
      const user = await res.json() as any;
      return { login: user.login, name: user.name || user.login, avatar_url: user.avatar_url };
    } catch {
      return null;
    }
  }
}
