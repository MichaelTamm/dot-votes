import { expect, Page, test as base } from "@playwright/test";
import { deleteApp, initializeApp } from "firebase/app";
import {
  connectAuthEmulator,
  getAuth,
  GoogleAuthProvider,
  signInWithCredential,
} from "firebase/auth";
import {
  connectFirestoreEmulator,
  doc,
  Firestore,
  getFirestore,
  setDoc,
} from "firebase/firestore";
import { randomInt, randomUUID } from "node:crypto";
import firebaseJson from "../firebase.json" with { type: "json" };

interface PollOwner {
  uid: string;
  email: string;
  firestore: Firestore;
}

interface Fixtures {
  pollOwner: PollOwner;
  activePollCode: string;
  closedPollCode: string;
}

const createPollCode = () => randomInt(100000, 1000000).toString();

// Every test gets its own owner and polls, because the tests run in parallel against the same emulators.
export const test = base.extend<Fixtures>({
  pollOwner: async ({}, use) => {
    const id = randomUUID();
    const email = `${id}@example.com`;
    const app = initializeApp(
      { projectId: "emulator-project-id", apiKey: "emulator-api-key" },
      id,
    );
    const auth = getAuth(app);
    const { auth: authEmulator, firestore: firestoreEmulator } = firebaseJson.emulators;
    connectAuthEmulator(auth, `http://127.0.0.1:${authEmulator.port}`, { disableWarnings: true });
    const firestore = getFirestore(app);
    connectFirestoreEmulator(firestore, "127.0.0.1", firestoreEmulator.port);

    const { user } = await signInWithCredential(
      auth,
      GoogleAuthProvider.credential(
        JSON.stringify({ sub: id, email, email_verified: true, name: "Test User" }),
      ),
    );
    await use({ uid: user.uid, email, firestore });
    await deleteApp(app);
  },

  activePollCode: async ({ pollOwner }, use) => {
    const code = createPollCode();
    await setDoc(doc(pollOwner.firestore, "dot-votes", code), {
      title: "Performance Optimierung Q4",
      dotsPerVoter: 5,
      _status: "active",
      _metadata: {
        owner: pollOwner.uid,
        createdAt: new Date().toISOString(),
      },
      options: [
        { title: "Lazy Loading", description: "Ladezeiten im Dashboard verbessern" },
        { title: "Bundle Splitting", description: "Vite Bundle verkleinern" },
        { title: "Image Compression", description: "Bilder im Webp Format bereitstellen" },
      ],
    });
    await use(code);
  },

  closedPollCode: async ({ pollOwner }, use) => {
    const code = createPollCode();
    await setDoc(doc(pollOwner.firestore, "dot-votes", code), {
      title: "Muster-Abstimmung (Abgeschlossen)",
      dotsPerVoter: 3,
      _status: "closed",
      _metadata: {
        owner: pollOwner.uid,
        createdAt: new Date().toISOString(),
        closedAt: new Date().toISOString(),
      },
      options: [
        { title: "Feature A", description: "Erster Vorschlag" },
        { title: "Feature B", description: "Zweiter Vorschlag" },
      ],
    });
    await use(code);
  },
});

export const loginWithGoogle = async (page: Page, pollOwner: PollOwner) => {
  const popupPromise = page.waitForEvent("popup");
  await page.click("#google-login-btn");
  const popup = await popupPromise;
  await popup.getByText(pollOwner.email).click();
};

export { expect };
