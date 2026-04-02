"use strict";
// YOUR Firebase project credentials — fill these in after creating your Firebase project.
// These are baked into the extension bundle at compile time.
// Keep this file out of public repositories.
//
// How to get these values:
// 1. Go to console.firebase.google.com
// 2. Open your project → ⚙️ Project Settings → Your apps → Web app
// 3. Copy the firebaseConfig object values below
//
// Also required in Firebase Console:
// - Authentication → Sign-in method → GitHub → Enable
//   (Create a GitHub OAuth App at github.com/settings/developers,
//    set callback URL to: https://<your-project>.firebaseapp.com/__/auth/handler)
Object.defineProperty(exports, "__esModule", { value: true });
exports.FIREBASE_CONFIG = void 0;
exports.FIREBASE_CONFIG = {
    apiKey: 'YOUR_API_KEY',
    authDomain: 'YOUR_PROJECT_ID.firebaseapp.com',
    projectId: 'YOUR_PROJECT_ID',
    storageBucket: 'YOUR_PROJECT_ID.appspot.com',
    messagingSenderId: 'YOUR_MESSAGING_SENDER_ID',
    appId: 'YOUR_APP_ID',
};
//# sourceMappingURL=firebaseConfig.js.map