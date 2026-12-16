import { DataProvider } from 'react-admin';
import {
  collection,
  doc,
  getDoc,
  getCountFromServer,
  getDocs,
  getFirestore,
  limit as fsLimit,
  orderBy as fsOrderBy,
  query,
  QueryConstraint,
  setDoc,
  startAfter,
  updateDoc,
  where
} from 'firebase/firestore';
import { getApps } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { PollSchema } from './schemas';
import { translateFirebaseError } from './firebaseErrors';

const db = () => getFirestore(getApps()[0]);
const currentUid = () => getAuth(getApps()[0])?.currentUser?.uid;

// ----------------------------------------------------------------------------
// FIRESTORE DATA PROVIDER
// ----------------------------------------------------------------------------

const untranslatedDataProvider: DataProvider = {
  getList: async (resource, params) => {
    const firestore = db();
    const uid = currentUid();
    if (!uid) return { data: [], total: 0 } as any;

    let statusFilter: string[];
    if (resource === 'archivierte-abstimmungen') statusFilter = ['archived'];
    else if (resource === 'aktuelle-abstimmungen') statusFilter = ['active', 'closed'];
    else return { data: [], total: 0 } as any;

    const { page = 1, perPage = 25 } = params.pagination || {};
    const { field = '_metadata.createdAt', order = 'DESC' } = params.sort || {};

    const colRef = collection(firestore, 'dot-votes');
    const constraints: QueryConstraint[] = [
      where('_metadata.owner', '==', uid),
      where('_status', 'in', statusFilter),
      fsOrderBy(field, order === 'ASC' ? 'asc' : 'desc'),
    ];

    const total = (await getCountFromServer(query(colRef, ...constraints))).data().count;

    const offset = (page - 1) * perPage;
    let dataQuery;
    if (offset > 0) {
      const cursorSnap = await getDocs(query(colRef, ...constraints, fsLimit(offset)));
      const lastDoc = cursorSnap.docs[cursorSnap.docs.length - 1];
      if (!lastDoc) return { data: [], total } as any;
      dataQuery = query(colRef, ...constraints, startAfter(lastDoc), fsLimit(perPage));
    } else {
      dataQuery = query(colRef, ...constraints, fsLimit(perPage));
    }

    const snapshot = await getDocs(dataQuery);
    const data = snapshot.docs
      .map(it => {
        const d = it.data();
        return PollSchema.safeParse({
          id: it.id,
          title: d.title,
          dotsPerVoter: d.dotsPerVoter || 5,
          _status: d._status,
          _metadata: d._metadata,
          options: d.options || []
        });
      })
      .filter(r => {
        if (!r.success) console.error('Invalid poll data (Firestore):', r.error.format());
        return r.success;
      })
      .map(r => r.data!);

    return { data, total } as any;
  },

  getOne: async (_resource, params) => {
    const firestore = db();
    const docSnap = await getDoc(doc(firestore, 'dot-votes', params.id.toString()));
    if (!docSnap.exists()) throw new Error('Diese Abstimmung existiert nicht.');
    const d = docSnap.data();
    const result = PollSchema.safeParse({
      id: docSnap.id,
      title: d.title,
      dotsPerVoter: d.dotsPerVoter || 5,
      _status: d._status,
      _metadata: d._metadata,
      options: d.options || []
    });
    if (!result.success) throw new Error('Die Daten dieser Abstimmung sind ungültig.');
    return { data: result.data } as any;
  },

  getMany: async (_resource, params) => {
    const firestore = db();
    const results = await Promise.all(
      params.ids.map(async id => {
        const docSnap = await getDoc(doc(firestore, 'dot-votes', id.toString()));
        if (!docSnap.exists()) return null;
        const d = docSnap.data();
        const r = PollSchema.safeParse({ id: docSnap.id, title: d.title, dotsPerVoter: d.dotsPerVoter || 5, _status: d._status, _metadata: d._metadata, options: d.options || [] });
        return r.success ? r.data : null;
      })
    );
    return { data: results.filter(p => p !== null) } as any;
  },

  getManyReference: async () => ({ data: [], total: 0 } as any),

  create: async (_resource, params) => {
    const firestore = db();
    const { title, options, dotsPerVoter } = params.data;
    const uid = currentUid();
    if (!uid) throw new Error('Bitte melde dich erneut an.');

    let digits = 6;
    let code = '';
    while (!code) {
      const min = Math.pow(10, digits - 1);
      const max = Math.pow(10, digits) - 1;
      const candidate = Math.floor(min + Math.random() * (max - min + 1)).toString();
      const docRef = doc(firestore, 'dot-votes', candidate);
      const snap = await getDoc(docRef);
      if (!snap.exists()) {
        await setDoc(docRef, { _status: 'creating', _metadata: { owner: uid, createdAt: new Date().toISOString() } });
        await updateDoc(docRef, { title, options, dotsPerVoter, _status: 'active' });
        code = candidate;
      } else {
        digits++;
      }
    }

    return {
      data: {
        id: code,
        title,
        dotsPerVoter,
        _status: 'active',
        _metadata: { owner: uid, createdAt: new Date().toISOString() },
        options: options || []
      }
    } as any;
  },

  update: async (_resource, params) => {
    const firestore = db();
    const { title, options, dotsPerVoter, _status } = params.data;
    const id = params.id.toString();
    const docRef = doc(firestore, 'dot-votes', id);

    await updateDoc(docRef, { title, options, dotsPerVoter });

    if (_status && _status !== params.previousData._status) {
      const updateFields: any = { _status };
      const now = new Date().toISOString();
      if (_status === 'closed') updateFields['_metadata.closedAt'] = now;
      if (_status === 'archived') updateFields['_metadata.archivedAt'] = now;
      await updateDoc(docRef, updateFields);
    }

    return { data: { id, ...params.data } } as any;
  },

  updateMany: async () => ({ data: [] } as any),

  delete: async (_resource, params) => {
    const firestore = db();
    await updateDoc(doc(firestore, 'dot-votes', params.id.toString()), {
      _status: 'archived',
      '_metadata.archivedAt': new Date().toISOString()
    });
    return { data: { id: params.id } } as any;
  },

  deleteMany: async () => ({ data: [] } as any),
};

export const firestoreDataProvider = Object.fromEntries(
  Object.entries(untranslatedDataProvider).map(([methodName, method]) => [
    methodName,
    (...args: any[]) => method(...args).catch((error: unknown) => { throw translateFirebaseError(error); })
  ])
) as DataProvider;
