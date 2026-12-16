import { FirebaseError } from 'firebase/app';

const messagesByErrorCode: Record<string, string> = {
  'permission-denied': 'Dafür fehlt dir die Berechtigung.',
  'unauthenticated': 'Bitte melde dich erneut an.',
  'unavailable': 'Keine Verbindung zum Server. Bitte versuche es später erneut.',
  'failed-precondition': 'Die Datenbank wird gerade aktualisiert. Bitte versuche es in ein paar Minuten erneut.',
  'resource-exhausted': 'Das Nutzungslimit ist erreicht. Bitte versuche es später erneut.',
  'auth/popup-closed-by-user': 'Die Anmeldung wurde abgebrochen.',
  'auth/cancelled-popup-request': 'Die Anmeldung wurde abgebrochen.',
  'auth/popup-blocked': 'Dein Browser hat das Anmeldefenster blockiert. Bitte erlaube Pop-ups für diese Seite.',
  'auth/network-request-failed': 'Keine Verbindung zum Server. Bitte versuche es später erneut.',
};

// Firebase only provides English error messages
export const translateFirebaseError = (error: unknown) => {
  if (!(error instanceof FirebaseError)) return error;
  return new Error(
    messagesByErrorCode[error.code] ?? `Ein unerwarteter Fehler ist aufgetreten (${error.code}).`,
    { cause: error }
  );
};
