import { getApps, initializeApp } from 'firebase/app';
import { getAnalytics } from 'firebase/analytics';
import {
  connectAuthEmulator,
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInAnonymously as fbSignInAnonymously,
  signInWithPopup,
  signOut as fbSignOut
} from 'firebase/auth';
import {
  collection,
  connectFirestoreEmulator,
  doc,
  getDoc,
  getFirestore,
  onSnapshot,
  setDoc,
  updateDoc
} from 'firebase/firestore';
import { PollSchema, VoteSchema } from './schemas';
import { emulators } from '../firebase.json';

export type { Poll, Vote, PollOption, PollMetadata } from './schemas';

const useEmulators = import.meta.env.VITE_USE_EMULATORS === 'true';

const firebaseConfig = useEmulators ? {
  apiKey: "emulator-api-key",
  authDomain: "emulator-auth-domain",
  projectId: "emulator-project-id",
  storageBucket: "emulator-storage-bucket",
  messagingSenderId: "emulator-messaging-sender-id",
  appId: "emulator-app-id",
  measurementId: "emulator-measurement-id"
} : {
  apiKey: "AIzaSyBsXyvEIfCVU86SE_5iGJvdUPLlvnf6cvo",
  authDomain: "dot-votes.web.app",
  projectId: "dot-votes",
  storageBucket: "dot-votes.firebasestorage.app",
  messagingSenderId: "501264983015",
  appId: "1:501264983015:web:6250b1322500ca768c5342",
  measurementId: "G-MVY0W57X01"
};

let auth: any;
let firestore: any;

try {
  const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];
  auth = getAuth(app);
  auth.languageCode = 'de';
  firestore = getFirestore(app);
  if (useEmulators) {
    connectAuthEmulator(auth, `http://127.0.0.1:${emulators.auth.port}`, { disableWarnings: true });
    connectFirestoreEmulator(firestore, '127.0.0.1', emulators.firestore.port);
  } else {
    getAnalytics(app);
  }
} catch (error) {
  console.error('Failed to initialize Firebase:', error);
}

// ----------------------------------------------------------------------------
// AUTHENTICATION
// ----------------------------------------------------------------------------

export const subscribeToAuth = (callback: (user: any) => void) => {
  return onAuthStateChanged(auth, callback);
};

export const getCurrentUser = async () => {
  // After a page load, Firebase restores the login asynchronously
  await auth?.authStateReady();
  return auth?.currentUser || null;
};

export const getCurrentUserOrSignInAnonymously = async () => {
  const currentUser = await getCurrentUser();
  if (currentUser) return currentUser;
  const cred = await fbSignInAnonymously(auth);
  return cred.user;
};

export const loginWithGoogle = async () => {
  const provider = new GoogleAuthProvider();
  provider.addScope('profile');
  const cred = await signInWithPopup(auth, provider);
  return cred.user;
};

export const signOutUser = async () => {
  await fbSignOut(auth);
};

// ----------------------------------------------------------------------------
// DATA — used directly by voting views (VoteView, ShowView, Home)
// ----------------------------------------------------------------------------

export const getPoll = async (code: string) => {
  const docSnap = await getDoc(doc(firestore, 'dot-votes', code));
  if (!docSnap.exists()) return null;
  const d = docSnap.data();
  const result = PollSchema.safeParse({
    id: docSnap.id,
    title: d.title,
    dotsPerVoter: d.dotsPerVoter || 5,
    _status: d._status,
    _metadata: d._metadata,
    options: d.options || []
  });
  if (!result.success) { console.error('Invalid poll data (Firestore):', result.error.format()); return null; }
  return result.data;
};

export const updatePollStatus = async (code: string, status: 'active' | 'closed' | 'archived') => {
  const now = new Date().toISOString();
  const update: any = { _status: status };
  if (status === 'closed') update['_metadata.closedAt'] = now;
  if (status === 'archived') update['_metadata.archivedAt'] = now;
  await updateDoc(doc(firestore, 'dot-votes', code), update);
};

export const submitVotes = async (code: string, voterUid: string, votes: Record<string, number>, userAgent: string) => {
  const docData = { votes, _metadata: { userAgent, createdAt: new Date().toISOString() } };
  await setDoc(doc(firestore, 'dot-votes', code, 'dots', voterUid), docData);
};

export const subscribeToVotes = (code: string, callback: (votes: any[]) => void) => {
  return onSnapshot(collection(firestore, 'dot-votes', code, 'dots'), (snap) => {
    const votes: any[] = [];
    snap.forEach(d => {
      const r = VoteSchema.safeParse(d.data());
      if (r.success) votes.push(r.data);
      else console.error('Invalid vote data (Firestore):', r.error.format());
    });
    callback(votes);
  });
};
