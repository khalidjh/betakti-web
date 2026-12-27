import {
  getAdditionalUserInfo,
  GoogleAuthProvider,
  signInWithEmailAndPassword,
  signInWithPopup,
  type UserCredential
} from 'firebase/auth';
import { getFunctions, httpsCallable } from 'firebase/functions';
import { app, auth } from '$lib/firebase/client';

/**
 * Signing in here only proves whose account it is. No session cookie, and so
 * no `users` record either (/api/auth/session writes one).
 */
export async function proveWithGoogle(): Promise<string | null> {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  return existing(await signInWithPopup(auth, provider));
}

export async function proveWithEmail(email: string, password: string): Promise<string | null> {
  return existing(await signInWithEmailAndPassword(auth, email, password));
}

/** The account's email, or null when there was no account until a second ago. */
async function existing(cred: UserCredential): Promise<string | null> {
  // Google makes an account for anyone who signs in. Someone who came to delete
  // one must not leave with one.
  if (getAdditionalUserInfo(cred)?.isNewUser) {
    await cred.user.delete();
    return null;
  }
  return cred.user.email ?? cred.user.displayName ?? cred.user.uid;
}

/** True when it is all gone, false when the server finishes it tonight. */
export async function deleteAccount(): Promise<boolean> {
  const call = httpsCallable<void, { done: boolean }>(
    getFunctions(app, 'us-central1'),
    'deleteAccount',
    { timeout: 120_000 }
  );
  return (await call()).data.done;
}
