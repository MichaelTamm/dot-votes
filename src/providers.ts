import { DataProvider, AuthProvider } from 'react-admin';
import { 
  getPoll, 
  createPoll, 
  updatePollOptions, 
  updatePollStatus, 
  getOwnerPolls, 
  getCurrentUserUid, 
  loginWithEmail, 
  signOutUser, 
  getCurrentUser 
} from './firebase';

export const authProvider: AuthProvider = {
  login: async ({ username, password }) => {
    try {
      // Treat the email address as the identifier. We use password123 as the standard credential for ease of testing.
      await loginWithEmail(username);
      return Promise.resolve();
    } catch (err: any) {
      return Promise.reject(new Error(err.message || 'Login fehlgeschlagen.'));
    }
  },
  logout: async () => {
    await signOutUser();
    return Promise.resolve();
  },
  checkAuth: () => {
    const uid = getCurrentUserUid();
    return uid ? Promise.resolve() : Promise.reject({ redirectTo: '/' });
  },
  checkError: (error) => {
    const status = error?.status;
    if (status === 401 || status === 403) {
      return Promise.reject();
    }
    return Promise.resolve();
  },
  getPermissions: () => Promise.resolve(''),
  getIdentity: () => {
    const user = getCurrentUser();
    if (user) {
      return Promise.resolve({
        id: user.uid,
        fullName: user.email || 'Admin',
      });
    }
    return Promise.reject();
  },
};

export const dataProvider: DataProvider = {
  getList: async (resource, params) => {
    if (resource !== 'dot-votes') return { data: [], total: 0 } as any;
    const uid = getCurrentUserUid();
    if (!uid) return { data: [], total: 0 } as any;
    
    const polls = await getOwnerPolls(uid);
    return {
      data: polls,
      total: polls.length,
    } as any;
  },
  getOne: async (resource, params) => {
    if (resource !== 'dot-votes') throw new Error('Nicht gefunden');
    const poll = await getPoll(params.id.toString());
    if (!poll) throw new Error('Abstimmung existiert nicht');
    return { data: poll } as any;
  },
  getMany: async (resource, params) => {
    const results = await Promise.all(
      params.ids.map(async (id) => await getPoll(id.toString()))
    );
    return { data: results.filter(p => p !== null) } as any;
  },
  getManyReference: async (resource, params) => {
    return { data: [], total: 0 } as any;
  },
  create: async (resource, params) => {
    if (resource !== 'dot-votes') throw new Error('Ungültige Resource');
    const { title, options, dotsPerVoter } = params.data;
    const uid = getCurrentUserUid();
    if (!uid) throw new Error('Nicht authentifiziert');
    
    const newPoll = await createPoll(title, options || [], dotsPerVoter || 5, uid);
    return { data: newPoll } as any;
  },
  update: async (resource, params) => {
    if (resource !== 'dot-votes') throw new Error('Ungültige Resource');
    const { title, options, dotsPerVoter, _status } = params.data;
    const id = params.id.toString();
    
    await updatePollOptions(id, title, options, dotsPerVoter);
    if (_status && _status !== params.previousData._status) {
      await updatePollStatus(id, _status);
    }
    return { data: { id, ...params.data } } as any;
  },
  updateMany: async (resource, params) => {
    return { data: [] } as any;
  },
  delete: async (resource, params) => {
    if (resource !== 'dot-votes') throw new Error('Ungültige Resource');
    // Archive instead of hard delete, so historical polls are preserved safely
    await updatePollStatus(params.id.toString(), 'archived');
    return { data: { id: params.id } } as any;
  },
  deleteMany: async (resource, params) => {
    return { data: [] } as any;
  },
};
