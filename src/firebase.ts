import { initializeApp, getApps } from 'firebase/app';
import { 
  getAuth, 
  signInAnonymously as fbSignInAnonymously, 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword,
  signOut as fbSignOut, 
  onAuthStateChanged,
  User as FirebaseUser,
  signInWithPopup,
  GoogleAuthProvider
} from 'firebase/auth';
import { 
  getFirestore, 
  doc, 
  getDoc, 
  setDoc, 
  updateDoc, 
  collection, 
  query, 
  where, 
  getDocs, 
  onSnapshot,
  getDocFromServer
} from 'firebase/firestore';

// Check if we are running in Mock Mode (URL contains mock=true or sessionStorage has mock mode active)
const getQueryParam = (name: string) => {
  if (typeof window === 'undefined') return null;
  const urlParams = new URLSearchParams(window.location.search);
  return urlParams.get(name);
};

export const isMockMode = () => {
  if (typeof window === 'undefined') return false;
  const param = getQueryParam('mock');
  if (param === 'true') {
    sessionStorage.setItem('dot_votes_mock', 'true');
    return true;
  }
  return sessionStorage.getItem('dot_votes_mock') === 'true';
};

// Default Firebase Configuration from firebase-applet-config.json
const firebaseConfig = {
  apiKey: "AIzaSyCfpTew1ebG_PpgzIwAbtM_txQvaaKa3Ag",
  authDomain: "gen-lang-client-0667002513.firebaseapp.com",
  projectId: "gen-lang-client-0667002513",
  storageBucket: "gen-lang-client-0667002513.firebasestorage.app",
  messagingSenderId: "863342058172",
  appId: "1:863342058172:web:0c23110ed80a17f6b38eb9"
};

// Initialize real Firebase only if NOT in mock mode
let app;
let auth: any;
let db: any;

if (!isMockMode()) {
  try {
    app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];
    auth = getAuth(app);
    db = getFirestore(app, 'ai-studio-f11bd71d-de05-4591-99e7-d87c9d6d9b9c');

    // Validate connection to Firestore as required by the Firebase Skill Guidelines
    const testConnection = async () => {
      try {
        await getDocFromServer(doc(db, 'test', 'connection'));
      } catch (error: any) {
        if (error instanceof Error && error.message.includes('client is offline')) {
          console.error("Please check your Firebase configuration or internet connection.");
        }
      }
    };
    testConnection();
  } catch (error) {
    console.error("Failed to initialize real Firebase:", error);
  }
}

// ----------------------------------------------------------------------------
// LOCAL MOCK STORE
// ----------------------------------------------------------------------------
const getMockData = () => {
  const defaultPolls = {
    "123456": {
      id: "123456",
      title: "Performance Optimierung Q4",
      dotsPerVoter: 5,
      _status: "active",
      _metadata: {
        owner: "mock-user-123",
        createdAt: new Date().toISOString()
      },
      options: [
        { title: "Lazy Loading", description: "Ladezeiten im Dashboard verbessern" },
        { title: "Bundle Splitting", description: "Vite Bundle verkleinern" },
        { title: "Image Compression", description: "Bilder im Webp Format bereitstellen" }
      ]
    },
    "777777": {
      id: "777777",
      title: "Muster-Abstimmung (Abgeschlossen)",
      dotsPerVoter: 3,
      _status: "closed",
      _metadata: {
        owner: "mock-user-123",
        createdAt: new Date().toISOString(),
        closedAt: new Date().toISOString()
      },
      options: [
        { title: "Feature A", description: "Erster Vorschlag" },
        { title: "Feature B", description: "Zweiter Vorschlag" }
      ]
    }
  };

  const storedPolls = localStorage.getItem('mock_dot_votes');
  if (!storedPolls) {
    localStorage.setItem('mock_dot_votes', JSON.stringify(defaultPolls));
    return defaultPolls;
  }
  return JSON.parse(storedPolls);
};

const setMockData = (polls: any) => {
  localStorage.setItem('mock_dot_votes', JSON.stringify(polls));
};

const getMockVotes = (code: string) => {
  const key = `mock_dots_${code}`;
  const stored = localStorage.getItem(key);
  return stored ? JSON.parse(stored) : {};
};

const saveMockVotes = (code: string, votes: any) => {
  localStorage.setItem(`mock_dots_${code}`, JSON.stringify(votes));
  
  // Trigger a custom event to simulate Firestore real-time updates across components
  window.dispatchEvent(new CustomEvent('mock-votes-updated', { detail: { code } }));
};

// Mock User Session State
let mockCurrentUser: any = null;
const mockAuthListeners: Array<(user: any) => void> = [];

const triggerMockAuthListeners = () => {
  mockAuthListeners.forEach(listener => listener(mockCurrentUser));
};

// ----------------------------------------------------------------------------
// AUTHENTICATION INTERFACE
// ----------------------------------------------------------------------------
export const subscribeToAuth = (callback: (user: any) => void) => {
  if (isMockMode()) {
    mockAuthListeners.push(callback);
    callback(mockCurrentUser);
    return () => {
      const idx = mockAuthListeners.indexOf(callback);
      if (idx !== -1) mockAuthListeners.splice(idx, 1);
    };
  } else {
    return onAuthStateChanged(auth, callback);
  }
};

export const getCurrentUserUid = (): string | null => {
  if (isMockMode()) {
    return mockCurrentUser ? mockCurrentUser.uid : null;
  }
  return auth?.currentUser?.uid || null;
};

export const getCurrentUser = () => {
  if (isMockMode()) {
    return mockCurrentUser;
  }
  return auth?.currentUser || null;
};

export const signInAnonymously = async () => {
  if (isMockMode()) {
    mockCurrentUser = {
      uid: "mock-voter-" + Math.random().toString(36).substring(2, 9),
      isAnonymous: true,
      email: null
    };
    triggerMockAuthListeners();
    return mockCurrentUser;
  } else {
    const cred = await fbSignInAnonymously(auth);
    return cred.user;
  }
};

export const loginWithGoogle = async () => {
  if (isMockMode()) {
    mockCurrentUser = {
      uid: "mock-user-123",
      email: "mock-user@gmail.com",
      isAnonymous: false
    };
    triggerMockAuthListeners();
    return mockCurrentUser;
  } else {
    const provider = new GoogleAuthProvider();
    const cred = await signInWithPopup(auth, provider);
    return cred.user;
  }
};

export const loginWithEmail = async (email: string) => {
  if (isMockMode()) {
    // Simulated Email Login for testing/mocking
    mockCurrentUser = {
      uid: "mock-user-123",
      email: email,
      isAnonymous: false
    };
    triggerMockAuthListeners();
    return mockCurrentUser;
  } else {
    // Attempt standard sign in. If user does not exist or credentials fail, try to automatically register them.
    // This enables an incredibly fluid self-service onboarding flow.
    try {
      const cred = await signInWithEmailAndPassword(auth, email, "password123");
      return cred.user;
    } catch (err: any) {
      if (err?.code === 'auth/user-not-found' || err?.code === 'auth/invalid-credential' || err?.message?.includes('INVALID_LOGIN_CREDENTIALS')) {
        try {
          const cred = await createUserWithEmailAndPassword(auth, email, "password123");
          return cred.user;
        } catch (signupErr) {
          throw signupErr;
        }
      }
      throw err;
    }
  }
};

export const signOutUser = async () => {
  if (isMockMode()) {
    mockCurrentUser = null;
    triggerMockAuthListeners();
  } else {
    await fbSignOut(auth);
  }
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
  if (isMockMode()) {
    const polls = getMockData();
    let digits = 6;
    let code = '';
    let success = false;
    while (!success) {
      const min = Math.pow(10, digits - 1);
      const max = Math.pow(10, digits) - 1;
      const randomCode = Math.floor(min + Math.random() * (max - min + 1)).toString();
      
      if (!polls[randomCode]) {
        code = randomCode;
        success = true;
      } else {
        digits++;
      }
    }

    const newPoll: Poll = {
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

    polls[code] = newPoll;
    setMockData(polls);
    return newPoll;
  } else {
    let digits = 6;
    let code = '';
    let success = false;
    
    while (!success) {
      const min = Math.pow(10, digits - 1);
      const max = Math.pow(10, digits) - 1;
      const randomCode = Math.floor(min + Math.random() * (max - min + 1)).toString();
      
      const docRef = doc(db, 'dot-votes', randomCode);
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
  }
};

export const getPoll = async (code: string): Promise<Poll | null> => {
  if (isMockMode()) {
    const polls = getMockData();
    return polls[code] || null;
  } else {
    const docRef = doc(db, 'dot-votes', code);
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
  }
};

export const updatePollStatus = async (code: string, status: 'active' | 'closed' | 'archived'): Promise<void> => {
  const updateFields: any = { _status: status };
  const now = new Date().toISOString();
  if (status === 'closed') {
    updateFields['_metadata.closedAt'] = now;
  } else if (status === 'archived') {
    updateFields['_metadata.archivedAt'] = now;
  }

  if (isMockMode()) {
    const polls = getMockData();
    if (polls[code]) {
      polls[code]._status = status;
      if (status === 'closed') polls[code]._metadata.closedAt = now;
      if (status === 'archived') polls[code]._metadata.archivedAt = now;
      setMockData(polls);
    }
  } else {
    const docRef = doc(db, 'dot-votes', code);
    await updateDoc(docRef, updateFields);
  }
};

export const updatePollOptions = async (code: string, title: string, options: PollOption[], dotsPerVoter: number): Promise<void> => {
  if (isMockMode()) {
    const polls = getMockData();
    if (polls[code]) {
      polls[code].title = title;
      polls[code].options = options;
      polls[code].dotsPerVoter = dotsPerVoter;
      setMockData(polls);
    }
  } else {
    const docRef = doc(db, 'dot-votes', code);
    await updateDoc(docRef, { title, options, dotsPerVoter });
  }
};

export const getOwnerPolls = async (ownerUid: string): Promise<Poll[]> => {
  if (isMockMode()) {
    const polls = getMockData();
    return Object.values(polls).filter((p: any) => p._metadata.owner === ownerUid) as Poll[];
  } else {
    const q = query(collection(db, 'dot-votes'), where('_metadata.owner', '==', ownerUid));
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
  }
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

  if (isMockMode()) {
    const currentVotes = getMockVotes(code);
    currentVotes[voterUid] = docData;
    saveMockVotes(code, currentVotes);
  } else {
    const voteDocRef = doc(db, 'dot-votes', code, 'dots', voterUid);
    await setDoc(voteDocRef, docData);
  }
};

// Subscribe to real-time updates for ShowView & VoteView
export const subscribeToVotes = (code: string, callback: (votes: any[]) => void) => {
  if (isMockMode()) {
    const handleUpdate = () => {
      const currentVotes = getMockVotes(code);
      callback(Object.values(currentVotes));
    };
    
    window.addEventListener('mock-votes-updated', handleUpdate);
    handleUpdate(); // Initial call
    
    return () => {
      window.removeEventListener('mock-votes-updated', handleUpdate);
    };
  } else {
    const colRef = collection(db, 'dot-votes', code, 'dots');
    return onSnapshot(colRef, (snapshot) => {
      const votesList: any[] = [];
      snapshot.forEach(docSnap => {
        votesList.push(docSnap.data());
      });
      callback(votesList);
    });
  }
};
