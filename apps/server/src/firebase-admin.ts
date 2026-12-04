/**
 * Optional Firebase Admin client for the server.
 *
 * When the service-account environment variables are present, certificate
 * mints are recorded to Firestore (`certificates/{certificateId}`) so the QR
 * verification link is authoritative. Without them, verification stays
 * deterministic (still valid format checks).
 */

import { cert, initializeApp, type App } from 'firebase-admin/app';
import { getFirestore, type Firestore } from 'firebase-admin/firestore';

const hasServiceAccount = Boolean(
  process.env.FIREBASE_PROJECT_ID &&
    (process.env.FIREBASE_SERVICE_ACCOUNT_EMAIL ||
      process.env.FIREBASE_PRIVATE_KEY),
);

let adminApp: App | null = null;

export function isAdminConfigured(): boolean {
  return hasServiceAccount;
}

export interface AdminContext {
  app: App;
  db: Firestore;
}

export function getAdmin(): AdminContext | null {
  if (!hasServiceAccount) return null;
  if (adminApp) return { app: adminApp, db: getFirestore(adminApp) };

  // cert() → Credential; initializeApp({ credential, projectId }) → App.
  const credential = cert({
    projectId: process.env.FIREBASE_PROJECT_ID!,
    clientEmail: process.env.FIREBASE_SERVICE_ACCOUNT_EMAIL,
    privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
  });
  adminApp = initializeApp({
    credential,
    projectId: process.env.FIREBASE_PROJECT_ID,
  });
  return { app: adminApp, db: getFirestore(adminApp) };
}
