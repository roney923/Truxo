import { initializeApp, deleteApp } from 'firebase/app';
import { getAuth, createUserWithEmailAndPassword, signOut } from 'firebase/auth';
import {
  getFirestore,
  doc,
  setDoc,
  getDoc,
  getDocFromServer,
  updateDoc,
  deleteDoc,
  collection,
  onSnapshot,
  getDocs,
  query,
  limit
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import { Vehicle, ReturnTrip } from './types';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth();

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData?.map(provider => ({
        providerId: provider.providerId,
        email: provider.email,
      })) || []
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// CRITICAL CONSTRAINT: Validate Connection to Firestore on Boot
export async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    console.log("Firestore secure connection verified successfully.");
  } catch (error) {
    if (error instanceof Error && error.message.includes('offline')) {
      console.warn("Please check your Firebase configuration or network status.");
    }
  }
}
testConnection();

// --- USER PROFILE OPERATIONS ---

export async function createUserProfile(userId: string, data: { name: string; email: string; role: string }) {
  const userDocRef = doc(db, 'users', userId);
  const payload = {
    id: userId,
    name: data.name,
    email: data.email,
    role: data.role // mapped to lowercase: 'customer', 'truck_owner', 'admin'
  };
  try {
    await setDoc(userDocRef, payload);
    return userId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${userId}`);
  }
}

export async function getUserProfile(userId: string) {
  const userDocRef = doc(db, 'users', userId);
  try {
    const snap = await getDoc(userDocRef);
    if (snap.exists()) {
      return snap.data();
    }
    return null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `users/${userId}`);
    return null;
  }
}

// --- TRUCKS (VEHICLES) OPERATIONS ---

export async function addTruck(truckData: Partial<Vehicle>) {
  const docId = truckData.id || `v-${Date.now()}`;
  const truckDocRef = doc(db, 'trucks', docId);
  const data = {
    id: docId,
    ownerId: truckData.ownerId || 'owner-1',
    vehicleNumber: truckData.vehicleNumber || 'MH-12-XX-9900',
    vehicleType: truckData.vehicleType || 'Trailer',
    capacity: Number(truckData.capacity || 15),
    rcUrl: truckData.rcUrl || '',
    insuranceUrl: truckData.insuranceUrl || '',
    permitUrl: truckData.permitUrl || '',
    isApproved: truckData.isApproved ?? false,
    status: truckData.status || 'Available'
  };
  try {
    await setDoc(truckDocRef, data);
    return docId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `trucks/${docId}`);
  }
}

export async function updateTruck(truckId: string, updateData: Partial<Vehicle>) {
  const docRef = doc(db, 'trucks', truckId);
  try {
    await updateDoc(docRef, updateData);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `trucks/${truckId}`);
  }
}

export async function deleteTruck(truckId: string) {
  const docRef = doc(db, 'trucks', truckId);
  try {
    await deleteDoc(docRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `trucks/${truckId}`);
  }
}

// --- LOADS (RETURN TRIPS) OPERATIONS ---

export async function addLoad(loadData: Partial<ReturnTrip>) {
  const docId = loadData.id || `trip-${Date.now()}`;
  const loadDocRef = doc(db, 'loads', docId);
  const data = {
    id: docId,
    truckId: loadData.truckId || 'v-101',
    ownerId: loadData.ownerId || 'owner-1',
    ownerName: loadData.ownerName || 'Sukhwinder Roadways',
    ownerPhone: loadData.ownerPhone || '+91 99887 76655',
    vehicleNumber: loadData.vehicleNumber || 'MH-12-QW-8845',
    vehicleType: loadData.vehicleType || 'Trailer',
    capacityAvailable: Number(loadData.capacityAvailable || 15),
    currentLocation: loadData.currentLocation || 'Kolkata',
    loadingPoint: loadData.loadingPoint || 'Howrah Goods Yard',
    destination: loadData.destination || 'Rourkela',
    availableDate: loadData.availableDate || '2026-06-06',
    expectedArrival: loadData.expectedArrival || '2026-06-07',
    pricePerTon: Number(loadData.pricePerTon || 1200),
    driverId: loadData.driverId || '',
    driverName: loadData.driverName || 'Self Operated',
    driverPhone: loadData.driverPhone || '',
    rating: Number(loadData.rating || 4.8)
  };
  try {
    await setDoc(loadDocRef, data);
    return docId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `loads/${docId}`);
  }
}

export async function updateLoad(loadId: string, updateData: Partial<ReturnTrip>) {
  const docRef = doc(db, 'loads', loadId);
  try {
    await updateDoc(docRef, updateData);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `loads/${loadId}`);
  }
}

export async function deleteLoad(loadId: string) {
  const docRef = doc(db, 'loads', loadId);
  try {
    await deleteDoc(docRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `loads/${loadId}`);
  }
}

// --- AUTO-SEEDING ROUTINES ---

export async function seedInitialDataIfNeeded() {
  try {
    const trucksQuery = query(collection(db, 'trucks'), limit(1));
    const trucksSnap = await getDocs(trucksQuery);
    
    if (trucksSnap.empty) {
      console.log("Seeding initial trucks data...");
      const INITIAL_VEHICLES = [
        {
          id: 'v-101',
          ownerId: 'owner-1',
          vehicleNumber: 'MH-12-QW-8845',
          vehicleType: 'Trailer',
          capacity: 25,
          isApproved: true,
          status: 'Available',
          rcUrl: 'DOC-rc-8845.pdf',
          insuranceUrl: 'DOC-ins-8845.pdf',
          permitUrl: 'DOC-per-8845.pdf',
        },
        {
          id: 'v-102',
          ownerId: 'owner-1',
          vehicleNumber: 'OR-14-AK-5502',
          vehicleType: 'Open Body',
          capacity: 15,
          isApproved: true,
          status: 'Available',
          rcUrl: 'DOC-rc-5502.pdf',
          insuranceUrl: 'DOC-ins-5502.pdf',
          permitUrl: 'DOC-per-5502.pdf',
        },
        {
          id: 'v-103',
          ownerId: 'owner-1',
          vehicleNumber: 'WB-02-Y-1290',
          vehicleType: 'Container',
          capacity: 12,
          isApproved: true,
          status: 'Available',
          rcUrl: 'DOC-rc-1290.pdf',
          insuranceUrl: 'DOC-ins-1290.pdf',
        }
      ];

      for (const t of INITIAL_VEHICLES) {
        await addTruck(t as any);
      }
    }

    const loadsQuery = query(collection(db, 'loads'), limit(1));
    const loadsSnap = await getDocs(loadsQuery);
    
    if (loadsSnap.empty) {
      console.log("Seeding initial loads data...");
      const INITIAL_RETURN_TRIPS = [
        {
          id: 'trip-1',
          truckId: 'v-101',
          ownerId: 'owner-1',
          ownerName: 'Punjab Freight Carriers',
          ownerPhone: '+91 99887 76655',
          vehicleNumber: 'MH-12-QW-8845',
          vehicleType: 'Trailer',
          capacityAvailable: 22,
          currentLocation: 'Kolkata',
          loadingPoint: 'Howrah Goods Yard',
          destination: 'Rourkela',
          availableDate: '2026-06-06',
          expectedArrival: '2026-06-07',
          pricePerTon: 1400,
          driverId: 'drv-1',
          driverName: 'Baldev Singh',
          driverPhone: '+91 98765 11223',
          rating: 4.9,
        },
        {
          id: 'trip-2',
          truckId: 'v-103',
          ownerId: 'owner-1',
          ownerName: 'Punjab Freight Carriers',
          ownerPhone: '+91 99887 76655',
          vehicleNumber: 'WB-02-Y-1290',
          vehicleType: 'Container',
          capacityAvailable: 12,
          currentLocation: 'Chennai',
          loadingPoint: 'Guindy Ind. Estate',
          destination: 'Bangalore',
          availableDate: '2026-06-05',
          expectedArrival: '2026-06-06',
          pricePerTon: 950,
          driverId: 'drv-2',
          driverName: 'Ramesh Kumar',
          driverPhone: '+91 91234 56789',
          rating: 4.7,
        },
        {
          id: 'trip-3',
          truckId: 'v-102',
          ownerId: 'owner-2',
          ownerName: 'Patil Agro Logistics',
          ownerPhone: '+91 98220 12345',
          vehicleNumber: 'MH-14-ED-4100',
          vehicleType: 'Open Body',
          capacityAvailable: 15,
          currentLocation: 'Jaipur',
          loadingPoint: 'VKI Industrial Area',
          destination: 'Delhi NCR',
          availableDate: '2026-06-07',
          expectedArrival: '2026-06-08',
          pricePerTon: 1100,
          driverId: 'drv-3',
          driverName: 'Suresh Patil',
          driverPhone: '+91 93456 78901',
          rating: 4.8,
        }
      ];

      for (const l of INITIAL_RETURN_TRIPS) {
        await addLoad(l as any);
      }
    }
  } catch (error) {
    console.error("Auto seeding failed:", error);
  }
}

export async function createAuthAccountByAdmin(name: string, email: string, password: string, role: string) {
  const tempAppName = `temp-signup-${Date.now()}`;
  let tempApp;
  try {
    tempApp = initializeApp(firebaseConfig, tempAppName);
    const tempAuth = getAuth(tempApp);
    const userCredential = await createUserWithEmailAndPassword(tempAuth, email, password);
    const newUser = userCredential.user;
    
    // Once created in Firebase Auth, write their profile document in Firestore using the PRIMARY Firestore client
    // because the current logged-in primary user is the Admin, who has permissions under our updated rules!
    const userDocRef = doc(db, 'users', newUser.uid);
    await setDoc(userDocRef, {
      id: newUser.uid,
      name,
      email,
      role
    });

    // Clean up temporary session
    await signOut(tempAuth);
    await deleteApp(tempApp);
    return newUser.uid;
  } catch (error: any) {
    if (tempApp) {
      try { await deleteApp(tempApp); } catch (e) {}
    }
    console.error("Privileged account creation error:", error);
    throw error;
  }
}
