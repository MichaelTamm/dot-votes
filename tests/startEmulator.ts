import { spawn } from "node:child_process";
import { setTimeout as sleep } from "node:timers/promises";
import firebaseJson from "../firebase.json" with { type: "json" };

const firestoreUrl = `http://127.0.0.1:${firebaseJson.emulators.firestore.port}`;

const isEmulatorRunning = () => fetch(firestoreUrl).then(() => true, () => false);

// Not a Playwright webServer, because Playwright would stop it after the test run
export default async function startEmulator() {
  if (await isEmulatorRunning()) return;

  spawn("npm", ["run", "emulator:start"], { detached: true, stdio: "ignore" }).unref();

  const deadline = Date.now() + 60_000;
  while (!(await isEmulatorRunning())) {
    if (Date.now() > deadline) {
      throw new Error('Firenook did not start. Run "npm run emulator:start" to see why.');
    }
    await sleep(200);
  }
}
