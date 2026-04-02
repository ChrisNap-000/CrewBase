# CrewBase — VS Code Extension

> Team ticket tracking, bug flagging, and progress management — right inside VS Code.

![CrewBase](media/crewbase-icon.svg)

---

## Features

- 🎫 **Kanban Board** — Drag tickets between custom columns (Pending Action, Scheduled, In Progress, Roadblock, Completed — or create your own)
- 🐛 **FIX ME Auto-Scanner** — Automatically creates tickets from `// FIX ME` comments in your code. Add `@username` on the same line to auto-assign.
- 👥 **Team Sync** — Real-time updates via Firebase Firestore. No push required — everyone sees changes instantly.
- 📋 **Rich Tickets** — Title, description, assignee, due date, tags (bug, feature, enhancement, etc.), and direct file navigation
- 🔗 **GitHub Integration** — Automatically detects repo collaborators for assignment
- 📐 **Sidebar + Full Panel** — Access in a sidebar like GitHub Copilot, or expand to a full panel

---

## Setup (First Time)

### Step 1: Create a Firebase Project

1. Go to [console.firebase.google.com](https://console.firebase.google.com)
2. Click **Add project** → follow the steps
3. In your project, click **Firestore Database** → **Create database** → Start in **test mode**
4. Click ⚙️ **Project Settings** → **Your apps** → **Add app** → **Web**
5. Copy the `firebaseConfig` JSON object

### Step 2: Deploy Firestore Security Rules

```bash
npm install -g firebase-tools
firebase login
firebase init firestore   # select your project
# Copy contents of firestore.rules into the rules file
firebase deploy --only firestore:rules
```

### Step 3: Create a GitHub Token

1. Go to GitHub → **Settings** → **Developer settings** → **Personal access tokens** → **Tokens (classic)**
2. Generate a new token with the **`repo`** scope
3. Copy the token

### Step 4: Configure CrewBase

1. Open VS Code with your repo
2. Open the **Command Palette** (`Cmd+Shift+P` / `Ctrl+Shift+P`)
3. Run **`CrewBase: Configure Firebase`**
4. Paste your Firebase config JSON and GitHub token
5. Click **Save & Connect**

---

## Running Locally (Development)

### Prerequisites
- Node.js 18+
- VS Code

### Install & Build

```bash
# Root extension
npm install
npm run compile

# Webview UI
cd webview-ui
npm install
npm run build
cd ..
```

### Run in VS Code

1. Open the `crewbase` folder in VS Code
2. Press **F5** to launch the Extension Development Host
3. In the new VS Code window, look for the **CrewBase icon** in the Activity Bar (left sidebar)

---

## Usage

### Creating Tickets Manually
1. Click the **CrewBase icon** in the sidebar
2. Click **+ New** in the header
3. Fill in the form → **Create Ticket**

### Auto-Creating from FIX ME Comments

Add a comment containing `FIX ME` anywhere in your code:

```typescript
// FIX ME: This function has an off-by-one error @john
function calculateTotal(items) { ... }

// FIXME null check needed here @sarah
const value = user.profile.name;
```

- CrewBase scans automatically on **file save**
- Or run **`CrewBase: Scan for FIX ME Comments`** manually
- `@username` in the same comment line → auto-assigns to that GitHub user

### Moving Tickets
- **Drag and drop** tickets between columns in Board view
- Click a ticket → change the **Column** dropdown → Save

### Expanding to Full Panel
- Click the **⤢ expand icon** in the header
- Or run **`CrewBase: Open Full Panel`** from the Command Palette

---

## Project Structure

```
crewbase/
├── src/                          # Extension host (Node.js)
│   ├── extension.ts              # Entry point, command registration
│   ├── panels/
│   │   ├── CrewBaseSidebarProvider.ts   # Sidebar webview
│   │   └── CrewBasePanel.ts             # Full panel webview
│   └── services/
│       ├── FirebaseService.ts    # Firebase initialization
│       ├── GitHubService.ts      # GitHub API (collaborators)
│       └── FixMeScanner.ts       # Code comment scanner
├── webview-ui/                   # React UI (Vite)
│   └── src/
│       ├── App.tsx               # Root component, Firebase listeners
│       ├── components/
│       │   ├── Header.tsx        # Top bar with controls
│       │   ├── BoardView.tsx     # Kanban + list view
│       │   ├── TicketCard.tsx    # Individual ticket card
│       │   ├── TicketModal.tsx   # Create/edit modal
│       │   ├── SetupScreen.tsx   # First-run setup
│       │   └── LoadingScreen.tsx
│       ├── hooks/
│       │   ├── useVsCode.ts      # VS Code API bridge
│       │   └── useFirebase.ts    # Real-time Firestore listeners
│       └── types.ts              # TypeScript types
├── media/                        # Icons
├── firestore.rules               # Firebase security rules
└── package.json
```

---

## AI Features (Coming Soon)

The following AI-powered features are built-in but currently commented out, pending integration:

- 📝 **Summarize Tickets** — Claude summarizes all open tickets into a progress report
- 🔍 **Explain Changes** — Claude explains what changed in the codebase since last sprint
- 🤖 **Auto-tag Tickets** — Claude suggests appropriate tags based on ticket content

To enable: search for `// AI_DISABLED` in the codebase and uncomment the relevant sections.

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Extension host | Node.js + TypeScript |
| UI | React + Vite (Webview) |
| Real-time sync | Firebase Firestore |
| GitHub integration | GitHub REST API v3 |
| Styling | CSS Variables (no external CSS framework) |
