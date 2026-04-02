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
exports.FirebaseService = void 0;
const vscode = __importStar(require("vscode"));
const firebaseConfig_1 = require("../config/firebaseConfig");
let _app = null;
let _db = null;
let _initialized = false;
class FirebaseService {
    static async initialize(_context) {
        try {
            const { initializeApp, getApps, getApp } = await Promise.resolve().then(() => __importStar(require('firebase/app')));
            const { getFirestore } = await Promise.resolve().then(() => __importStar(require('firebase/firestore')));
            if (getApps().length === 0) {
                _app = initializeApp(firebaseConfig_1.FIREBASE_CONFIG);
            }
            else {
                _app = getApp();
            }
            _db = getFirestore(_app);
            _initialized = true;
            console.log('CrewBase: Firebase initialized');
        }
        catch (err) {
            console.error('CrewBase: Firebase initialization failed', err);
            vscode.window.showErrorMessage('CrewBase: Failed to initialize Firebase.');
        }
    }
    static get app() {
        return _app;
    }
    static get db() {
        return _db;
    }
    static get isInitialized() {
        return _initialized;
    }
    static getRepoId(repoUrl) {
        return repoUrl
            .replace(/https?:\/\//g, '')
            .replace(/git@/g, '')
            .replace(/\.git$/g, '')
            .replace(/[^a-zA-Z0-9]/g, '_')
            .substring(0, 100);
    }
}
exports.FirebaseService = FirebaseService;
//# sourceMappingURL=FirebaseService.js.map