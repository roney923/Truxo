/**
 * @license
 * SPDX-License-Identifier: Apache-2.5
 */

import { useEffect, useState } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { User, UserRole, ReturnTrip, Vehicle, Driver, Shipment, Dispute, InsuranceClaim, ShipmentStatus } from './types';
import {
  INITIAL_VEHICLES,
  INITIAL_DRIVERS,
  INITIAL_RETURN_TRIPS,
  INITIAL_SHIPMENTS,
  INITIAL_DISPUTES,
  INITIAL_CLAIMS
} from './data/mockData';

// Subcomponents
import ThreeDTruckCanvas from './components/ThreeDTruckCanvas';
import IndiaMapSimulation from './components/IndiaMapSimulation';
import AuthModal from './components/AuthModal';
import PaymentModal from './components/PaymentModal';
import LogoutConfirmationModal from './components/LogoutConfirmationModal';
import LocationAutocomplete from './components/LocationAutocomplete';

// Dashboards
import TruckOwnerView from './components/TruckOwnerView';
import CustomerView from './components/CustomerView';
import AdminView from './components/AdminView';
import InvestorView from './components/InvestorView';

// Iconography
import {
  Truck,
  Users,
  TrendingDown,
  Navigation,
  ShieldCheck,
  Award,
  ArrowRight,
  UserCheck,
  Search,
  PlusCircle,
  HelpCircle,
  Clock,
  MapPin,
  Bell,
  Sliders,
  DollarSign,
  HeartHandshake,
  Instagram,
  Linkedin,
  Twitter,
  Mail,
  Phone,
  Headphones,
  MessageSquare,
  Send,
  Globe
} from 'lucide-react';

import {
  auth,
  db,
  addTruck,
  updateTruck,
  addLoad,
  getUserProfile,
  seedInitialDataIfNeeded
} from './firebase';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { collection, onSnapshot, doc, updateDoc, deleteDoc } from 'firebase/firestore';

export default function App() {
  // ---- STATE ENGINES ----
  const [vehicles, setVehicles] = useState<Vehicle[]>(INITIAL_VEHICLES);
  const [drivers, setDrivers] = useState<Driver[]>(INITIAL_DRIVERS);
  const [trips, setTrips] = useState<ReturnTrip[]>(INITIAL_RETURN_TRIPS);
  const [shipments, setShipments] = useState<Shipment[]>(INITIAL_SHIPMENTS);
  const [disputes, setDisputes] = useState<Dispute[]>(INITIAL_DISPUTES);
  const [claims, setClaims] = useState<InsuranceClaim[]>(INITIAL_CLAIMS);

  // Authentication & Session States
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [allUsers, setAllUsers] = useState<any[]>([]);

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [isLogoutModalOpen, setIsLogoutModalOpen] = useState(false);
  const [authDefaultRole, setAuthDefaultRole] = useState<UserRole>('Customer');

  // Contact Portal States
  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactSubject, setContactSubject] = useState('General Live Support');
  const [contactMsg, setContactMsg] = useState('');
  const [contactSentSuccess, setContactSentSuccess] = useState(false);
  const [isSendingContact, setIsSendingContact] = useState(false);

  // Interactive booking/payment states
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [activePayingTrip, setActivePayingTrip] = useState<ReturnTrip | null>(null);
  const [activeBookingDetails, setActiveBookingDetails] = useState<any>(null);

  // Landing search coordinates
  const [pickupSearch, setPickupSearch] = useState('Kolkata, West Bengal');
  const [destSearch, setDestSearch] = useState('Rourkela, Odisha');
  const [selectedPickup, setSelectedPickup] = useState('');

  // active works tabs ('transporter' / 'customer' tutorials)
  const [activeWorkTab, setActiveWorkTab] = useState<'customer' | 'owner'>('customer');

  // Notification alerts
  const [notifications, setNotifications] = useState<string[]>([
    'Empty miles on Chennai Corridor reduced by 34% today.',
    'System Alert: New return route posted Rourkela to Kolkata.'
  ]);

  // Synchronize onAuthStateChanged and real-time Snapshots
  useEffect(() => {
    let unsubTrucks: (() => void) | null = null;
    let unsubLoads: (() => void) | null = null;
    let unsubUsers: (() => void) | null = null;

    const unsubscribeAuth = onAuthStateChanged(auth, async (authUser) => {
      // Clean up any existing listeners when auth state transitions
      if (unsubTrucks) {
        unsubTrucks();
        unsubTrucks = null;
      }
      if (unsubLoads) {
        unsubLoads();
        unsubLoads = null;
      }
      if (unsubUsers) {
        unsubUsers();
        unsubUsers = null;
      }

      if (authUser) {
        console.log("Auth User signed in: ", authUser.email);
        
        try {
          // Fetch the database profile
          const profile = await getUserProfile(authUser.uid);
          let userRole: UserRole = 'Customer';
          let displayName = authUser.displayName || authUser.email?.split('@')[0] || 'Authorized User';

          if (profile) {
            displayName = profile.name || displayName;
            if (profile.role === 'truck_owner') userRole = 'Truck Owner';
            else if (profile.role === 'admin') userRole = 'Admin';
            else if (profile.role === 'investor') userRole = 'Investor';
            else userRole = 'Customer';
          }

          setCurrentUser({
            id: authUser.uid,
            name: displayName,
            email: authUser.email || '',
            phone: authUser.phoneNumber || '+91 99887 76655',
            role: userRole,
            isVerified: true
          });

          setNotifications((prev) => [
            `Enterprise login active for ${displayName} (${userRole}).`,
            ...prev
          ]);

          // Seed initial data once signed in
          await seedInitialDataIfNeeded();
        } catch (error) {
          console.error("Profile synchronization/seeding failed:", error);
        }

        // Connect real-time onSnapshot listeners to Firestore
        unsubTrucks = onSnapshot(collection(db, 'trucks'), (snapshot) => {
          const list: Vehicle[] = [];
          snapshot.forEach((doc) => {
            const data = doc.data() as Vehicle;
            list.push({ ...data, id: data.id || doc.id });
          });
          if (list.length > 0) {
            setVehicles(list);
          }
        }, (err) => {
          console.error("Firestore onSnapshot error (trucks):", err);
        });

        unsubLoads = onSnapshot(collection(db, 'loads'), (snapshot) => {
          const list: ReturnTrip[] = [];
          snapshot.forEach((doc) => {
            const data = doc.data() as ReturnTrip;
            list.push({ ...data, id: data.id || doc.id });
          });
          if (list.length > 0) {
            setTrips(list);
          }
        }, (err) => {
          console.error("Firestore onSnapshot error (loads):", err);
        });

        // Setup real-time listener for user profiles on Admin session
        const initUsersListener = async () => {
          try {
            const profile = await getUserProfile(authUser.uid);
            if (profile && profile.role === 'admin') {
              unsubUsers = onSnapshot(collection(db, 'users'), (snapshot) => {
                const list: any[] = [];
                snapshot.forEach((doc) => {
                  list.push(doc.data());
                });
                setAllUsers(list);
              }, (err) => {
                console.error("Firestore onSnapshot error (users):", err);
              });
            }
          } catch (error) {
            console.error("Error setting up users listener:", error);
          }
        };
        initUsersListener();

      } else {
        // Safe closure: reset session profile
        setCurrentUser(null);
        setAllUsers([]);
      }
    });

    return () => {
      unsubscribeAuth();
      if (unsubTrucks) unsubTrucks();
      if (unsubLoads) unsubLoads();
      if (unsubUsers) unsubUsers();
    };
  }, []);

  // ---- DATA WRITE CHANNELS ----
  const handleAddVehicle = async (newV: Partial<Vehicle>) => {
    const docId = `v-${Date.now()}`;
    const fresh: Vehicle = {
      id: docId,
      ownerId: currentUser?.id || 'owner-1',
      vehicleNumber: newV.vehicleNumber || 'MH-12-XX-9900',
      vehicleType: newV.vehicleType || 'Trailer',
      capacity: newV.capacity || 15,
      rcUrl: newV.rcUrl,
      insuranceUrl: newV.insuranceUrl,
      permitUrl: newV.permitUrl,
      isApproved: false, // verification flow
      status: 'Available'
    };
    try {
      await addTruck(fresh);
      setNotifications((prev) => [`New fleet vehicle registration request for ${fresh.vehicleNumber} received.`, ...prev]);
    } catch (error) {
      console.error(error);
    }
  };

  const handleAddTrip = async (newT: Partial<ReturnTrip>) => {
    const docId = `trip-${Date.now()}`;
    const fresh: ReturnTrip = {
      id: docId,
      truckId: 'v-101',
      ownerId: currentUser?.id || 'owner-1',
      ownerName: currentUser?.name || 'Sukhwinder Roadways',
      ownerPhone: currentUser?.phone || '+91 99887 76655',
      vehicleNumber: newT.vehicleNumber || 'MH-12-QW-8845',
      vehicleType: newT.vehicleType || 'Trailer',
      capacityAvailable: newT.capacityAvailable || 15,
      currentLocation: newT.currentLocation || 'Kolkata',
      loadingPoint: newT.loadingPoint || 'Howrah Goods Yard',
      destination: newT.destination || 'Rourkela',
      availableDate: newT.availableDate || '2026-06-06',
      expectedArrival: newT.expectedArrival || '2026-06-07',
      pricePerTon: newT.pricePerTon || 1200,
      driverId: newT.driverId,
      driverName: newT.driverName,
      driverPhone: newT.driverPhone,
      rating: 4.8
    };
    try {
      await addLoad(fresh);
      setNotifications((prev) => [`Successfully listed empty return trip from ${fresh.currentLocation} ➔ ${fresh.destination}.`, ...prev]);
    } catch (error) {
      console.error(error);
    }
  };

  const handleAddDriver = (newD: Partial<Driver>) => {
    const fresh: Driver = {
      id: `drv-${Date.now()}`,
      ownerId: currentUser?.id || 'owner-1',
      name: newD.name || 'Gopal Prasad',
      phone: newD.phone || '+91 94140 00000',
      licenseNumber: newD.licenseNumber || 'DL-882991002',
      rating: 4.8,
      status: 'Idle'
    };
    setDrivers((prev) => [fresh, ...prev]);
  };

  const handleInitiatePayment = (trip: ReturnTrip, bookingDetails: any) => {
    setActivePayingTrip(trip);
    setActiveBookingDetails(bookingDetails);
    setPaymentModalOpen(true);
  };

  const handlePaymentSuccess = (amount: number, method: string) => {
    if (!activePayingTrip) return;

    // Create a live Shipment record from the booking parameters
    const newSh: Shipment = {
      id: `sh-${Math.floor(Math.random() * 899 + 100)}`,
      tripId: activePayingTrip.id,
      customerId: currentUser?.id || 'cust-1',
      customerName: currentUser?.name || 'Rohit Kumar Sahu',
      ownerId: activePayingTrip.ownerId,
      ownerName: activePayingTrip.ownerName,
      driverName: activePayingTrip.driverName || 'Ramesh Kumar',
      driverPhone: activePayingTrip.driverPhone || '+91 91234 56789',
      vehicleNumber: activePayingTrip.vehicleNumber,
      pickupLocation: activePayingTrip.loadingPoint + ', ' + activePayingTrip.currentLocation,
      deliveryLocation: activePayingTrip.destination,
      goodsType: activeBookingDetails?.goodsType || 'Steel',
      weight: activeBookingDetails?.weight || 15,
      quantity: activeBookingDetails?.quantity || 1,
      dimensions: activeBookingDetails?.dimensions || 'N/A',
      value: activeBookingDetails?.goodsValue || 1000000,
      pricePaid: amount,
      paymentStatus: 'Escrow',
      status: 'Booked',
      currentLat: 22.56,
      currentLng: 88.36,
      routeCoordinates: [[22.56, 88.36], [22.25, 84.88]],
      eta: 'Arriving In 24 hours',
      speed: 0,
      isDeviated: false,
      timeline: {
        booked: new Date().toISOString()
      },
      insurance: {
        provider: activeBookingDetails?.insuranceProvider || 'HDFC Ergo',
        policyNumber: `INS-${Math.floor(Math.random() * 89999 + 10000)}`,
        premium: activeBookingDetails?.insurancePremium || 150,
        coverage: ['Collision Damage', 'Road Theft', 'Highway Fire'],
        isClaimed: false
      }
    };

    setShipments((prev) => [newSh, ...prev]);
    setNotifications((prev) => [`Shipment #${newSh.id} funded via Razorpay Escrow. Ready for pickup.`, ...prev]);
  };

  const handleContactSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!contactMsg.trim()) return;
    setIsSendingContact(true);
    setTimeout(() => {
      setIsSendingContact(false);
      setContactSentSuccess(true);
    }, 1200);
  };

  const handleUpdateShipmentStatus = (shipmentId: string, status: ShipmentStatus, podSign?: string) => {
    setShipments((prev) =>
      prev.map((s) => {
        if (s.id === shipmentId) {
          const updatedTimeline = { ...s.timeline };
          if (status === 'Loading') updatedTimeline.loaded = new Date().toISOString();
          if (status === 'In Transit') updatedTimeline.inTransit = new Date().toISOString();
          if (status === 'Arrived') updatedTimeline.arrived = new Date().toISOString();
          if (status === 'Delivered') updatedTimeline.delivered = new Date().toISOString();

          return {
            ...s,
            status,
            speed: status === 'In Transit' ? 58 : 0,
            timeline: updatedTimeline,
            pod: status === 'Delivered' ? {
              signatureUrl: podSign,
              signedBy: 'Customer (Consignee)',
              timestamp: new Date().toISOString()
            } : s.pod
          };
        }
        return s;
      })
    );
  };

  const handleApproveVehicle = async (vehicleId: string) => {
    try {
      await updateTruck(vehicleId, { isApproved: true });
      if (!currentUser) {
        setVehicles((prev) => prev.map((v) => (v.id === vehicleId ? { ...v, isApproved: true } : v)));
      }
    } catch (error) {
      console.error(error);
    }
  };

  const handleResolveDispute = (disputeId: string) => {
    setDisputes((prev) => prev.map((d) => (d.id === disputeId ? { ...d, status: 'Resolved' } : d)));
  };

  const handleApproveClaim = (claimId: string) => {
    setClaims((prev) => prev.map((c) => (c.id === claimId ? { ...c, status: 'Approved' } : c)));
  };

  const handleUpdateUserRole = async (userId: string, newRole: string) => {
    try {
      const userDocRef = doc(db, 'users', userId);
      await updateDoc(userDocRef, { role: newRole });
      setNotifications((prev) => [`User ${userId.slice(-4)} role updated to ${newRole}.`, ...prev]);
    } catch (err: any) {
      console.error("Failed to update user role:", err);
      alert("Failed to update user role: " + err.message);
    }
  };

  const handleDeleteUserProfile = async (userId: string) => {
    try {
      const userDocRef = doc(db, 'users', userId);
      await deleteDoc(userDocRef);
      setNotifications((prev) => [`User profile ${userId.slice(-4)} deleted.`, ...prev]);
    } catch (err: any) {
      console.error("Failed to delete user profile:", err);
      alert("Failed to delete user profile: " + err.message);
    }
  };

  // Switch simulation users
  const handleUserLogin = (user: User) => {
    setCurrentUser(user);
    setNotifications((prev) => [`Authenticated secure sessions for: ${user.name} (${user.role}).`, ...prev]);
  };

  const handleConfirmLogout = () => {
    signOut(auth);
    setCurrentUser(null);
    setIsLogoutModalOpen(false);
    setNotifications((prev) => ['Secure session signed out successfully.', ...prev]);
  };

  // Stats calculation
  const totalTons = shipments.reduce((acc, s) => acc + s.weight, 0) + 14820;

  return (
    <div className="min-h-screen bg-[#f8f9fa] text-[#121212] flex flex-col font-sans selection:bg-[#FFC107] selection:text-black">
      
      {/* Dynamic News alerts ticker */}
      <div className="bg-[#FFC107] text-black py-2.5 px-4 overflow-hidden border-b border-[#121212]/10 shadow-sm">
        <div className="max-w-7xl mx-auto flex items-center justify-between text-xs font-semibold">
          <div className="flex items-center gap-2">
            <span className="bg-[#121212] text-[#FFC107] text-[9px] px-1.5 py-0.5 rounded-sm font-extrabold tracking-widest animate-pulse">LIVE</span>
            <span className="truncate font-bold">{notifications[0] || 'Filling empty miles in Indo-Gangetic Logistics Lanes.'}</span>
          </div>
          <p className="hidden md:block text-[10px] font-mono select-none tracking-widest font-black text-black/80">TRUXO SYSTEM PROTOCOL SECURED</p>
        </div>
      </div>

      {/* Primary Header */}
      <header className="bg-[#121212] border-b border-white/10 sticky top-0 z-40 backdrop-blur-md bg-opacity-95 text-white">
        <div className="max-w-7xl mx-auto px-4 md:px-6 h-18 flex justify-between items-center">
          
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-[#FFC107] rounded-sm flex items-center justify-center shadow-md">
                <Truck className="w-5 h-5 text-[#121212] stroke-[2.5]" />
              </div>
              <span className="text-white font-black text-2xl tracking-tighter">TRUXO</span>
            </div>
            <div className="hidden lg:flex gap-4 ml-6 pl-6 border-l border-white/15 text-white/60 text-xs font-semibold uppercase tracking-wider">
              <span className="text-[#FFC107]">Marketplace</span>
              <span className="hover:text-white cursor-pointer">Fleet Manager</span>
              <span className="hover:text-white cursor-pointer">Insurance</span>
              <span className="hover:text-white cursor-pointer">Insights</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {currentUser ? (
              <div className="flex items-center gap-2.5 bg-white/10 border border-white/5 p-1.5 px-3 rounded-lg">
                <div className="text-right">
                  <div className="flex items-center gap-1.5 justify-end">
                    <span className="w-1.5 h-1.5 bg-green-400 rounded-full animate-ping" />
                    <span className="text-white text-xs font-bold">{currentUser.name}</span>
                  </div>
                  <span className="text-[10px] font-semibold text-[#FFC107] font-mono uppercase tracking-wider">
                    {currentUser.role} Account
                  </span>
                </div>
                <button
                  onClick={() => {
                    setIsLogoutModalOpen(true);
                  }}
                  className="text-[10px] bg-white/15 hover:bg-white/20 text-white font-bold px-2.5 py-1 rounded-sm border border-white/10 transition-colors cursor-pointer"
                >
                  Logout
                </button>
              </div>
            ) : (
              <button
                onClick={() => {
                  setAuthDefaultRole('Customer');
                  setAuthModalOpen(true);
                }}
                className="bg-[#FFC107] hover:bg-white hover:text-black text-black text-xs font-black uppercase py-2.5 px-4 rounded-sm shadow-md transition-all cursor-pointer"
              >
                Log In / Register Fleet
              </button>
            )}


          </div>

        </div>
      </header>

      {/* HERO HERO HERO */}
      <section className="bg-[#e0e2e5] border-b border-black/5 py-12 md:py-16 relative overflow-hidden">
        {/* Decorative Grid Lines */}
        <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(18,18,18,0.03)_1px,transparent_1px),linear-gradient(to_bottom,rgba(18,18,18,0.03)_1px,transparent_1px)] bg-[size:40px_40px] pointer-events-none" />

        <div className="max-w-7xl mx-auto px-4 md:px-6 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center text-left">
            
            {/* Left pitch side column */}
            <div className="lg:col-span-5 space-y-5">
              <span className="inline-flex items-center gap-1.5 bg-[#121212] text-[#FFC107] text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider">
                <Truck className="w-4 h-4 text-[#FFC107]" /> India's First Return Load Exchange
              </span>
              <h1 className="text-[#121212] text-3xl md:text-5xl font-black tracking-tighter leading-none uppercase">
                Fill Every <span className="bg-[#121212] text-[#FFC107] px-2 py-0.5 rounded-sm inline-block rotate-[-1deg]">Empty Mile</span> on the highway
              </h1>
              <p className="text-[#121212]/70 text-sm leading-relaxed font-sans">
                TRUXO connects heavy-vehicle truck owners carrying cargo (like steel, agro, cement) with customers looking for affordable logistics routing templates. Secure verified rates for empty return trips to save cost of carriage.
              </p>

              {/* Quick Jump Search Box integrated on hero */}
              <div className="bg-white/80 backdrop-blur-md border border-white p-6 shadow-2xl rounded-xl space-y-4">
                <p className="text-[#121212] text-xs font-black uppercase tracking-wider">Look up return voyages now</p>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <span className="text-[10px] uppercase font-bold text-black/50 mb-1 block">PICKUP LOCATION</span>
                    <LocationAutocomplete
                      value={pickupSearch}
                      onChange={(val) => setPickupSearch(val.name)}
                      placeholder="Search Pickup City..."
                    />
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-bold text-black/50 mb-1 block">BOUND FOR</span>
                    <LocationAutocomplete
                      value={destSearch}
                      onChange={(val) => setDestSearch(val.name)}
                      placeholder="Search Bound For City..."
                    />
                  </div>
                </div>

                <div className="flex gap-2 pt-2">
                  <button
                    onClick={() => {
                      if (!currentUser) {
                        handleUserLogin({
                          id: 'cust-1',
                          name: 'Rohit Kumar Sahu',
                          email: 'kumarsahurohit500@gmail.com',
                          phone: '+91 99887 76655',
                          role: 'Customer',
                        });
                      } else if (currentUser.role !== 'Customer') {
                        alert("You are currently logged in with a " + currentUser.role + " account. Please log out first to access the Customer portal.");
                        return;
                      }
                      setSelectedPickup(pickupSearch);
                      const el = document.getElementById('saas-workpace-section');
                      el?.scrollIntoView({ behavior: 'smooth' });
                    }}
                    className="w-full bg-[#FFC107] hover:bg-black hover:text-[#FFC107] text-[#121212] font-black uppercase py-3 rounded text-xs transition-all cursor-pointer text-center"
                  >
                    Find Empty Return Trucks
                  </button>
                  <button
                    onClick={() => {
                      if (!currentUser) {
                        handleUserLogin({
                          id: 'owner-1',
                          name: 'Sukhwinder Singh',
                          email: 'owner@truxo.in',
                          phone: '+91 99887 76655',
                          role: 'Truck Owner',
                        });
                      } else if (currentUser.role !== 'Truck Owner') {
                        alert("You are currently logged in with a " + currentUser.role + " account. Please log out first to access the Truck Owner portal.");
                        return;
                      }
                      const el = document.getElementById('saas-workpace-section');
                      el?.scrollIntoView({ behavior: 'smooth' });
                    }}
                    className="w-full bg-[#121212] text-white hover:bg-[#FFC107] hover:text-[#121212] font-bold uppercase py-3 rounded text-xs transition-all cursor-pointer text-center"
                  >
                    List Return Trip Route
                  </button>
                </div>
              </div>

              {/* Verified partners logos */}
              <div className="pt-2">
                <span className="text-[#121212]/40 text-[9px] font-black uppercase tracking-widest block mb-2">INTEGRATED LOGISTICS NETWORKS</span>
                <div className="flex items-center gap-5 text-[#121212]/60 font-black font-sans text-[11px] uppercase tracking-wider">
                  <span>UBER FREIGHT</span>
                  <span>DELHIVERY</span>
                  <span>BLACKBUCK</span>
                  <span>PORTER</span>
                </div>
              </div>
            </div>

            {/* Custom 3D interactive Column with canvas */}
            <div className="lg:col-span-7 flex flex-col justify-center relative">
              
              {/* Overlay card for 3D explanation */}
              <div className="bg-white border-2 border-[#121212] rounded-2xl overflow-hidden shadow-2xl">
                <ThreeDTruckCanvas />
              </div>

            </div>

          </div>
        </div>
      </section>

      {/* STATISTICS MODULE */}
      <section className="py-6 max-w-7xl mx-auto px-4 md:px-6 w-full">
        <div className="bg-[#121212] p-6 rounded-2xl flex flex-wrap justify-between items-center text-white gap-4 relative overflow-hidden shadow-xl border-2 border-[#121212]">
          <div className="grid grid-cols-2 md:grid-cols-6 gap-6 w-full text-center">
            <div className="p-2">
              <span className="text-white/40 text-[10px] block uppercase tracking-widest font-black mb-1">Registered Trucks</span>
              <p className="text-2xl font-black text-[#FFC107] font-mono">{vehicles.length + 185}</p>
            </div>
            <div className="p-2">
              <span className="text-white/40 text-[10px] block uppercase tracking-widest font-black mb-1">Verified Drivers</span>
              <p className="text-2xl font-black text-white font-mono">{drivers.length + 241}</p>
            </div>
            <div className="p-2">
              <span className="text-white/40 text-[10px] block uppercase tracking-widest font-black mb-1">Active Shipments</span>
              <p className="text-2xl font-black text-[#FFC107] font-mono">1,124</p>
            </div>
            <div className="p-2">
              <span className="text-white/40 text-[10px] block uppercase tracking-widest font-black mb-1">Cities Covered</span>
              <p className="text-2xl font-black text-white font-mono">42 Hubs</p>
            </div>
            <div className="p-2">
              <span className="text-white/40 text-[10px] block uppercase tracking-widest font-black mb-1">Tons Dispatched</span>
              <p className="text-2xl font-black text-white font-mono">{totalTons.toLocaleString()}T</p>
            </div>
            <div className="p-2">
              <span className="text-white/40 text-[10px] block uppercase tracking-widest font-black mb-1">Global Rating</span>
              <p className="text-2xl font-black text-[#FFC107] font-mono">⭐️ 4.9</p>
            </div>
          </div>
        </div>
      </section>

      {/* HOW IT WORKS STEPS */}
      <section className="bg-white py-12 border-b border-black/5 text-left">
        <div className="max-w-7xl mx-auto px-4 md:px-6">
          <div className="flex flex-col md:flex-row justify-between items-baseline mb-8">
            <div>
              <span className="text-[#FFC107] bg-[#121212] px-2.5 py-0.5 rounded-sm font-mono text-[10px] tracking-widest uppercase font-black">LOGISTICS TUTORIAL</span>
              <h2 className="text-[#121212] text-2xl font-black mt-3 uppercase tracking-tighter">Filling empty miles has never been easier</h2>
            </div>
            <div className="flex bg-[#f1f1f1] p-1 rounded-sm border border-black/5 mt-4 md:mt-0 select-none">
              <button
                onClick={() => setActiveWorkTab('customer')}
                className={`px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider rounded-sm transition-colors ${
                  activeWorkTab === 'customer' ? 'bg-[#121212] text-white shadow-sm' : 'text-black/50 hover:text-black'
                }`}
              >
                Shipper booking flow
              </button>
              <button
                onClick={() => setActiveWorkTab('owner')}
                className={`px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider rounded-sm transition-colors ${
                  activeWorkTab === 'owner' ? 'bg-[#121212] text-white shadow-sm' : 'text-black/50 hover:text-black'
                }`}
              >
                Transporter fleet flow
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
            {activeWorkTab === 'customer' ? (
              <>
                <div className="bg-[#fcfcfc] border-2 border-[#121212] p-5 rounded-lg text-left relative overflow-hidden transition-all hover:bg-[#FFC107]/5">
                  <div className="text-3xl font-mono text-[#FFC107] mb-3 font-black">01</div>
                  <h4 className="text-[#121212] font-black uppercase text-xs tracking-wider">Search Route</h4>
                  <p className="text-[#121212]/70 text-xs mt-1.5 leading-relaxed font-sans">Enter point parameters to scan certified empty trucks heading back.</p>
                </div>

                <div className="bg-[#fcfcfc] border-2 border-[#121212] p-5 rounded-lg text-left relative overflow-hidden transition-all hover:bg-[#FFC107]/5">
                  <div className="text-3xl font-mono text-[#FFC107] mb-3 font-black">02</div>
                  <h4 className="text-[#121212] font-black uppercase text-xs tracking-wider">Compare Pricing</h4>
                  <p className="text-[#121212]/70 text-xs mt-1.5 leading-relaxed font-sans">Filter budgets based on AI calculated rates and provider ratings.</p>
                </div>

                <div className="bg-[#fcfcfc] border-2 border-[#121212] p-5 rounded-lg text-left relative overflow-hidden transition-all hover:bg-[#FFC107]/5">
                  <div className="text-3xl font-mono text-[#FFC107] mb-3 font-black">03</div>
                  <h4 className="text-[#121212] font-black uppercase text-xs tracking-wider">Escrow Booking</h4>
                  <p className="text-[#121212]/70 text-xs mt-1.5 leading-relaxed font-sans">Fund the transaction via secure Razorpay Escrow. Cash released only upon confirmation.</p>
                </div>

                <div className="bg-[#fcfcfc] border-2 border-[#121212] p-5 rounded-lg text-left relative overflow-hidden transition-all hover:bg-[#FFC107]/5">
                  <div className="text-3xl font-mono text-[#FFC107] mb-3 font-black">04</div>
                  <h4 className="text-[#121212] font-black uppercase text-xs tracking-wider">Track Shipment</h4>
                  <p className="text-[#121212]/70 text-xs mt-1.5 leading-relaxed font-sans">Monitor active milestones geofences on satellite GPS tracking panel.</p>
                </div>

                <div className="bg-[#fcfcfc] border-2 border-[#121212] p-5 rounded-lg text-left relative overflow-hidden transition-all hover:bg-[#FFC107]/5">
                  <div className="text-3xl font-mono text-[#FFC107] mb-3 font-black">05</div>
                  <h4 className="text-[#121212] font-black uppercase text-xs tracking-wider">Confirm Delivery</h4>
                  <p className="text-[#121212]/70 text-xs mt-1.5 leading-relaxed font-sans">Capture Digital Proof of Delivery signature and download verified paperwork.</p>
                </div>
              </>
            ) : (
              <>
                <div className="bg-[#fcfcfc] border-2 border-[#121212] p-5 rounded-lg text-left relative overflow-hidden transition-all hover:bg-[#FFC107]/5">
                  <div className="text-3xl font-mono text-[#FFC107] mb-3 font-black">01</div>
                  <h4 className="text-[#121212] font-black uppercase text-xs tracking-wider">Register Fleet</h4>
                  <p className="text-[#121212]/70 text-xs mt-1.5 leading-relaxed font-sans">Input heavy vehicles registration numbers and upload digital RC logs.</p>
                </div>

                <div className="bg-[#fcfcfc] border-2 border-[#121212] p-5 rounded-lg text-left relative overflow-hidden transition-all hover:bg-[#FFC107]/5">
                  <div className="text-3xl font-mono text-[#FFC107] mb-3 font-black">02</div>
                  <h4 className="text-[#121212] font-black uppercase text-xs tracking-wider">Publish Return Trip</h4>
                  <p className="text-[#121212]/70 text-xs mt-1.5 leading-relaxed font-sans">Declare origin coordinates and destination paths for transport fleets.</p>
                </div>

                <div className="bg-[#fcfcfc] border-2 border-[#121212] p-5 rounded-lg text-left relative overflow-hidden transition-all hover:bg-[#FFC107]/5">
                  <div className="text-3xl font-mono text-[#FFC107] mb-3 font-black">03</div>
                  <h4 className="text-[#121212] font-black uppercase text-xs tracking-wider">Capture Orders</h4>
                  <p className="text-[#121212]/70 text-xs mt-1.5 leading-relaxed font-sans">Receive instant shippers freight demands matching your empty path.</p>
                </div>

                <div className="bg-[#fcfcfc] border-2 border-[#121212] p-5 rounded-lg text-left relative overflow-hidden transition-all hover:bg-[#FFC107]/5">
                  <div className="text-3xl font-mono text-[#FFC107] mb-3 font-black">04</div>
                  <h4 className="text-[#121212] font-black uppercase text-xs tracking-wider">Execute Booking</h4>
                  <p className="text-[#121212]/70 text-xs mt-1.5 leading-relaxed font-sans">Assign drivers and transport goods with fully insured protection locks.</p>
                </div>

                <div className="bg-[#fcfcfc] border-2 border-[#121212] p-5 rounded-lg text-left relative overflow-hidden transition-all hover:bg-[#FFC107]/5">
                  <div className="text-3xl font-mono text-[#FFC107] mb-3 font-black">05</div>
                  <h4 className="text-[#121212] font-black uppercase text-xs tracking-wider">Extract Profit</h4>
                  <p className="text-[#121212]/70 text-xs mt-1.5 leading-relaxed font-sans">Close deliver transaction to clear trust payments directly to your bank account.</p>
                </div>
              </>
            )}
          </div>
        </div>
      </section>

      {/* SAAS WORKSPACE WORKSPACE SECTION (The Dashboard portals) */}
      <section id="saas-workpace-section" className="flex-1 max-w-7xl w-full mx-auto p-4 md:p-6 py-12 relative">
           {/* Dynamic Header indicating role cockpit */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center border-b border-black/10 pb-5 mb-8 text-left gap-4">
          <div>
            <div className="flex items-center gap-1.5">
              <Sliders className="w-4 h-4 text-black" />
              <p className="text-[10px] text-black/50 font-black tracking-widest uppercase">SECURE COCKPIT SYSTEM</p>
            </div>
            <h2 className="text-[#121212] text-2xl font-black mt-2 uppercase tracking-tighter">
              TRUXO {currentUser?.role || 'Guest'} Workspace
            </h2>
            <p className="text-black/60 text-xs">
              {currentUser
                ? `Active Authorization: ${currentUser.name}. Ready to deploy empty routing assets and approve escrows.`
                : 'Sign in or register an account using the top button to access your dedicated business portal.'}
            </p>
          </div>
          
          {/* Authenticated user badge */}
          {currentUser && (
            <div className="flex items-center gap-2 bg-[#121212] text-white p-2.5 px-4 rounded-lg border border-white/10 select-none">
              <span className="w-2 h-2 bg-green-400 rounded-full animate-pulse" />
              <p className="text-[10px] font-bold uppercase tracking-wider">
                Current Session: <span className="text-[#FFC107] font-extrabold">{currentUser.role} Workspace</span>
              </p>
            </div>
          )}
        </div>

        {/* Dashboard Dynamic Routing */}
        {currentUser ? (
          <div>
            <Routes>
              {currentUser.role === 'Customer' && (
                <>
                  <Route path="/customer/*" element={
                    <CustomerView
                      trips={trips}
                      shipments={shipments}
                      onInitiatePayment={handleInitiatePayment}
                      onUpdateShipmentStatus={handleUpdateShipmentStatus}
                      selectedPickup={selectedPickup}
                    />
                  } />
                  <Route path="*" element={<Navigate to="/customer/book-route" replace />} />
                </>
              )}

              {currentUser.role === 'Truck Owner' && (
                <>
                  <Route path="/truck-owner/*" element={
                    <TruckOwnerView
                      vehicles={vehicles}
                      trips={trips}
                      onAddVehicle={handleAddVehicle}
                      onAddTrip={handleAddTrip}
                    />
                  } />
                  <Route path="*" element={<Navigate to="/truck-owner/dashboard" replace />} />
                </>
              )}

              {currentUser.role === 'Admin' && (
                <>
                  <Route path="/admin/*" element={
                    <AdminView
                      vehicles={vehicles}
                      disputes={disputes}
                      claims={claims}
                      shipments={shipments}
                      onApproveVehicle={handleApproveVehicle}
                      onResolveDispute={handleResolveDispute}
                      onApproveClaim={handleApproveClaim}
                      allUsers={allUsers}
                      onUpdateUserRole={handleUpdateUserRole}
                      onDeleteUserProfile={handleDeleteUserProfile}
                    />
                  } />
                  <Route path="*" element={<Navigate to="/admin/dashboard" replace />} />
                </>
              )}

              {currentUser.role === 'Investor' && (
                <Route path="*" element={
                  <InvestorView trips={trips} shipments={shipments} />
                } />
              )}
            </Routes>
          </div>
        ) : (
          <div className="bg-white border-2 border-[#121212] rounded-lg p-12 text-center max-w-xl mx-auto space-y-5 shadow-lg">
            <UserCheck className="w-12 h-12 text-[#121212] mx-auto animate-bounce" />
            <div>
              <h3 className="text-[#121212] text-lg font-black uppercase tracking-tight">Unauthenticated Workspace Access</h3>
              <p className="text-black/60 text-xs mt-2 leading-relaxed">Please select an identity role from the simulation tabs or senior workspace buttons to initialize the dashboard portal.</p>
            </div>
            <button
              onClick={() => setAuthModalOpen(true)}
              className="bg-[#FFC107] hover:bg-black hover:text-[#FFC107] text-[#121212] font-black uppercase px-6 py-3 rounded-sm text-xs transition-colors cursor-pointer"
            >
              Sign In Now (Instant Credentials)
            </button>
          </div>
        )}

      </section>

      {/* ADDITIONAL LOGISTICS MAP MAP */}
      <section className="bg-white border-t border-black/5 py-12 text-left">
        <div className="max-w-7xl mx-auto px-4 md:px-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-4 space-y-4">
              <div>
                <span className="text-black font-black uppercase tracking-widest text-[9px] bg-[#FFC107] px-2 py-0.5 rounded-sm">Integrated Geolocation Desk</span>
                <h3 className="text-[#121212] text-2xl font-black uppercase tracking-tighter mt-2">Active Trans-India Transit Network</h3>
              </div>
              <p className="text-black/60 text-xs leading-relaxed font-sans">
                We integrate major national highways and steel-transit loops to connect return voyage drivers. Shippers can select hubs on the visual grid to book empty trucks.
              </p>
              <div className="space-y-2 text-xs font-sans">
                <div className="p-3 bg-[#fcfcfc] border border-black/10 rounded-lg flex items-center justify-between text-[#121212] font-bold">
                  <span>Average Empty Mile Saved Tariff</span>
                  <span className="text-white bg-[#121212] px-2.5 py-0.5 rounded-sm font-black">-35% to -45%</span>
                </div>
                <div className="p-3 bg-[#fcfcfc] border border-black/10 rounded-lg flex items-center justify-between text-[#121212] font-bold">
                  <span>Carbon Emission Reductions</span>
                  <span className="text-emerald-600 font-extrabold">38,129 MT CO₂ Saved</span>
                </div>
              </div>
            </div>

            <div className="lg:col-span-8">
              <IndiaMapSimulation
                onSelectRoute={(p, d) => {
                  setPickupSearch(p);
                  setDestSearch(d);
                  setSelectedPickup(p);
                  // Ensure and select search tab
                  if (currentUser?.role === 'Customer') {
                    const el = document.getElementById('saas-workpace-section');
                    el?.scrollIntoView({ behavior: 'smooth' });
                  } else {
                    alert(`Selected Origin: ${p}. Log in as Customer/Shipper on the senior workspace switcher to search return trips!`);
                  }
                }}
              />
            </div>
          </div>
        </div>
      </section>

      {/* CONTACTS & SUPPORT PORTAL */}
      <section id="contacts-support-portal" className="bg-[#fcfcfc] border-t-2 border-b-2 border-[#121212] py-12 md:py-16 text-left relative overflow-hidden">
        {/* Subtle grid pattern background */}
        <div className="absolute inset-0 bg-[linear-gradient(rgba(18,18,18,0.02)_1px,transparent_1px),linear-gradient(90deg,rgba(18,18,18,0.02)_1px,transparent_1px)] bg-[size:24px_24px] pointer-events-none" />
        
        <div className="max-w-7xl mx-auto px-4 md:px-6 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 md:gap-12 items-start">
            
            {/* Column 1: Info and Socials */}
            <div className="lg:col-span-5 space-y-6">
              <div>
                <span className="inline-flex items-center gap-1.5 bg-[#FFC107] text-[#121212] text-[10px] font-black px-2.5 py-1 rounded-sm uppercase tracking-widest">
                  <Headphones className="w-3.5 h-3.5" /> 24/7 National Helpdesk
                </span>
                <h2 className="text-[#121212] text-2xl md:text-3xl font-black uppercase tracking-tight mt-3">
                  TRUXO Dispatch & Support
                </h2>
                <p className="text-black/60 text-xs leading-relaxed font-sans mt-2">
                  Our live dispatch center coordinates empty-mile matches across India's golden corridors. Reach out anytime — we support shippers, truck owners, and drivers around the clock.
                </p>
              </div>

              {/* Status Indicator */}
              <div className="bg-white border border-[#121212]/10 rounded-lg p-4 flex items-center justify-between shadow-xs">
                <div className="flex items-center gap-2.5">
                  <span className="relative flex h-3 w-3">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
                  </span>
                  <div>
                    <p className="text-[#121212] text-xs font-black uppercase tracking-wider">Lanes Online</p>
                    <p className="text-[10px] text-zinc-500 font-medium">Duty officers active on National Highways</p>
                  </div>
                </div>
                <span className="text-[10px] font-mono font-black text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded">
                  EST. WAIT CODE &lt; 2 MIN
                </span>
              </div>

              {/* Contact Information cards */}
              <div className="space-y-3">
                <div className="flex items-start gap-3 p-3 bg-white border border-black/10 rounded-lg hover:border-black/30 transition-all">
                  <div className="p-2 bg-[#121212] text-[#FFC107] rounded-md">
                    <Phone className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-[10px] text-[#121212]/50 font-black uppercase tracking-wider">Fleets Support Hotline</h4>
                    <p className="text-[#121212] text-xs font-mono font-black mt-0.5">+91 1800 247 9999</p>
                    <p className="text-[9px] text-black/50 mt-0.5">Toll-free across India • 24/7 Dedicated</p>
                  </div>
                </div>

                <div className="flex items-start gap-3 p-3 bg-white border border-black/10 rounded-lg hover:border-black/30 transition-all">
                  <div className="p-2 bg-[#121212] text-[#FFC107] rounded-md">
                    <Mail className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-[10px] text-[#121212]/50 font-black uppercase tracking-wider">Email Communications</h4>
                    <p className="text-[#121212] text-xs font-mono font-black mt-0.5 hover:underline cursor-pointer">support@truxo.net</p>
                    <p className="text-[9px] text-black/50 mt-0.5">Operations department: operations@truxo.net</p>
                  </div>
                </div>

                <div className="flex items-start gap-3 p-3 bg-white border border-black/10 rounded-lg hover:border-black/30 transition-all">
                  <div className="p-2 bg-[#121212] text-[#FFC107] rounded-md">
                    <MapPin className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-[10px] text-[#121212]/50 font-black uppercase tracking-wider">Corporate Secretariat</h4>
                    <p className="text-[#121212] text-xs font-bold font-sans mt-0.5">DLF Cyber City</p>
                    <p className="text-[10px] text-black/50 mt-0.5">Tower C, Level 8, Gurugram, Haryana - 122002</p>
                  </div>
                </div>
              </div>

              {/* Social Channels Network */}
              <div className="space-y-2.5">
                <h4 className="text-[10px] font-black uppercase tracking-widest text-[#121212]/40">Corporate Social Hub</h4>
                <div className="flex flex-wrap gap-2">
                  <a
                    href="https://instagram.com/truxo"
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-1.5 px-3 py-2 bg-white border border-black/10 hover:border-black rounded-lg text-xs font-medium text-zinc-700 hover:text-[#121212] transition-all cursor-pointer shadow-2xs"
                  >
                    <Instagram className="w-3.5 h-3.5 text-[#E4405F]" />
                    <span>Instagram</span>
                  </a>
                  <a
                    href="https://linkedin.com/company/truxo"
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-1.5 px-3 py-2 bg-white border border-black/10 hover:border-black rounded-lg text-xs font-medium text-zinc-700 hover:text-[#121212] transition-all cursor-pointer shadow-2xs"
                  >
                    <Linkedin className="w-3.5 h-3.5 text-[#0A66C2] fill-[#0A66C2]" />
                    <span>LinkedIn</span>
                  </a>
                  <a
                    href="https://twitter.com/truxohq"
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-1.5 px-3 py-2 bg-white border border-black/10 hover:border-black rounded-lg text-xs font-medium text-zinc-700 hover:text-[#121212] transition-all cursor-pointer shadow-2xs"
                  >
                    <Twitter className="w-3.5 h-3.5 text-[#1DA1F2] fill-[#1DA1F2]" />
                    <span>Twitter</span>
                  </a>
                  <a
                    href="#"
                    className="flex items-center gap-1.5 px-3 py-2 bg-white border border-black/10 hover:border-black rounded-lg text-xs font-medium text-zinc-700 hover:text-[#121212] transition-all cursor-pointer shadow-2xs"
                  >
                    <Globe className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Worldwide Portal</span>
                  </a>
                </div>
              </div>
            </div>

            {/* Column 2: Live Inquiries / Ticket Form Portal */}
            <div className="lg:col-span-7">
              <div className="bg-white border-2 border-[#121212] p-6 rounded-xl shadow-xl space-y-4">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="text-[#121212] text-sm font-black uppercase tracking-wider flex items-center gap-2">
                      <MessageSquare className="w-4 h-4 text-[#FFC107] fill-[#121212]" /> Submit Live Support Ticket
                    </h3>
                    <p className="text-zinc-500 text-[10px] sm:text-xs">Integrated with our CRM systems for accelerated ticket priority sequencing.</p>
                  </div>
                  <span className="text-[10px] bg-amber-50 text-amber-700 border border-amber-200 px-2 py-0.5 rounded-sm font-mono font-bold">24/7 ACTIVE</span>
                </div>

                {contactSentSuccess ? (
                  <div className="bg-emerald-50 border-2 border-emerald-500 rounded-lg p-6 text-center space-y-3 animate-in fade-in duration-300">
                    <div className="w-12 h-12 bg-emerald-500 text-white rounded-full flex items-center justify-center mx-auto shadow-md">
                      <ShieldCheck className="w-6 h-6" />
                    </div>
                    <div>
                      <h4 className="text-emerald-900 font-black uppercase text-xs tracking-wider">Ticket Logged Successfully</h4>
                      <p className="text-emerald-700/80 text-[11px] mt-1">Ticket reference key: <strong className="font-mono text-emerald-900">#TRX-2026-8841</strong></p>
                      <p className="text-emerald-700 text-xs mt-2 max-w-md mx-auto">
                        Your inquiry regarding <strong>"{contactSubject}"</strong> has been logged to the duty dispatch officer. A reply has been initiated to your email <strong>{contactEmail || currentUser?.email || 'shippercorps@truxo.net'}</strong>. Average response wait: <strong>1.4 mins</strong>.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setContactSentSuccess(false);
                        setContactMsg('');
                        setContactName('');
                        setContactEmail('');
                      }}
                      className="inline-block bg-[#121212] hover:bg-[#FFC107] hover:text-[#121212] text-white text-[10px] font-bold uppercase tracking-wider px-4 py-2 rounded-sm transition-colors cursor-pointer"
                    >
                      Log Another Ticket
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleContactSubmit} className="space-y-4 text-xs">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[10px] uppercase font-black text-black/50 mb-1">YOUR FULL NAME</label>
                        <input
                          type="text"
                          required
                          placeholder={currentUser?.name || "e.g. Rahul Sharma"}
                          className="w-full bg-[#fcfcfc] border border-black/10 focus:border-[#121212] px-3 py-2.5 text-[#121212] rounded text-xs focus:ring-1 focus:ring-[#121212] focus:outline-none placeholder-zinc-400"
                          value={contactName}
                          onChange={(e) => setContactName(e.target.value)}
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] uppercase font-black text-black/50 mb-1">EMAIL ADDRESS</label>
                        <input
                          type="email"
                          required
                          placeholder={currentUser?.email || "e.g. rahul@company.com"}
                          className="w-full bg-[#fcfcfc] border border-black/10 focus:border-[#121212] px-3 py-2.5 text-[#121212] rounded text-xs focus:ring-1 focus:ring-[#121212] focus:outline-none placeholder-zinc-400"
                          value={contactEmail}
                          onChange={(e) => setContactEmail(e.target.value)}
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[10px] uppercase font-black text-black/50 mb-1">INQUIRY DEPT / SUBJECT CATEGORY</label>
                      <select
                        className="w-full bg-[#fcfcfc] border border-black/10 focus:border-[#121212] px-3 py-2.5 text-[#121212] rounded text-xs focus:ring-1 focus:ring-[#121212] focus:outline-none"
                        value={contactSubject}
                        onChange={(e) => setContactSubject(e.target.value)}
                      >
                        <option value="General Live Support">General Live Support</option>
                        <option value="Driver Booking Query">Driver Booking Query</option>
                        <option value="Immediate Roadside Assistance">(24/7 Emergency Assistance)</option>
                        <option value="Shipper Agreement Dispute">Shipper Agreement Dispute Help</option>
                        <option value="Route Optimization Consulting">Golden Corridor Analytics</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[10px] uppercase font-black text-black/50 mb-1">YOUR MESSAGE TO DISPATCH SECRETARIAT</label>
                      <textarea
                        required
                        rows={4}
                        placeholder="State your shipment details, vehicle license plates, or active corridors queries. Include transaction invoice numbers if applicable."
                        className="w-full bg-[#fcfcfc] border border-black/10 focus:border-[#121212] px-3 py-2.5 text-[#121212] rounded text-xs focus:ring-1 focus:ring-[#121212] focus:outline-none placeholder-zinc-400 font-sans resize-none"
                        value={contactMsg}
                        onChange={(e) => setContactMsg(e.target.value)}
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={isSendingContact}
                      className="w-full bg-[#121212] hover:bg-[#FFC107] hover:text-[#121212] text-white py-3 rounded font-black uppercase text-xs tracking-wider transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {isSendingContact ? (
                        <>
                          <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                          <span>Routing ticket via Escrow channels...</span>
                        </>
                      ) : (
                        <>
                          <Send className="w-3.5 h-3.5" />
                          <span>Transmit Secure Ticket</span>
                        </>
                      )}
                    </button>
                    <p className="text-[9px] text-zinc-400 text-center leading-normal">
                      By submitting, you authorize TRUXO Logistics Desk to match this log directly with active GPS trackers. Verification token is processed through HDFC & Razorpay endpoints.
                    </p>
                  </form>
                )}
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="bg-[#121212] border-t border-white/15 py-12 text-white/50 text-xs text-left">
        <div className="max-w-7xl mx-auto px-4 md:px-6">
          
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <span className="bg-[#FFC107] text-[#121212] px-3 py-1 rounded-sm font-black text-xs tracking-wider uppercase">TRUXO</span>
              </div>
              <p className="text-white/65 leading-relaxed text-[11px]">
                TRUXO is India’s signature return load technology portal, optimizing empty fleet carrier routes and minimizing freight expenses.
              </p>
            </div>

            <div>
              <h5 className="text-[#FFC107] font-black mb-3 uppercase tracking-wider text-[10px]">Venture Portfolios</h5>
              <div className="space-y-2 text-white/70 text-[11px] font-bold">
                <p className="hover:text-white cursor-pointer select-none">Enterprise Shippers Exchange</p>
                <p className="hover:text-white cursor-pointer select-none">Fleet Analytics Sinks</p>
                <p className="hover:text-white cursor-pointer select-none">Digital Proof-Of-Delivery</p>
                <p className="hover:text-white cursor-pointer select-none">Cargo Insurance Vaults</p>
              </div>
            </div>

            <div>
              <h5 className="text-[#FFC107] font-black mb-3 uppercase tracking-wider text-[10px]">National Corridors</h5>
              <div className="space-y-2 text-white/70 text-[11px] font-bold">
                <p className="hover:text-white cursor-pointer select-none">Kolkata ➔ Rourkela Steel Corridor</p>
                <p className="hover:text-white cursor-pointer select-none">Chennai ➔ Bangalore High-Tech Loop</p>
                <p className="hover:text-white cursor-pointer select-none">Jaipur ➔ Delhi Agro Corridor</p>
                <p className="hover:text-white cursor-pointer select-none">Mumbai ➔ Ahmedabad Port Route</p>
              </div>
            </div>

            <div>
              <h5 className="text-[#FFC107] font-black mb-3 uppercase tracking-wider text-[10px]">Security Policies</h5>
              <div className="space-y-2 text-white/70 text-[11px] font-bold">
                <p className="hover:text-white cursor-pointer select-none">Razorpay Escrow Audits</p>
                <p className="hover:text-white cursor-pointer select-none">HDFC Ergo Cargo Act</p>
                <p className="hover:text-white cursor-pointer select-none">GDPR Shipper Confidentiality</p>
                <p className="hover:text-white cursor-pointer select-none">National Heavy Vehicle Permits</p>
              </div>
            </div>
          </div>

          <div className="border-t border-white/10 pt-8 flex flex-col md:flex-row justify-between items-center gap-4">
            <div>
              <p className="text-white/60">© 2026 TRUXO Logistical Technologies Private Limited. All Rights Reserved.</p>
              <p className="text-[10px] text-white/40 mt-1 font-mono">Designed for premium enterprise operations with zero empty mileage.</p>
            </div>
            <div className="flex gap-4 font-mono text-[9px] font-black tracking-widest text-white/50">
              <a href="#" className="hover:text-[#FFC107]">TERMS OF CARRIAGE</a>
              <a href="#" className="hover:text-[#FFC107]">PRIVACY ESCROW LEDGER</a>
              <a href="#" className="hover:text-[#FFC107]">SATELLITE GPS STATUS</a>
            </div>
          </div>

        </div>
      </footer>

      {/* ---- OVERLAYS GLOBAL ---- */}
      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onLoginSuccess={handleUserLogin}
        defaultRole={authDefaultRole}
      />

      <LogoutConfirmationModal
        isOpen={isLogoutModalOpen}
        onClose={() => setIsLogoutModalOpen(false)}
        onConfirm={handleConfirmLogout}
      />

      {activePayingTrip && (
        <PaymentModal
          isOpen={paymentModalOpen}
          onClose={() => {
            setPaymentModalOpen(false);
            setActivePayingTrip(null);
            setActiveBookingDetails(null);
          }}
          truckRoute={{
            pickup: activePayingTrip.currentLocation,
            destination: activePayingTrip.destination,
            price: activePayingTrip.pricePerTon * (activeBookingDetails?.weight || 10),
            owner: activePayingTrip.ownerName,
          }}
          onPaymentSuccess={handlePaymentSuccess}
        />
      )}

    </div>
  );
}
