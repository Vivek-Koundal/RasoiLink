import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut } from 'firebase/auth';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID
};

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey &&
  !firebaseConfig.apiKey.includes('your-firebase-api-key')
);

const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
export const auth = getAuth(app);

export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

/**
 * Sign in with Google using popup and return formatted RasoiLink profile
 * @param {'donor' | 'acceptor'} role - The target portal role
 */
export async function signInWithGoogleRole(role = 'donor') {
  if (!isFirebaseConfigured) {
    throw new Error('Firebase credentials are not configured in .env');
  }

  const result = await signInWithPopup(auth, googleProvider);
  const user = result.user;

  // Format into RasoiLink RBAC User Profile
  const profile = {
    id: `firebase-${user.uid}`,
    email: user.email || 'user@gmail.com',
    full_name: user.displayName || (role === 'donor' ? 'Verified Kitchen Partner' : 'NGO Coordinator'),
    phone: user.phoneNumber || '+91 98140 22345',
    role: role,
    organization_name: role === 'donor' 
      ? (user.displayName ? `${user.displayName}'s Kitchen` : 'Community Partner Kitchen')
      : (user.displayName ? `${user.displayName} Seva Mission` : 'Community Food Relief NGO'),
    organization_type: role === 'donor' ? 'restaurant' : 'ngo',
    latitude: 31.2589,
    longitude: 75.7122,
    address: 'Phagwara, Punjab',
    photo_url: user.photoURL,
    provider: 'google'
  };

  return profile;
}

/**
 * Sign out from Firebase
 */
export async function signOutFirebase() {
  try {
    if (isFirebaseConfigured && auth) {
      await signOut(auth);
    }
  } catch (err) {
    console.warn('Firebase signout warning:', err);
  }
}
