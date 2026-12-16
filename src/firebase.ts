import {getApps, initializeApp} from 'firebase/app';
import {getAnalytics} from "firebase/analytics";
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
  getDocs,
  getFirestore,
  onSnapshot,
  query,
  setDoc,
  updateDoc,
  where
} from 'firebase/firestore';
import { emulators } from '../firebase.json';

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

let app;
let auth: any;
let firestore: any;
let analytics: any;

try {
  app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];
  auth = getAuth(app);
  firestore = getFirestore(app);
  if (useEmulators) {
    connectAuthEmulator(auth, `http://127.0.0.1:${emulators.auth.port}`, { disableWarnings: true });
    connectFirestoreEmulator(firestore, '127.0.0.1', emulators.firestore.port);
  } else {
    analytics = getAnalytics(app);
  }
} catch (error) {
  console.error("Failed to initialize Firebase:", error);
}

// ----------------------------------------------------------------------------
// AUTHENTICATION INTERFACE
// ----------------------------------------------------------------------------

export const subscribeToAuth = (callback: (user: any) => void) => {
  return onAuthStateChanged(auth, callback);
};

export const getCurrentUserUid = (): string | null => {
  return auth?.currentUser?.uid || null;
};

export const getCurrentUser = () => {
  return auth?.currentUser || null;
};

export const signInAnonymously = async () => {
  const cred = await fbSignInAnonymously(auth);
  return cred.user;
};

export const loginWithGoogle = async () => {
  const provider = new GoogleAuthProvider();
  // Only request profile, not email ...
  provider.addScope("profile");
  const cred = await signInWithPopup(auth, provider);
  return cred.user;
};

export const signOutUser = async () => {
  await fbSignOut(auth);
};

// ----------------------------------------------------------------------------
// DATA INTERFACE
// ----------------------------------------------------------------------------

export interface PollOption {
  title: string;
  description?: string;
}

export interface PollMetadata {
  owner: string;
  createdAt: string;
  closedAt?: string;
  archivedAt?: string;
}

export interface Poll {
  id: string; // This is the numeric code
  title: string;
  dotsPerVoter: number;
  _status: 'creating' | 'active' | 'closed' | 'archived';
  _metadata: PollMetadata;
  options: PollOption[];
}

// 1.) Create numeric Code with retry logic
export const createPoll = async (title: string, options: PollOption[], dotsPerVoter: number, ownerUid: string): Promise<Poll> => {
  let digits = 6;
  let code = '';
  let success = false;
  
  while (!success) {
    const min = Math.pow(10, digits - 1);
    const max = Math.pow(10, digits) - 1;
    const randomCode = Math.floor(min + Math.random() * (max - min + 1)).toString();
    
    const docRef = doc(firestore, 'dot-votes', randomCode);
    const docSnap = await getDoc(docRef);
    
    if (!docSnap.exists()) {
      // Step 2: Try creating the document with minimal initial fields
      await setDoc(docRef, {
        _status: "creating",
        _metadata: {
          owner: ownerUid,
          createdAt: new Date().toISOString()
        }
      });
      
      // Now update it fully to active status
      await updateDoc(docRef, {
        title,
        options,
        dotsPerVoter,
        _status: 'active'
      });
      
      code = randomCode;
      success = true;
    } else {
      digits++;
    }
  }
  
  return {
    id: code,
    title,
    dotsPerVoter,
    _status: 'active',
    _metadata: {
      owner: ownerUid,
      createdAt: new Date().toISOString()
    },
    options
  };
};

export const getPoll = async (code: string): Promise<Poll | null> => {
  const docRef = doc(firestore, 'dot-votes', code);
  const docSnap = await getDoc(docRef);
  if (!docSnap.exists()) return null;
  const data = docSnap.data();
  return {
    id: docSnap.id,
    title: data.title,
    dotsPerVoter: data.dotsPerVoter || 5,
    _status: data._status,
    _metadata: data._metadata,
    options: data.options || []
  } as Poll;
};

export const updatePollStatus = async (code: string, status: 'active' | 'closed' | 'archived'): Promise<void> => {
  const updateFields: any = { _status: status };
  const now = new Date().toISOString();
  if (status === 'closed') {
    updateFields['_metadata.closedAt'] = now;
  } else if (status === 'archived') {
    updateFields['_metadata.archivedAt'] = now;
  }

  const docRef = doc(firestore, 'dot-votes', code);
  await updateDoc(docRef, updateFields);
};

export const updatePollOptions = async (code: string, title: string, options: PollOption[], dotsPerVoter: number): Promise<void> => {
  const docRef = doc(firestore, 'dot-votes', code);
  await updateDoc(docRef, { title, options, dotsPerVoter });
};

export const getOwnerPolls = async (ownerUid: string): Promise<Poll[]> => {
  const q = query(collection(firestore, 'dot-votes'), where('_metadata.owner', '==', ownerUid));
  const snap = await getDocs(q);
  const list: Poll[] = [];
  snap.forEach(docSnap => {
    const data = docSnap.data();
    if (data._status !== 'archived') { // Filter out archived
      list.push({
        id: docSnap.id,
        title: data.title,
        dotsPerVoter: data.dotsPerVoter || 5,
        _status: data._status,
        _metadata: data._metadata,
        options: data.options || []
      } as Poll);
    }
  });
  return list;
};

// ----------------------------------------------------------------------------
// SUBMITTING VOTES
// ----------------------------------------------------------------------------
export const submitVotes = async (code: string, voterUid: string, votes: Record<string, number>, userAgent: string): Promise<void> => {
  const docData = {
    votes,
    _metadata: {
      userAgent,
      createdAt: new Date().toISOString()
    }
  };

  const voteDocRef = doc(firestore, 'dot-votes', code, 'dots', voterUid);
  await setDoc(voteDocRef, docData);
};

// Subscribe to real-time updates for ShowView & VoteView
export const subscribeToVotes = (code: string, callback: (votes: any[]) => void) => {
  const colRef = collection(firestore, 'dot-votes', code, 'dots');
  return onSnapshot(colRef, (snapshot) => {
    const votesList: any[] = [];
    snapshot.forEach(docSnap => {
      votesList.push(docSnap.data());
    });
    callback(votesList);
  });
};
