# Firebase Setup — Air Craft (Universal Company™)

You chose a **dedicated `aircraft` Firebase project**. Follow once, then I wire it in.

## 1. Create the project
- [Firebase Console](https://console.firebase.google.com) → **Add project** → name: `aircraft`.
- Analytics: optional.

## 2. Add a Web app
- Project **Settings (⚙) → General** → *Your apps* → **Web (</>)**.
- App nickname: `aircraft-web`. Hosting: not needed (skip).
- Register the app. Copy the `firebaseConfig` object.

## 3. Enable Auth → Google
- **Authentication → Sign-in method → Google** → enable.
- Add your Google account email (the one you'll sign in with) to *Authorized domains* if needed.

## 4. Firestore
- **Build → Firestore Database → Create database** → production mode.
- Default rules (start restrictive, tighten later):
  ```
  rules_version = '2';
  service cloud.firestore {
    match /databases/{database}/documents {
      match /users/{uid} {
        allow read, write: if request.auth != null && request.auth.uid == uid;
      }
      match /certificates/{certId} {
        allow read: if true; // public verification
        allow write: if request.auth != null;
      }
    }
  }
  ```

## 5. Paste me the config
Give me this block (from step 2):
```
VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=...
VITE_FIREBASE_PROJECT_ID=...
VITE_FIREBASE_STORAGE_BUCKET=...
VITE_FIREBASE_MESSAGING_SENDER_ID=...
VITE_FIREBASE_APP_ID=...
```
I'll drop it into `apps/web/.env`, wire Google sign-in + Firestore profiles +
real certificate minting, and rebuild the APK.

## 6. (Optional) Google Maps key
For the real-world terrain layer, also create a Maps JS API key and add:
```
VITE_GOOGLE_MAPS_API_KEY=...
```
