import { initializeApp, getApps, FirebaseApp } from 'firebase/app';
import { 
  getFirestore, 
  collection, 
  getDocs, 
  doc, 
  setDoc, 
  deleteDoc, 
  writeBatch, 
  Firestore,
  query,
  orderBy
} from 'firebase/firestore';
import { BojogumRecord } from '../types';

export interface FirebaseConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket: string;
  messagingSenderId: string;
  appId: string;
}

let firebaseApp: FirebaseApp | null = null;
let firestoreDb: Firestore | null = null;

// Save configuration to localStorage
export function saveFirebaseConfig(config: FirebaseConfig) {
  localStorage.setItem('PRIVATE_FIREBASE_CONFIG', JSON.stringify(config));
}

// Get configuration from localStorage
export function getSavedFirebaseConfig(): FirebaseConfig | null {
  const saved = localStorage.getItem('PRIVATE_FIREBASE_CONFIG');
  if (!saved) return null;
  try {
    return JSON.parse(saved);
  } catch (e) {
    return null;
  }
}

// Clear configuration
export function clearFirebaseConfig() {
  localStorage.removeItem('PRIVATE_FIREBASE_CONFIG');
  localStorage.removeItem('USE_FIREBASE_SYNC');
  firebaseApp = null;
  firestoreDb = null;
}

// Get sync active state from localStorage
export function isFirebaseSyncEnabled(): boolean {
  return localStorage.getItem('USE_FIREBASE_SYNC') === 'true';
}

// Set sync active state
export function setFirebaseSyncEnabled(enabled: boolean) {
  localStorage.setItem('USE_FIREBASE_SYNC', enabled ? 'true' : 'false');
}

// Initialize dynamic Firebase
export function initFirebase(config: FirebaseConfig): Firestore {
  try {
    // Check if app already initialized
    const apps = getApps();
    if (apps.length > 0) {
      // Find or re-use matching config
      firebaseApp = apps[0];
    } else {
      firebaseApp = initializeApp(config);
    }
    firestoreDb = getFirestore(firebaseApp);
    return firestoreDb;
  } catch (error: any) {
    console.error('Firebase initialization error:', error);
    throw new Error(`Firebase 초기화 실패: ${error.message || '설정값을 확인하세요.'}`);
  }
}

// Check if Firebase is currently active and configured
export function getFirestoreInstance(): Firestore | null {
  if (firestoreDb) return firestoreDb;
  
  if (isFirebaseSyncEnabled()) {
    const config = getSavedFirebaseConfig();
    if (config) {
      try {
        return initFirebase(config);
      } catch (e) {
        return null;
      }
    }
  }
  return null;
}

// Test connection by doing a read test config
export async function testFirebaseConnection(config: FirebaseConfig): Promise<boolean> {
  try {
    const db = initFirebase(config);
    const testCol = collection(db, 'bojogum_records');
    // Try to get documents (even if empty, it will confirm read credentials work)
    await getDocs(testCol);
    return true;
  } catch (error) {
    console.error('Test connection failed:', error);
    throw error;
  }
}

// Fetch all records from Firestore
export async function fetchRecordsFromFirestore(): Promise<BojogumRecord[]> {
  const db = getFirestoreInstance();
  if (!db) throw new Error('Firebase가 연결되어 있지 않습니다.');

  const colRef = collection(db, 'bojogum_records');
  const q = query(colRef);
  const snapshot = await getDocs(q);
  
  const records: BojogumRecord[] = [];
  snapshot.forEach((doc) => {
    const data = doc.data();
    records.push({
      id: doc.id,
      type: data.type,
      eventType: data.eventType,
      name: data.name,
      amount: Number(data.amount),
      date: data.date,
      relationship: data.relationship,
      memo: data.memo || '',
      attended: data.attended ?? true,
      mealOption: data.mealOption || 'eat'
    });
  });

  // Sort by date desc, then by id
  return records.sort((a, b) => b.date.localeCompare(a.date));
}

// Sync all local records to Firestore (Overwrite/Initial setup)
export async function syncAllRecordsToFirestore(records: BojogumRecord[]): Promise<void> {
  const db = getFirestoreInstance();
  if (!db) throw new Error('Firebase가 연결되어 있지 않습니다.');

  const batch = writeBatch(db);
  
  for (const record of records) {
    const docRef = doc(db, 'bojogum_records', record.id);
    batch.set(docRef, record);
  }

  await batch.commit();
}

// Add/Set individual record in Firestore
export async function addRecordToFirestore(record: BojogumRecord): Promise<void> {
  const db = getFirestoreInstance();
  if (!db) return; // Silent skip if local mode

  const docRef = doc(db, 'bojogum_records', record.id);
  await setDoc(docRef, record);
}

// Update individual record in Firestore
export async function updateRecordInFirestore(id: string, record: Partial<BojogumRecord>): Promise<void> {
  const db = getFirestoreInstance();
  if (!db) return; // Silent skip if local mode

  const docRef = doc(db, 'bojogum_records', id);
  await setDoc(docRef, record, { merge: true });
}

// Delete individual record from Firestore
export async function deleteRecordFromFirestore(id: string): Promise<void> {
  const db = getFirestoreInstance();
  if (!db) return; // Silent skip if local mode

  const docRef = doc(db, 'bojogum_records', id);
  await deleteDoc(docRef);
}
