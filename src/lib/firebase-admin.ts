import { cert, getApps, initializeApp } from 'firebase-admin/app';

// Lazy init: runs at request time, so `next build` doesn't need the secrets.
export function ensureFirebaseAdmin() {
  if (getApps().length) return;

  const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n');
  if (!privateKey) {
    throw new Error('FIREBASE_PRIVATE_KEY is not set');
  }

  initializeApp({
    credential: cert({
      projectId: process.env.FIREBASE_PROJECT_ID,
      clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
      privateKey,
    }),
  });
}