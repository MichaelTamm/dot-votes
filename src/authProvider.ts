import { AuthProvider } from 'react-admin';
import { loginWithGoogle, signOutUser, getCurrentUser } from './firebase';
import { translateFirebaseError } from './firebaseErrors';

export const authProvider: AuthProvider = {
  login: async () => {
    try {
      await loginWithGoogle();
      return Promise.resolve();
    } catch (err) {
      return Promise.reject(translateFirebaseError(err));
    }
  },
  logout: async () => {
    await signOutUser();
    return Promise.resolve();
  },
  checkAuth: async () => {
    const user = await getCurrentUser();
    // Voters are signed in anonymously, but must not enter the admin area
    return user && !user.isAnonymous ? Promise.resolve() : Promise.reject({ message: false });
  },
  checkError: (error) => {
    const status = error?.status;
    if (status === 401 || status === 403) return Promise.reject();
    return Promise.resolve();
  },
  getPermissions: () => Promise.resolve(''),
  getIdentity: async () => {
    const user = await getCurrentUser();
    if (user) {
      const provider = user.providerData?.[0];
      return Promise.resolve({
        id: user.uid,
        fullName: provider?.displayName ?? user.displayName ?? user.email ?? "",
        avatar: provider?.photoURL ?? user.photoURL ?? undefined,
      });
    }
    return Promise.reject();
  },
};
