/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate, useLocation, Routes, Route, Navigate } from 'react-router-dom';
import { ReturnTrip, Shipment, GoodsType, VehicleType, ShipmentStatus } from '../types';
import { 
  Search, 
  MapPin, 
  Truck, 
  ShieldAlert, 
  BadgeInfo, 
  ShieldCheck, 
  Phone, 
  Navigation, 
  Landmark, 
  ArrowRight, 
  Download, 
  CheckCircle2,
  DollarSign,
  Briefcase,
  AlertCircle,
  FileText,
  Clock,
  Sparkles,
  Award
} from 'lucide-react';
import { db } from '../firebase';
import { collection, addDoc, getDocs, query, where } from 'firebase/firestore';
import DigitalSignaturePad from './DigitalSignaturePad';
import LiveChat from './LiveChat';
import PodDocumentModal from './PodDocumentModal';
import LocationAutocomplete from './LocationAutocomplete';

// Leaflet custom rendering
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from 'react-leaflet';
import L from 'leaflet';

interface CustomerViewProps {
  trips: ReturnTrip[];
  shipments: Shipment[];
  onInitiatePayment: (trip: ReturnTrip, bookingDetails: any) => void;
  onUpdateShipmentStatus: (shipmentId: string, status: ShipmentStatus, podSign?: string) => void;
  selectedPickup?: string;
}

// Custom Leaflet Icons using SVG and divIcon to avoid asset mapping disruptions
const createTruckIcon = (label: string) => L.divIcon({
  html: `
    <div class="flex flex-col items-center">
      <div class="bg-amber-500 border-2 border-black text-black text-[9px] font-extrabold px-1.5 py-0.5 rounded-full shadow-lg whitespace-nowrap animate-bounce">
        ${label}
      </div>
      <div class="w-7 h-7 bg-amber-500/30 border-2 border-amber-500 rounded-full flex items-center justify-center -mt-1 shadow-md">
        <div class="w-3 h-3 bg-amber-500 rounded-full"></div>
      </div>
    </div>
  `,
  className: 'custom-leaflet-icon-truck',
  iconSize: [80, 45],
  iconAnchor: [40, 45]
});

const createOriginIcon = () => L.divIcon({
  html: `
    <div class="flex flex-col items-center">
      <div class="px-1.5 py-0.5 bg-emerald-500 text-white text-[8px] font-extrabold rounded shadow-md uppercase">Pickup</div>
      <div class="w-3 h-3 bg-emerald-500 rounded-full border-2 border-zinc-950 mt-0.5"></div>
    </div>
  `,
  className: 'custom-leaflet-icon-origin',
  iconSize: [40, 25],
  iconAnchor: [20, 25]
});

const createDestIcon = () => L.divIcon({
  html: `
    <div class="flex flex-col items-center">
      <div class="px-1.5 py-0.5 bg-rose-500 text-white text-[8px] font-extrabold rounded shadow-md uppercase font-sans">Dropoff</div>
      <div class="w-3 h-3 bg-rose-500 rounded-full border-2 border-zinc-950 mt-0.5"></div>
    </div>
  `,
  className: 'custom-leaflet-icon-dest',
  iconSize: [40, 25],
  iconAnchor: [20, 25]
});

// Helper component to auto-recenter the map view
function MapRecenter({ coords }: { coords: [number, number] }) {
  const map = useMap();
  useEffect(() => {
    if (coords && coords[0] !== 0) {
      map.setView(coords, map.getZoom(), { animate: true });
    }
  }, [coords, map]);
  return null;
}

export default function CustomerView({
  trips,
  shipments,
  onInitiatePayment,
  onUpdateShipmentStatus,
  selectedPickup = '',
}: CustomerViewProps) {
  const navigate = useNavigate();
  const location = useLocation();

  // Mapping React Router parameters to corresponding subtabs (Phase 2)
  const activeSubTab = useMemo(() => {
    const path = location.pathname;
    if (path.includes('/customer/gps-tracking') || path.includes('/customer/active-trips')) return 'active-trips';
    if (path.includes('/customer/cargo-insurance')) return 'insurance';
    if (path.includes('/customer/book-route')) return 'search';
    return ''; // Other views are handled separately
  }, [location.pathname]);

  // Toast feedback state
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [toastType, setToastType] = useState<'success' | 'info' | 'error'>('info');

  const showToast = (msg: string, type: 'success' | 'info' | 'error' = 'success') => {
    setToastMessage(msg);
    setToastType(type);
    setTimeout(() => setToastMessage(null), 4000);
  };

  // Search parameters for Book Route
  const [pickup, setPickup] = useState(selectedPickup || 'Kolkata, West Bengal');
  const [pickupLatLon, setPickupLatLon] = useState({ lat: 22.5726, lon: 88.3639 });
  
  const [destination, setDestination] = useState('Rourkela, Odisha');
  const [destLatLon, setDestLatLon] = useState({ lat: 22.2272, lon: 84.8485 });

  const [vehicleType, setVehicleType] = useState<VehicleType>('Trailer');
  const [isSearching, setIsSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<ReturnTrip[]>(trips);

  // Booking payload forms states
  const [goodsType, setGoodsType] = useState<GoodsType>('Steel');
  const [weight, setWeight] = useState(15);
  const [quantity, setQuantity] = useState(10);
  const [dimensions, setDimensions] = useState('18x8x8 ft');
  const [goodsValue, setGoodsValue] = useState(2500000); // 25 Lakhs
  const [insuranceProvider, setInsuranceProvider] = useState<string>('HDFC Ergo');

  // Active selected trip for load booking detail
  const [selectedTrip, setSelectedTrip] = useState<ReturnTrip | null>(null);

  // Active Shipment tracking index selector
  const [trackingShipmentId, setTrackingShipmentId] = useState<string>('');

  // Signature storage (for POD)
  const [signatureUrl, setSignatureUrl] = useState('');
  const [isPodModalOpen, setIsPodModalOpen] = useState(false);

  // Insurance Request Interactive Calculator states (Phase 5)
  const [insValue, setInsValue] = useState(3000000); // 30 Lakhs
  const [insType, setInsType] = useState('Machinery');
  const [insWeight, setInsWeight] = useState(18);
  const [insDistance, setInsDistance] = useState(750);
  const [isSubmittingInsurance, setIsSubmittingInsurance] = useState(false);

  // Fetch Firestore historical requests to represent clean integration
  const [firestoreBookingsCount, setFirestoreBookingsCount] = useState(0);
  const [firestoreInsuranceRequestsCount, setFirestoreInsuranceRequestsCount] = useState(0);

  // Initial setup for tracking selected ID
  useEffect(() => {
    if (shipments && shipments.length > 0 && !trackingShipmentId) {
      setTrackingShipmentId(shipments[0].id);
    }
  }, [shipments, trackingShipmentId]);

  // Read current tracking shipment details
  const currentTrackingShipment = useMemo(() => {
    return shipments.find((s) => s.id === trackingShipmentId) || shipments[0];
  }, [shipments, trackingShipmentId]);

  // Load Firestore counts on mounting
  useEffect(() => {
    const fetchCounts = async () => {
      try {
        const bSnap = await getDocs(collection(db, 'bookings'));
        setFirestoreBookingsCount(bSnap.size);
        const iSnap = await getDocs(collection(db, 'insurance_requests'));
        setFirestoreInsuranceRequestsCount(iSnap.size);
      } catch (err) {
        console.warn("Unable to fetch real Firestore count indicators:", err);
      }
    };
    fetchCounts();
  }, [activeSubTab]);

  // Handling manual search debounce / triggers
  const handleSearchFilter = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setIsSearching(true);
    
    setTimeout(() => {
      const results = trips.filter((t) => {
        const tripLoc = t.currentLocation || '';
        const tripDest = t.destination || '';
        const searchPick = pickup || '';
        const searchDest = destination || '';
        const searchVeh = vehicleType || 'Trailer';

        const matchesPickup = searchPick === '' || tripLoc?.toLowerCase()?.includes(searchPick?.toLowerCase() || "");
        const matchesDest = searchDest === '' || tripDest?.toLowerCase()?.includes(searchDest?.toLowerCase() || "");
        const matchesVehicle = !searchVeh || t.vehicleType === searchVeh;

        return matchesPickup && matchesDest && matchesVehicle;
      });
      setSearchResults(results);
      setIsSearching(false);
      showToast(`Discovered ${results.length} empty return trips matching parameters`, 'success');
    }, 600);
  };

  // Standard Formula Calculate standard Actuarial Premium Fee
  const calculatePremium = () => {
    return Math.max(100, Math.round(goodsValue * 0.0015)); 
  };

  // Phase 5 Premium = Cargo Value x 0.5%
  const computedInsuranceCargoPremium = useMemo(() => {
    return Math.round(insValue * 0.005);
  }, [insValue]);

  // Handle Book Route forms submission (Phase 3)
  const handleBookingDetailsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTrip) return;

    const finalPrice = Math.round(weight * selectedTrip.pricePerTon);
    const premiumFee = calculatePremium();

    try {
      // Phase 3 & 6: Write to Firestore bookings collection
      const bookingDoc = {
        tripId: selectedTrip.id,
        customerId: 'cust-truxo',
        customerName: 'Rohit Kumar Sahu',
        ownerId: selectedTrip.ownerId,
        ownerName: selectedTrip.ownerName,
        driverName: selectedTrip.driverName || 'Sukhwinder Singh',
        driverPhone: selectedTrip.driverPhone || '+91 99887 76655',
        vehicleNumber: selectedTrip.vehicleNumber,
        vehicleType: selectedTrip.vehicleType,
        pickupLocation: pickup,
        deliveryLocation: destination,
        goodsType,
        weight,
        value: goodsValue,
        pricePaid: finalPrice,
        paymentStatus: 'Pending',
        status: 'Booked' as ShipmentStatus,
        createdAt: new Date().toISOString()
      };

      await addDoc(collection(db, 'bookings'), bookingDoc);
      showToast("Booking recorded perfectly in secure Firestore ledger", "success");

      // Set up standard workflow payload
      onInitiatePayment(selectedTrip, {
        goodsType,
        weight,
        quantity,
        dimensions,
        goodsValue,
        insuranceProvider,
        insurancePremium: premiumFee,
      });
    } catch (err) {
      console.error("Firestore booking storage error:", err);
      showToast("Registered locally. Unable to synchronize to Cloud Firestore.", "error");
    }
  };

  // Handle Cargo Insurance formulation post (Phase 5)
  const handleInsuranceFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmittingInsurance(true);

    try {
      // Phase 5 & 6: Write to Firestore insurance_requests collection
      const insuranceDoc = {
        customerId: 'cust-truxo',
        customerName: 'Rohit Kumar Sahu (SaaS Client)',
        cargoValue: insValue,
        cargoType: insType,
        weight: insWeight,
        distance: insDistance,
        premium: computedInsuranceCargoPremium,
        coverageAmount: insValue,
        status: 'Approved',
        createdAt: new Date().toISOString()
      };

      await addDoc(collection(db, 'insurance_requests'), insuranceDoc);
      showToast(`Transit policy underwritten instantly. Premium of ₹${computedInsuranceCargoPremium} locked.`, "success");
      setFirestoreInsuranceRequestsCount(prev => prev + 1);
    } catch (err) {
      console.error("Firestore insurance storage failure:", err);
      showToast("Underwritten locally. Offline status.", "error");
    } finally {
      setIsSubmittingInsurance(false);
    }
  };

  return (
    <div className="space-y-6 text-left selection:bg-amber-500 selection:text-black font-sans relative">
      
      {/* Toast indicator panel */}
      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-100 flex items-center gap-3 bg-zinc-950 border-2 border-amber-500/50 text-white rounded-xl p-4 shadow-2xl max-w-sm animate-in slide-in-from-bottom duration-300">
          <Sparkles className="w-5 h-5 text-amber-400 shrink-0 fill-amber-400/20" />
          <div>
            <p className="text-[10px] uppercase font-bold tracking-wider text-amber-500">TRUXO SaaS Alert</p>
            <p className="text-xs text-zinc-200 mt-0.5 leading-snug">{toastMessage}</p>
          </div>
        </div>
      )}

      {/* Two-column Layout: Sidebar and Page Content (Phase 2 Upgrade) */}
      <div className="flex flex-col lg:flex-row gap-6 items-start w-full">
        {/* Sticky Professional Navigation Sidebar */}
        <div className="w-full lg:w-64 shrink-0 flex flex-nowrap lg:flex-col overflow-x-auto lg:overflow-x-visible bg-zinc-950 p-2 lg:p-4 rounded-2xl border border-zinc-850 gap-1 lg:gap-2 scrollbar-none select-none">
          <button
            onClick={() => navigate('/customer/dashboard')}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-xl transition-all cursor-pointer whitespace-nowrap ${
              location.pathname.includes('/customer/dashboard') ? 'bg-amber-500 text-black shadow-md font-bold' : 'text-zinc-400 hover:text-white hover:bg-zinc-900/50'
            }`}
          >
            <Briefcase className="w-3.5 h-3.5" /> Dashboard
          </button>
          <button
            onClick={() => navigate('/customer/book-route')}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-xl transition-all cursor-pointer whitespace-nowrap ${
              location.pathname.includes('/customer/book-route') ? 'bg-amber-500 text-black shadow-md font-bold' : 'text-zinc-400 hover:text-white hover:bg-zinc-900/50'
            }`}
          >
            <Search className="w-3.5 h-3.5" /> Book Route
          </button>
          <button
            onClick={() => navigate('/customer/gps-tracking')}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-xl transition-all cursor-pointer whitespace-nowrap ${
              location.pathname.includes('/customer/gps-tracking') ? 'bg-amber-500 text-black shadow-md font-bold' : 'text-zinc-400 hover:text-white hover:bg-zinc-900/50'
            }`}
          >
            <Navigation className="w-3.5 h-3.5" /> GPS Tracking
          </button>
          <button
            onClick={() => navigate('/customer/active-trips')}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-xl transition-all cursor-pointer whitespace-nowrap ${
              location.pathname.includes('/customer/active-trips') ? 'bg-amber-500 text-black shadow-md font-bold' : 'text-zinc-400 hover:text-white hover:bg-zinc-900/50'
            }`}
          >
            <Truck className="w-3.5 h-3.5" /> Active Trips
          </button>
          <button
            onClick={() => navigate('/customer/cargo-insurance')}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-xl transition-all cursor-pointer whitespace-nowrap ${
              location.pathname.includes('/customer/cargo-insurance') ? 'bg-amber-500 text-black shadow-md font-bold' : 'text-zinc-400 hover:text-white hover:bg-zinc-900/50'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" /> Cargo Insurance
          </button>
          <button
            onClick={() => navigate('/customer/invoices')}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-xl transition-all cursor-pointer whitespace-nowrap ${
              location.pathname.includes('/customer/invoices') ? 'bg-amber-500 text-black shadow-md font-bold' : 'text-zinc-400 hover:text-white hover:bg-zinc-900/50'
            }`}
          >
            <FileText className="w-3.5 h-3.5" /> Invoices
          </button>
          <button
            onClick={() => navigate('/customer/payments')}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-xl transition-all cursor-pointer whitespace-nowrap ${
              location.pathname.includes('/customer/payments') ? 'bg-amber-500 text-black shadow-md font-bold' : 'text-zinc-400 hover:text-white hover:bg-zinc-900/50'
            }`}
          >
            <DollarSign className="w-3.5 h-3.5" /> Payments
          </button>
          <button
            onClick={() => navigate('/customer/profile')}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-xl transition-all cursor-pointer whitespace-nowrap ${
              location.pathname.includes('/customer/profile') ? 'bg-amber-500 text-black shadow-md font-bold' : 'text-zinc-400 hover:text-white hover:bg-zinc-900/50'
            }`}
          >
            <Clock className="w-3.5 h-3.5" /> Profile
          </button>
          <button
            onClick={() => navigate('/customer/support')}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-xl transition-all cursor-pointer whitespace-nowrap ${
              location.pathname.includes('/customer/support') ? 'bg-amber-500 text-black shadow-md font-bold' : 'text-zinc-400 hover:text-white hover:bg-zinc-900/50'
            }`}
          >
            <Phone className="w-3.5 h-3.5" /> Support
          </button>
        </div>

        {/* Page Content Column */}
        <div className="flex-1 min-w-0 w-full space-y-6">
          
          {/* New Customer Dashboard View Route */}
          {location.pathname.includes('/customer/dashboard') && (
            <div className="bg-zinc-950 border border-zinc-850 rounded-2xl p-6 text-left space-y-6 animate-fadeIn duration-500 animate-in fade-in">
              <div>
                <h3 className="text-white text-base font-bold flex items-center gap-2">
                  <Briefcase className="text-amber-500 w-5 h-5 animate-pulse" /> Shipper Terminal Dashboard
                </h3>
                <p className="text-zinc-400 text-xs mt-1">Real-time telemetry and overview metrics across active freight lanes.</p>
              </div>

              {/* KPI Mini-cards Row */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-zinc-900 border border-zinc-850 p-4 rounded-xl space-y-1.5">
                  <span className="text-[9px] uppercase tracking-wider font-bold text-zinc-500 block">Active Tracking</span>
                  <p className="text-white text-xl font-black">{shipments.filter(s => s.status !== 'Delivered').length}</p>
                  <p className="text-[10px] text-zinc-400 font-mono">Consignments in Transit</p>
                </div>
                <div className="bg-zinc-900 border border-zinc-850 p-4 rounded-xl space-y-1.5">
                  <span className="text-[9px] uppercase tracking-wider font-bold text-zinc-500 block">Insured Portfolio</span>
                  <p className="text-amber-400 text-xl font-black">₹{((shipments.length || 1) * 3000000).toLocaleString()}</p>
                  <p className="text-[10px] text-zinc-400 font-mono">Actuarial Cargo Protection</p>
                </div>
                <div className="bg-zinc-900 border border-zinc-850 p-4 rounded-xl space-y-1.5">
                  <span className="text-[9px] uppercase tracking-wider font-bold text-zinc-500 block">Funds Escrowed</span>
                  <p className="text-emerald-400 text-xl font-black">
                    ₹{shipments.filter(s => s.status !== 'Delivered').reduce((sum, s) => sum + s.weight * 1400, 0).toLocaleString()}
                  </p>
                  <p className="text-[10px] text-zinc-400 font-mono">Escrowed Balance Held</p>
                </div>
                <div className="bg-zinc-900 border border-zinc-850 p-4 rounded-xl space-y-1.5">
                  <span className="text-[9px] uppercase tracking-wider font-bold text-zinc-500 block">POD clearances</span>
                  <p className="text-white text-xl font-black">{shipments.filter(s => s.status === 'Delivered').length}</p>
                  <p className="text-[10px] text-zinc-400 font-mono">Successful Deliveries</p>
                </div>
              </div>

              {/* Status Board table */}
              <div className="border border-zinc-850 rounded-xl p-4 bg-zinc-900/30 space-y-3">
                <h4 className="text-white text-xs font-bold font-mono uppercase text-amber-500">Live Active Consignments</h4>
                <div className="overflow-x-auto text-[11px]">
                  <table className="w-full text-left">
                    <thead>
                      <tr className="text-zinc-500 border-b border-zinc-900 pb-2">
                        <th className="pb-2 font-bold">Consignment</th>
                        <th className="pb-2 font-bold">Lane From/To</th>
                        <th className="pb-2 font-bold">Carrier ID</th>
                        <th className="pb-2 font-bold">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {shipments.length === 0 ? (
                        <tr>
                          <td colSpan={4} className="py-4 text-zinc-500 text-center font-mono">
                            No consignments tracked. Proceed to Book Route to source and lock a corridor.
                          </td>
                        </tr>
                      ) : (
                        shipments.slice(0, 5).map(s => (
                          <tr key={s.id} className="border-b border-zinc-900 last:border-0 hover:bg-zinc-900/50">
                            <td className="py-2.5 font-bold text-zinc-300">#{s.id}</td>
                            <td className="py-2.5 text-zinc-400">{s.pickupLocation?.split(',')[0]} ➔ {s.deliveryLocation?.split(',')[0]}</td>
                            <td className="py-2.5 font-mono text-zinc-450">{s.vehicleNumber}</td>
                            <td className="py-2.5 font-bold uppercase text-amber-500">{s.status}</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* New Customer Invoices View Route */}
          {location.pathname.includes('/customer/invoices') && (
            <div className="bg-zinc-950 border border-zinc-850 rounded-2xl p-6 text-left space-y-6 animate-fadeIn duration-500 animate-in fade-in">
              <div>
                <h3 className="text-white text-base font-bold flex items-center gap-2">
                  <FileText className="text-amber-500 w-5 h-5" /> Verified Freight Invoice Ledger
                </h3>
                <p className="text-zinc-400 text-xs mt-1">Download official business-tax PDFs and track escrow billing clearances in real-time.</p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs divide-y divide-zinc-800 animate-in fade-in">
                  <thead>
                    <tr className="text-zinc-500 text-[10px] uppercase font-bold tracking-wider0">
                      <th className="py-3 px-4">Invoice ID</th>
                      <th className="py-3 px-4">Consignment Lane</th>
                      <th className="py-3 px-4">Weight</th>
                      <th className="py-3 px-4">Subtotal</th>
                      <th className="py-3 px-4">GST (18%)</th>
                      <th className="py-3 px-4">Grand Total</th>
                      <th className="py-3 px-4">Billing Status</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-900 text-zinc-300">
                    {shipments.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="py-6 text-center text-zinc-500 font-mono">
                          No cargo invoices listed. Create book-route assignments to generate escrows.
                        </td>
                      </tr>
                    ) : (
                      shipments.map((s) => {
                        const subtotal = s.weight * 1400;
                        const gst = Math.round(subtotal * 0.18);
                        const grandTotal = subtotal + gst;
                        return (
                          <tr key={s.id} className="hover:bg-zinc-900/40">
                            <td className="py-3.5 px-4 font-mono font-bold text-amber-500">#INV-2026-{s.id}</td>
                            <td className="py-3.5 px-4">{s.pickupLocation?.split(',')[0]} ➔ {s.deliveryLocation?.split(',')[0]}</td>
                            <td className="py-3.5 px-4 font-mono">{s.weight} Tons</td>
                            <td className="py-3.5 px-4 font-mono">₹{subtotal.toLocaleString()}</td>
                            <td className="py-3.5 px-4 font-mono">₹{gst.toLocaleString()}</td>
                            <td className="py-3.5 px-4 font-mono font-bold text-white">₹{grandTotal.toLocaleString()}</td>
                            <td className="py-3.5 px-4">
                              <span className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase ${
                                s.status === 'Delivered' ? 'bg-green-500/10 text-green-400 border border-green-500/20' : 'bg-amber-400/10 text-amber-400 border border-amber-400/20'
                              }`}>
                                {s.status === 'Delivered' ? 'Paid' : 'Escrow Locked'}
                              </span>
                            </td>
                            <td className="py-3.5 px-4 text-right">
                              <button
                                onClick={() => showToast(`Invoice INV-2026-${s.id} PDF compiled successfully. Check downloads path.`, "success")}
                                className="bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 hover:border-zinc-700 text-zinc-300 hover:text-white px-2.5 py-1 rounded text-[10px] cursor-pointer"
                              >
                                Get PDF
                              </button>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* New Customer Payments View Route */}
          {location.pathname.includes('/customer/payments') && (
            <div className="bg-zinc-950 border border-zinc-850 rounded-2xl p-6 text-left space-y-6 animate-fadeIn duration-500 animate-in fade-in">
              <div>
                <h3 className="text-white text-base font-bold flex items-center gap-2">
                  <DollarSign className="text-amber-500 w-5 h-5 animate-pulse" /> Escrow Payments Audit Log
                </h3>
                <p className="text-zinc-400 text-xs mt-1">Verifications trace for all Razorpay escrow reserves held securely.</p>
              </div>
              <div className="space-y-4">
                {shipments.length === 0 ? (
                  <p className="text-zinc-500 text-center font-mono py-12">
                    No payment accounts registered yet. Find empty trucks to deploy secure backhaul escrow logs.
                  </p>
                ) : (
                  shipments.map((s) => (
                    <div key={s.id} className="p-4 bg-zinc-900/60 border border-zinc-850 rounded-xl flex flex-col md:flex-row justify-between items-start md:items-center gap-4 animate-in fade-in">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="text-[9px] font-mono bg-zinc-800 text-zinc-400 px-2 py-0.5 rounded font-bold uppercase">Escrow Block</span>
                          <span className="text-white font-bold text-xs">Agreement #{s.id}</span>
                        </div>
                        <p className="text-zinc-400 text-xs">Assigned Carrier: <span className="text-zinc-300 font-bold">{s.vehicleNumber}</span></p>
                        <p className="text-zinc-500 text-[10px]">Route: {s.pickupLocation} to {s.deliveryLocation}</p>
                      </div>
                      <div className="flex items-center gap-6">
                        <div className="text-left md:text-right">
                          <span className="text-[9px] text-zinc-500 block">Funds Held</span>
                          <p className="text-white font-black text-sm">₹{(s.weight * 1400).toLocaleString()}</p>
                        </div>
                        <div className="text-left md:text-right">
                          <span className="text-[9px] text-zinc-500 block">SaaS Status</span>
                          <p className={`text-xs font-bold ${s.status === 'Delivered' ? 'text-green-400' : 'text-amber-400 animate-pulse'}`}>
                            {s.status === 'Delivered' ? 'Released to Transporter' : 'Funded in Trust Escrow'}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* New Customer Profile View Route */}
          {location.pathname.includes('/customer/profile') && (
            <div className="bg-zinc-950 border border-zinc-850 rounded-2xl p-6 text-left max-w-2xl space-y-6 animate-fadeIn duration-500 animate-in fade-in">
              <div className="flex items-start gap-4">
                <div className="w-14 h-14 bg-amber-500 text-black flex items-center justify-center font-black text-2xl rounded-2xl shadow-xl uppercase select-none">
                  RS
                </div>
                <div>
                  <span className="inline-flex items-center gap-1 bg-green-500/10 border border-green-500/20 text-green-400 text-[9px] font-black px-2.5 py-0.5 rounded-full uppercase tracking-wider">
                    Corporate verified Shipper
                  </span>
                  <h3 className="text-white text-lg font-black mt-1">Rohit Kumar Sahu</h3>
                  <p className="text-zinc-400 text-xs mt-0.5">National Highway Cargo Escrow User License</p>
                </div>
              </div>
              <div className="border-t border-zinc-900 pt-5 grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-sans">
                <div className="bg-zinc-900 p-3 rounded-xl border border-zinc-850 space-y-1">
                  <span className="text-[9px] text-zinc-500 uppercase tracking-widest font-mono">Email ID</span>
                  <p className="text-white font-bold select-all">kumarsahurohit500@gmail.com</p>
                </div>
                <div className="bg-zinc-900 p-3 rounded-xl border border-zinc-850 space-y-1">
                  <span className="text-[9px] text-zinc-500 uppercase tracking-widest font-mono">Phone Helpline</span>
                  <p className="text-white font-bold">+91 99887 76655</p>
                </div>
                <div className="bg-zinc-900 p-3 rounded-xl border border-zinc-850 space-y-1">
                  <span className="text-[9px] text-zinc-500 uppercase tracking-widest font-mono">KYC License</span>
                  <p className="font-bold text-green-400">GSTIN / CIN Verified</p>
                </div>
                <div className="bg-zinc-900 p-3 rounded-xl border border-zinc-850 space-y-1">
                  <span className="text-[9px] text-zinc-500 uppercase tracking-widest font-mono">SaaS Membership</span>
                  <p className="text-[#FFC107] font-bold">Platinum Enterprise Member</p>
                </div>
              </div>
            </div>
          )}

          {/* New Customer Support View Route */}
          {location.pathname.includes('/customer/support') && (
            <div className="bg-zinc-950 border border-zinc-850 rounded-2xl p-6 text-left space-y-6 animate-fadeIn duration-500 animate-in fade-in font-sans">
              <div>
                <h3 className="text-white text-base font-bold flex items-center gap-2 select-none">
                  <Phone className="text-amber-500 w-5 h-5 animate-pulse" /> Submit Live Dispatch Ticket
                </h3>
                <p className="text-zinc-440 text-xs mt-1">Submit tickets directly to our hyperactive corridors tracking desk. Average ETA resolution: 12 minutes.</p>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="md:col-span-2 bg-zinc-900/40 border border-zinc-855 rounded-xl p-5 space-y-4">
                  <form onSubmit={(e) => {
                    e.preventDefault();
                    showToast("Support ticket received. Coordinator is assigned.", "success");
                  }} className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-zinc-400 text-[10px] uppercase font-bold tracking-wider mb-1.5">Contact Fullname</label>
                        <input type="text" required defaultValue="Rohit Kumar Sahu" className="w-full bg-zinc-950 border border-zinc-800 text-white px-3 py-2 text-xs rounded-lg focus:outline-none focus:border-amber-500" />
                      </div>
                      <div>
                        <label className="block text-zinc-400 text-[10px] uppercase font-bold tracking-wider mb-1.5">Email Identification</label>
                        <input type="email" required defaultValue="kumarsahurohit500@gmail.com" className="w-full bg-zinc-950 border border-zinc-800 text-white px-3 py-2 text-xs rounded-lg focus:outline-none focus:border-amber-500" />
                      </div>
                    </div>
                    <div>
                      <label className="block text-zinc-400 text-[10px] uppercase font-bold tracking-wider mb-1.5">Subject Corridor</label>
                      <select className="w-full bg-zinc-950 border border-zinc-800 text-zinc-350 px-3 py-2 text-xs rounded-lg focus:outline-none focus:border-amber-500 cursor-pointer">
                        <option>General Live Support</option>
                        <option>Delay or Coordinates Stale</option>
                        <option>Claims Underwriting Audit</option>
                        <option>Razorpay Escrow Transfer Verification</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-zinc-400 text-[10px] uppercase font-bold tracking-wider mb-1.5">Detailed Message</label>
                      <textarea rows={4} required placeholder="State your exact consignment tracking issue or dispute parameters..." className="w-full bg-zinc-950 border border-zinc-800 text-white px-3 py-2 text-xs rounded-lg focus:outline-none focus:border-amber-500" />
                    </div>
                    <button type="submit" className="bg-amber-500 hover:bg-amber-450 text-black font-extrabold text-xs py-2 px-6 rounded-lg transition-colors cursor-pointer w-full md:w-auto">
                      Transmit Signal
                    </button>
                  </form>
                </div>
                
                <div className="space-y-4">
                  <div className="bg-zinc-900 border border-zinc-850 p-4 rounded-xl space-y-2">
                    <span className="text-[8px] bg-amber-500/10 border border-amber-500/20 text-amber-500 px-2 py-0.5 rounded font-extrabold uppercase font-mono">National Corridor Help</span>
                    <p className="text-white text-xs font-bold">Corridor Desk Direct Call</p>
                    <p className="text-zinc-450 text-[11px] leading-relaxed">Direct support available 24/7 for active shippers and corporate partners. Call anytime.</p>
                    <p className="text-[#FFC107] font-bold text-xs select-all mt-1">+91 1800 247 9999</p>
                  </div>
                  <div className="bg-zinc-900 border border-zinc-850 p-4 rounded-xl space-y-2">
                    <span className="text-[8px] bg-green-500/10 border border-green-500/20 text-green-400 px-2 py-0.5 rounded font-extrabold uppercase font-mono">SaaS Live Stream</span>
                    <p className="text-white text-xs font-bold">Response Protocol</p>
                    <p className="text-zinc-450 text-[11px] leading-relaxed">System logs average operator wait queue: 4 minutes.</p>
                  </div>
                </div>
              </div>
            </div>
          )}

      {/* ======================================================= */}
      {/* PHASE 3 – BOOK ROUTE VIEW                               */}
      {/* ======================================================= */}
      {activeSubTab === 'search' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-fadeIn duration-500">
          <div className="lg:col-span-2 space-y-6">
            
            {/* Search filter block (Phase 1 Autocompletes mounted here) */}
            <div className="bg-zinc-950 border border-zinc-850 rounded-2xl p-6 relative overflow-hidden">
              <div className="absolute top-0 right-0 p-3 bg-amber-500/10 text-amber-400 text-[8px] font-mono tracking-widest font-extrabold rounded-bl-xl border-l border-b border-zinc-800">
                PRO VERSION
              </div>
              
              <h3 className="text-white text-base font-bold flex items-center gap-2">
                <Search className="text-amber-500 w-5 h-5" /> Find Empty Return Trip Trucks
              </h3>
              <p className="text-zinc-450 text-xs mt-1">Capture deep freight-discounts by booking empty backhauls instantly.</p>

              <form onSubmit={handleSearchFilter} className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-6">
                <div>
                  <label className="block text-zinc-400 text-[10px] uppercase tracking-wider font-bold mb-1.5">Pickup Location (OSM)</label>
                  <LocationAutocomplete
                    value={pickup}
                    onChange={(val) => {
                      setPickup(val.name);
                      setPickupLatLon({ lat: val.lat, lon: val.lon });
                    }}
                    placeholder="Search Pickup City..."
                  />
                </div>
                <div>
                  <label className="block text-zinc-400 text-[10px] uppercase tracking-wider font-bold mb-1.5">Delivery Location (OSM)</label>
                  <LocationAutocomplete
                    value={destination}
                    onChange={(val) => {
                      setDestination(val.name);
                      setDestLatLon({ lat: val.lat, lon: val.lon });
                    }}
                    placeholder="Search Delivery City..."
                  />
                </div>
                <div>
                  <label className="block text-zinc-400 text-[10px] uppercase tracking-wider font-bold mb-1.5">Vehicle Category</label>
                  <select
                    value={vehicleType}
                    onChange={(e) => setVehicleType(e.target.value as VehicleType)}
                    className="w-full bg-zinc-900 border border-zinc-800 text-white px-3 py-2 text-xs rounded-lg focus:outline-none focus:border-amber-500 font-sans cursor-pointer h-9"
                  >
                    <option value="Trailer">Trailer (Iron/Steel)</option>
                    <option value="Container">Container (Sacks/Parcel)</option>
                    <option value="Open Body">Open Body (Dry loads)</option>
                    <option value="Mini Truck">Mini Truck (Medium parcels)</option>
                    <option value="LCV">LCV (Light Commercial)</option>
                    <option value="Tanker">Tanker (Liquid Cargo)</option>
                  </select>
                </div>
                
                <div className="md:col-span-3 flex justify-end pt-2">
                  <button
                    type="submit"
                    disabled={isSearching}
                    className="bg-amber-500 hover:bg-amber-400 disabled:bg-zinc-800 text-black font-extrabold text-xs py-2 px-6 rounded-lg transition-transform hover:scale-102 flex items-center gap-1.5 cursor-pointer h-9"
                  >
                    {isSearching ? 'Filtering Assets...' : 'Search Backhauls'}
                  </button>
                </div>
              </form>
            </div>

            {/* Empty Backhaul Trucks Discovered Output Grid */}
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <h4 className="text-white text-xs font-extrabold uppercase tracking-widest pl-1">
                  Live Empty Returns Discovered ({searchResults.length})
                </h4>
                {firestoreBookingsCount > 0 && (
                  <span className="text-[10px] bg-zinc-900 border border-zinc-800 text-zinc-450 px-2.5 py-1 rounded-full font-mono">
                    Cloud Ledger bookings: {firestoreBookingsCount}
                  </span>
                )}
              </div>
              
              {searchResults.length === 0 ? (
                <div className="bg-zinc-950 border border-zinc-850 rounded-xl p-10 text-center">
                  <ShieldAlert className="w-10 h-10 text-amber-500 mx-auto opacity-55 mb-2" />
                  <p className="text-white text-sm font-bold">No exact backhauls match these locations</p>
                  <p className="text-zinc-500 text-xs mt-1">Try expanding search inputs or resetting autocomplete selections.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {searchResults.map((trip) => {
                    const pricePerKm = Math.max(12, Math.round(trip.pricePerTon / 30));
                    return (
                      <div
                        key={trip.id}
                        onClick={() => setSelectedTrip(trip)}
                        className={`border rounded-xl p-4 transition-all duration-300 cursor-pointer text-left focus:outline-none flex flex-col justify-between ${
                          selectedTrip?.id === trip.id
                            ? 'bg-amber-500/10 border-amber-500 ring-2 ring-amber-500/30 shadow-2xl scale-102'
                            : 'bg-zinc-950 border-zinc-850 hover:bg-zinc-900/40 hover:border-zinc-800'
                        }`}
                      >
                        <div>
                          <div className="flex justify-between items-start">
                            <span className="text-[9px] font-mono text-amber-500 font-bold bg-zinc-900 border border-zinc-800 px-2 py-0.5 rounded uppercase">
                              {trip.vehicleType}
                            </span>
                            <span className="text-[9px] text-zinc-450 font-mono">Rating: ⭐️ {trip.rating}</span>
                          </div>

                          <div className="my-4 space-y-2 text-xs text-zinc-300">
                            <div className="flex gap-2 items-center">
                              <span className="w-2 h-2 rounded-full bg-amber-500" />
                              <p className="truncate text-zinc-100">Origin: <strong>{trip.currentLocation}</strong></p>
                            </div>
                            <div className="flex gap-2 items-center">
                              <span className="w-2 h-2 rounded-full bg-zinc-600" />
                              <p className="truncate text-zinc-100">Bound: <strong>{trip.destination}</strong></p>
                            </div>
                          </div>
                        </div>

                        <div className="border-t border-zinc-850 pt-3 mt-2 flex justify-between items-center text-xs">
                          <div>
                            <p className="text-[9px] text-zinc-500 font-mono uppercase">Price Per Ton</p>
                            <p className="text-white font-extrabold text-sm">₹{trip.pricePerTon}</p>
                          </div>
                          <div className="text-right">
                            <p className="text-[9px] text-zinc-500 font-mono uppercase">Price Per KM</p>
                            <p className="text-amber-400 font-extrabold text-sm">₹{pricePerKm}/km</p>
                          </div>
                        </div>

                        <div className="mt-3">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedTrip(trip);
                            }}
                            className={`w-full text-center py-2 rounded-lg text-xs font-bold uppercase transition-all ${
                              selectedTrip?.id === trip.id
                                ? 'bg-amber-500 text-black'
                                : 'bg-zinc-900 text-zinc-300 hover:bg-zinc-800'
                            }`}
                          >
                            Book return vehicle
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Hidden cargo forms, triggers on trip element selections */}
            {selectedTrip && (
              <div className="bg-zinc-950 border border-zinc-850 rounded-2xl p-6 animate-in slide-in-from-bottom duration-300">
                <div className="flex justify-between items-center mb-4">
                  <div>
                    <h3 className="text-white text-base font-bold flex items-center gap-1.5">
                      <BadgeInfo className="w-4.5 h-4.5 text-amber-500" /> Configure Cargo parameters
                    </h3>
                    <p className="text-zinc-500 text-[10px]">Verify payload metrics for returned truck #{selectedTrip.vehicleNumber}.</p>
                  </div>
                  <button onClick={() => setSelectedTrip(null)} className="text-xs text-zinc-500 hover:text-white uppercase font-bold tracking-widest bg-zinc-900 px-3 py-1 rounded-md border border-zinc-800">Cancel</button>
                </div>

                <form onSubmit={handleBookingDetailsSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-zinc-400 text-[9px] uppercase tracking-wider font-bold mb-1">Select Goods Material</label>
                    <select
                      value={goodsType}
                      onChange={(e) => setGoodsType(e.target.value as GoodsType)}
                      className="w-full bg-zinc-900 border border-zinc-800 text-white px-3 py-1.5 text-xs rounded-lg focus:outline-none focus:border-amber-500 font-sans cursor-pointer h-9"
                    >
                      <option value="Steel">Steel Industrial Rails</option>
                      <option value="Cement">Cement Bulk Sacks</option>
                      <option value="Agricultural Products">Agriculture Spices</option>
                      <option value="Electronics">Telecom Batteries & Parts</option>
                      <option value="Chemicals">Non-Hazardous Compounds</option>
                      <option value="Textiles">Garment Rolls</option>
                      <option value="Machinery">Industrial Tools / Castings</option>
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-zinc-400 text-[9px] uppercase tracking-wider font-bold mb-1">Weight (Tons)</label>
                      <input
                        type="number"
                        required
                        max={selectedTrip.capacityAvailable}
                        min={1}
                        value={weight}
                        onChange={(e) => setWeight(Number(e.target.value))}
                        className="w-full bg-zinc-900 border border-zinc-800 text-white px-3 py-1.5 text-xs rounded-lg focus:outline-none focus:border-amber-500 text-center h-9"
                      />
                    </div>
                    <div>
                      <label className="block text-zinc-400 text-[9px] uppercase tracking-wider font-bold mb-1">Volume Quantity</label>
                      <input
                        type="number"
                        required
                        min={1}
                        value={quantity}
                        onChange={(e) => setQuantity(Number(e.target.value))}
                        className="w-full bg-zinc-900 border border-zinc-800 text-white px-3 py-1.5 text-xs rounded-lg focus:outline-none focus:border-amber-500 text-center h-9"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-zinc-400 text-[9px] uppercase tracking-wider font-bold mb-1">Outer Dimensions (L x W x H)</label>
                    <input
                      type="text"
                      required
                      value={dimensions}
                      onChange={(e) => setDimensions(e.target.value)}
                      className="w-full bg-zinc-900 border border-zinc-800 text-white px-3 py-1.5 text-xs rounded-lg focus:outline-none focus:border-amber-500 font-sans h-9"
                    />
                  </div>

                  <div>
                    <label className="block text-zinc-400 text-[9px] uppercase tracking-wider font-bold mb-1">Cargo Declared Value (INR)</label>
                    <input
                      type="number"
                      required
                      min={10000}
                      value={goodsValue}
                      onChange={(e) => setGoodsValue(Number(e.target.value))}
                      className="w-full bg-zinc-900 border border-zinc-800 text-white px-3 py-1.5 text-xs rounded-lg focus:outline-none focus:border-amber-500 font-sans h-9"
                    />
                  </div>

                  {/* Cargo Protection Insurance Selector Block */}
                  <div className="md:col-span-2 border-t border-zinc-850 pt-4 mt-2">
                    <div className="flex justify-between items-center bg-zinc-900 p-3 rounded-xl border border-zinc-800">
                      <div className="flex gap-2.5 items-start text-left">
                        <input
                          type="checkbox"
                          defaultChecked
                          className="w-4 h-4 text-amber-500 rounded accent-amber-500 mt-0.5 cursor-pointer"
                          id="insCheckbox"
                        />
                        <div>
                          <label htmlFor="insCheckbox" className="text-white text-xs font-bold cursor-pointer flex items-center gap-1 font-sans">
                            Avail Transit Cargo Protection
                          </label>
                          <p className="text-[9px] text-zinc-500 mt-0.5">Partnered with HDFC Ergo underwritings. Covers collision, damage, theft, highway fire.</p>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-[9px] text-zinc-550 uppercase tracking-wide">Premium Auto Rate</p>
                        <p className="text-xs font-bold text-emerald-400 font-mono">₹{calculatePremium()}</p>
                      </div>
                    </div>
                  </div>

                  <div className="md:col-span-2 text-right mt-3">
                    <button
                      type="submit"
                      className="bg-amber-500 hover:bg-amber-400 text-black font-extrabold text-xs py-2.5 px-6 rounded-lg transition-all shadow-md flex items-center gap-1.5 ml-auto cursor-pointer font-sans"
                    >
                      Confirm Booking & Escrow Fund <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </form>
              </div>
            )}
          </div>

          <div>
            <div className="bg-zinc-950 border border-zinc-850 rounded-2xl p-5 space-y-4">
              <h4 className="text-white text-xs font-bold uppercase tracking-wider pb-2 border-b border-zinc-900">AI Freight Optimizer</h4>
              
              <div className="bg-zinc-900 border border-zinc-850 rounded-xl p-3 text-left">
                <span className="text-[8px] text-amber-500 font-mono font-extrabold tracking-uppercase block">RATE REDICTION COGNITION</span>
                <p className="text-white font-bold text-sm mt-1">₹1,150 / Ton (Recommended)</p>
                <p className="text-[9px] text-zinc-500 mt-1 leading-snug">Based on historic backhaul parameters near Kolkata region. Saves 45% budget.</p>
              </div>

              <div className="bg-zinc-900 border border-zinc-855 rounded-xl p-3 text-left">
                <span className="text-[8px] text-emerald-400 font-mono font-extrabold tracking-uppercase block">AVOID STATE TOLLS ON ROAD</span>
                <p className="text-white font-bold text-sm mt-1">Saves ₹2,500 via bypass</p>
                <p className="text-[9px] text-zinc-500 mt-1 leading-snug">Avoid high congestion points near National Highways to maximize driver ETA.</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================= */}
      {/* PHASE 4 – LIVE GPS TRACKING VIEW                        */}
      {/* ======================================================= */}
      {activeSubTab === 'active-trips' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-fadeIn duration-500">
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-zinc-950 border border-zinc-850 rounded-2xl p-6">
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-5 gap-3">
                <div>
                  <span className="text-amber-500 font-mono text-[9px] tracking-widest uppercase font-extrabold block">GPS Satellite Fleet Geolocation</span>
                  <h3 className="text-white text-lg font-bold flex items-center gap-1.5 select-none">
                    <Navigation className="w-5 h-5 text-amber-500 animate-pulse" /> Active Consignments Tracking
                  </h3>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-[10px] text-zinc-500 uppercase tracking-wide">Tracking:</span>
                  <select
                    value={trackingShipmentId}
                    onChange={(e) => setTrackingShipmentId(e.target.value)}
                    className="bg-zinc-900 border border-zinc-800 text-white text-xs px-2.5 py-1.5 rounded-lg focus:outline-none focus:border-amber-500 cursor-pointer h-8"
                  >
                    {shipments.map((s) => (
                      <option key={s.id} value={s.id}>ID: #{s.id} (Status: {s.status})</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Leaflet OSM Interactive Map representation */}
              {currentTrackingShipment ? (
                <div className="h-[360px] bg-zinc-900 rounded-xl relative overflow-hidden border border-zinc-800 flex flex-col justify-end">
                  
                  {/* React Leaflet Map Mounting with OSM Tiles (Phase 4) */}
                  <MapContainer
                    center={[currentTrackingShipment.currentLat || 22.56, currentTrackingShipment.currentLng || 88.36]}
                    zoom={6}
                    style={{ height: '100%', width: '100%', borderRadius: '12px', zIndex: 10 }}
                    key={`${currentTrackingShipment.id}-${currentTrackingShipment.currentLat}`}
                    zoomControl={false}
                  >
                    <TileLayer
                      attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                      url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                    />

                    {/* Standard Truck coordinate node pointer */}
                    <Marker 
                      position={[currentTrackingShipment.currentLat || 22.56, currentTrackingShipment.currentLng || 88.36]}
                      icon={createTruckIcon(currentTrackingShipment.vehicleNumber)}
                    >
                      <Popup>
                        <div className="text-zinc-950 font-sans p-1 text-xs">
                          <p className="font-extrabold text-black uppercase">{currentTrackingShipment.vehicleNumber}</p>
                          <p className="text-[10px] text-zinc-500 mt-0.5">Speed: {currentTrackingShipment.speed} km/h</p>
                        </div>
                      </Popup>
                    </Marker>

                    {/* Origin marker */}
                    <Marker 
                      position={currentTrackingShipment.routeCoordinates && currentTrackingShipment.routeCoordinates[0] ? currentTrackingShipment.routeCoordinates[0] : [22.56, 88.36]}
                      icon={createOriginIcon()}
                    />

                    {/* Destination marker */}
                    <Marker 
                      position={currentTrackingShipment.routeCoordinates && currentTrackingShipment.routeCoordinates[currentTrackingShipment.routeCoordinates.length - 1] ? currentTrackingShipment.routeCoordinates[currentTrackingShipment.routeCoordinates.length - 1] : [22.25, 84.88]}
                      icon={createDestIcon()}
                    />

                    {/* Polyline mapping representation */}
                    {currentTrackingShipment.routeCoordinates && (
                      <Polyline 
                        positions={currentTrackingShipment.routeCoordinates} 
                        color="#F59E0B" 
                        weight={3}
                        dashArray="6, 8"
                      />
                    )}

                    {/* Auto center component trigger */}
                    <MapRecenter coords={[currentTrackingShipment.currentLat || 22.56, currentTrackingShipment.currentLng || 88.36]} />
                  </MapContainer>

                  {/* Absolute positioning GPS telemetry status bar HUD */}
                  <div className="absolute top-3 left-3 bg-zinc-950/90 border border-zinc-800 roundedpx-2 py-1 text-[9px] font-mono text-zinc-350 z-40 p-2 border border-zinc-800">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping inline-block mr-1.5" />
                    SATELLITE SYNC: ACTIVE GPS STREAM PING
                  </div>

                  {/* Summary of tracking metrics inside satellite map overlay */}
                  <div className="absolute left-3 right-3 bottom-3 bg-zinc-950/95 border-2 border-zinc-900 rounded-xl p-3 z-40 flex justify-between items-center text-xs backdrop-blur-md">
                    <div>
                      <span className="text-[8px] text-zinc-500 font-mono uppercase block">Driver Identity</span>
                      <p className="text-white font-bold leading-none mt-1">{currentTrackingShipment.driverName}</p>
                      <p className="text-zinc-500 text-[9px] mt-0.5 font-mono">{currentTrackingShipment.driverPhone}</p>
                    </div>
                    <div>
                      <span className="text-[8px] text-zinc-500 font-mono uppercase block">ETA Milestone</span>
                      <p className="text-white font-bold leading-none mt-1 text-center">{currentTrackingShipment.eta}</p>
                      <p className="text-[9px] text-zinc-500 mt-0.5 text-center">{currentTrackingShipment?.speed || 0} km/h speed</p>
                    </div>
                    <div className="text-right">
                      <span className="text-[8px] text-zinc-500 font-mono uppercase block">Consignment Status</span>
                      <p className="text-amber-400 font-bold leading-none mt-1 uppercase">{currentTrackingShipment.status}</p>
                      <p className="text-[9px] text-zinc-450 mt-0.5 font-mono">{currentTrackingShipment.weight} Tons Cargo</p>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="h-[200px] bg-zinc-900 rounded-xl flex items-center justify-center border border-zinc-800">
                  <p className="text-zinc-450 text-xs">No active shipments to geolocate.</p>
                </div>
              )}

              {/* Status Milestones Journey Tracker */}
              {currentTrackingShipment && (
                <div className="my-6 border-t border-zinc-850 pt-5 text-left">
                  <h4 className="text-zinc-400 text-xs font-bold uppercase tracking-wide mb-3">Voyage Milestones Status Timeline</h4>
                  <div className="grid grid-cols-2 md:grid-cols-5 gap-2">
                    {(['Booked', 'Loading', 'In Transit', 'Arrived', 'Delivered'] as ShipmentStatus[]).map((st) => {
                      const stages = ['Booked', 'Loading', 'In Transit', 'Arrived', 'Delivered'];
                      const currentIdx = stages.indexOf(currentTrackingShipment.status);
                      const stateIdx = stages.indexOf(st);
                      const isCompleted = stateIdx <= currentIdx;

                      return (
                        <div
                          key={st}
                          className={`p-2.5 rounded-lg border text-center transition-colors ${
                            st === currentTrackingShipment.status
                              ? 'bg-amber-500/15 border-amber-500 text-amber-500 font-bold'
                              : isCompleted
                              ? 'bg-zinc-900/60 border-zinc-800 text-zinc-300'
                              : 'bg-zinc-950 border-zinc-850 text-zinc-600'
                          }`}
                        >
                          <p className="text-[10px] font-bold">{st}</p>
                          <p className="text-[8px] mt-0.5">{isCompleted ? '✓ Completed' : 'Pending'}</p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Dynamic Action Controls for Consignees */}
              {currentTrackingShipment && (
                <div className="mt-4">
                  {currentTrackingShipment.status === 'In Transit' && (
                    <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4 flex justify-between items-center text-left">
                      <div>
                        <p className="text-white text-xs font-bold">Has the vehicle arrived at the unloading warehouse?</p>
                        <p className="text-zinc-500 text-[10px] mt-0.5">Please transition to arrived. Driver is requesting delivery checks.</p>
                      </div>
                      <button
                        onClick={() => onUpdateShipmentStatus(currentTrackingShipment.id, 'Arrived')}
                        className="bg-amber-500 hover:bg-amber-600 text-black font-semibold text-xs py-2 px-4 rounded-lg transition-colors cursor-pointer font-sans"
                      >
                        Confirm Arrival (Arrived)
                      </button>
                    </div>
                  )}

                  {currentTrackingShipment.status === 'Arrived' && (
                    <div className="space-y-4 bg-zinc-900 border border-zinc-800 rounded-xl p-4 text-left">
                      <div>
                        <p className="text-white text-xs font-bold">Warehouse Consignee Digital Signature Verification</p>
                        <p className="text-zinc-400 text-[10px] mt-0.5">Please write or draw signature inside pad. Capturing POD clears trust escrows.</p>
                      </div>

                      <DigitalSignaturePad
                        onSaveSignature={(data) => setSignatureUrl(data)}
                        savedSignatureUrl={currentTrackingShipment.pod?.signatureUrl}
                      />

                      <div className="text-right">
                        <button
                          onClick={() => {
                            onUpdateShipmentStatus(
                              currentTrackingShipment.id, 
                              'Delivered', 
                              signatureUrl || 'https://images.unsplash.com/photo-1599508704512-2f19efd1e35f?w=120'
                            );
                            showToast("Digital Proof of Delivery registered inside securely locked blocks.", "success");
                          }}
                          disabled={!signatureUrl}
                          className={`text-xs font-bold py-2 px-4 rounded-lg transition-colors ${
                            signatureUrl
                              ? 'bg-green-500 hover:bg-green-600 text-white cursor-pointer shadow font-sans'
                              : 'bg-zinc-800 text-zinc-500 cursor-not-allowed font-sans'
                          }`}
                        >
                          Approve Signature and Close Consignment
                        </button>
                      </div>
                    </div>
                  )}

                  {currentTrackingShipment.status === 'Delivered' && (
                    <div className="bg-zinc-900/40 border border-zinc-850 rounded-xl p-4 flex flex-col md:flex-row justify-between items-start md:items-center gap-3 text-left">
                      <div>
                        <span className="bg-emerald-500/15 text-emerald-400 text-[9px] font-bold px-2.5 py-0.5 rounded border border-emerald-500/20 inline-block uppercase tracking-wide font-mono">Consignment Safe</span>
                        <p className="text-white text-xs font-bold mt-1.5 leading-snug">Digital Proof Of Delivery Verified Successfully</p>
                        <p className="text-zinc-500 text-[10px] mt-0.5">Approved signature recorded inside cryptographic blocks.</p>
                      </div>
                      <button
                        onClick={() => setIsPodModalOpen(true)}
                        className="bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-zinc-100 text-xs font-semibold py-1.5 px-3.5 rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer shrink-0 font-sans"
                      >
                        <Download className="w-3.5 h-3.5 text-amber-500" /> Export Digital POD PDF
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Direct driver-owner satellite communicator module */}
            {currentTrackingShipment && (
              <div className="bg-zinc-950 border border-zinc-850 rounded-2xl p-5 text-left">
                <h3 className="text-white text-sm font-extrabold uppercase tracking-wide mb-1">Satellite Voyage Communicator</h3>
                <p className="text-zinc-500 text-[10px] mb-4">Direct coordinate matching dialogue with drivers and fleet operator supervisors.</p>
                
                <LiveChat
                  shipmentId={currentTrackingShipment.id}
                  driverName={currentTrackingShipment.driverName}
                  driverPhone={currentTrackingShipment.driverPhone}
                  ownerName={currentTrackingShipment.ownerName}
                  ownerPhone={'+91 99887 76655'}
                  currentUserRole={'Customer'}
                />
              </div>
            )}
          </div>

          <div>
            <div className="bg-zinc-950 border border-zinc-850 rounded-2xl p-5 text-left">
              <h4 className="text-white text-xs font-bold uppercase tracking-wider mb-3 pb-2 border-b border-zinc-900">
                Active Shipments ({shipments.length})
              </h4>
              <div className="space-y-3 max-h-[350px] overflow-y-auto">
                {shipments.map((s) => (
                  <div
                    key={s.id}
                    onClick={() => setTrackingShipmentId(s.id)}
                    className={`p-3 rounded-xl border text-left cursor-pointer transition-colors ${
                      trackingShipmentId === s.id 
                        ? 'bg-amber-500/10 border-amber-500 font-sans' 
                        : 'bg-zinc-900 border-zinc-850 hover:border-zinc-800 font-sans'
                    }`}
                  >
                    <div className="flex justify-between items-baseline">
                      <span className="text-white font-bold text-[11px]">ID: #{s.id}</span>
                      <span className="text-[9px] font-mono text-zinc-400 uppercase font-bold">{s.status}</span>
                    </div>
                    <p className="text-[10px] text-zinc-400 mt-1.5 truncate">
                      {s.pickupLocation?.split(',')[0]} ➔ {s.deliveryLocation?.split(',')[0]}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================= */}
      {/* PHASE 5 – CARGO INSURANCE VIEW                          */}
      {/* ======================================================= */}
      {activeSubTab === 'insurance' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-fadeIn duration-500">
          <div className="lg:col-span-2 space-y-6">
            
            {/* Dedicated Insurance Request Form Cockpit (Phase 5) */}
            <div className="bg-zinc-950 border border-zinc-850 rounded-2xl p-6 text-left">
              <h3 className="text-white text-base font-extrabold flex items-center gap-2 select-none uppercase tracking-tight">
                <ShieldCheck className="text-amber-500 w-5.5 h-5.5" /> Underwrite New Cargo Protection Policy
              </h3>
              <p className="text-zinc-400 text-xs mt-1">
                Calculate actuarial insurance rates and secure coverage on the fly with partnered institutional underwriters.
              </p>

              <form onSubmit={handleInsuranceFormSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-6">
                <div>
                  <label className="block text-zinc-400 text-[10px] uppercase tracking-wider font-extrabold mb-1.5">Cargo Declared Value (INR)</label>
                  <div className="relative">
                    <DollarSign className="absolute left-2.5 top-2 text-zinc-500 w-3.5 h-3.5" />
                    <input
                      type="number"
                      required
                      min={100000}
                      value={insValue}
                      onChange={(e) => setInsValue(Number(e.target.value))}
                      className="w-full h-8 bg-zinc-900 border border-zinc-800 text-white pl-8 pr-3 py-1 text-xs rounded-lg focus:outline-none focus:border-amber-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-zinc-400 text-[10px] uppercase tracking-wider font-extrabold mb-1.5">Material Material Category</label>
                  <select
                    value={insType}
                    onChange={(e) => setInsType(e.target.value)}
                    className="w-full h-8 bg-zinc-900 border border-zinc-800 text-white px-3 py-1 text-xs rounded-lg focus:outline-none focus:border-amber-500 font-sans cursor-pointer"
                  >
                    <option value="Machinery">Dry Heavy Industrial Tools</option>
                    <option value="Steel">Raw Steel Sheets & Rebars</option>
                    <option value="Cement">Cement Pulverised Bags</option>
                    <option value="Electronics">Commercial Chips & Batterys</option>
                    <option value="Chemicals">Non Hazardous Compounds</option>
                    <option value="Agri">Agricultural Spices & Grains</option>
                  </select>
                </div>

                <div>
                  <label className="block text-zinc-400 text-[10px] uppercase tracking-wider font-extrabold mb-1.5">Consignment Tonnage (Tons)</label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={insWeight}
                    onChange={(e) => setInsWeight(Number(e.target.value))}
                    className="w-full h-8 bg-zinc-900 border border-zinc-800 text-white px-3 py-1 text-xs rounded-lg focus:outline-none focus:border-amber-500 text-center"
                  />
                </div>

                <div>
                  <label className="block text-zinc-400 text-[10px] uppercase tracking-wider font-extrabold mb-1.5 font-sans">Geographical Route distance (KM)</label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={insDistance}
                    onChange={(e) => setInsDistance(Number(e.target.value))}
                    className="w-full h-8 bg-zinc-900 border border-zinc-800 text-white px-3 py-1 text-xs rounded-lg focus:outline-none focus:border-amber-500 text-center"
                  />
                </div>

                <div className="md:col-span-2 border-t border-zinc-900 pt-4 mt-2 flex justify-between items-center bg-zinc-900/60 p-4 rounded-xl border border-zinc-850">
                  <div>
                    <span className="text-[8px] text-zinc-550 uppercase tracking-widest font-mono">AUTOMATIC UNDERWRITING QUOTE</span>
                    <p className="text-white text-base font-extrabold mt-1">₹{computedInsuranceCargoPremium}</p>
                    <p className="text-[10px] text-zinc-500 mt-0.5 font-sans">Formula: Value ({insValue}) × 0.5% premium rate.</p>
                  </div>

                  <div>
                    <span className="text-[8px] text-emerald-400 uppercase tracking-widest font-mono block text-right font-extrabold">Active coverage Amount</span>
                    <p className="text-emerald-400 text-base font-extrabold mt-0.5 text-right font-mono">₹{insValue}</p>
                    <p className="text-[10px] text-zinc-550 text-right mt-0.5 font-sans">100% full transit value guaranteed.</p>
                  </div>
                </div>

                <div className="md:col-span-2 text-right mt-2">
                  <button
                    type="submit"
                    disabled={isSubmittingInsurance}
                    className="bg-amber-500 hover:bg-amber-400 disabled:bg-zinc-800 text-black font-extrabold text-xs py-2 px-6 rounded-lg transition-all h-9 flex items-center justify-center gap-1.5 ml-auto cursor-pointer font-sans"
                  >
                    {isSubmittingInsurance ? 'Posting policy...' : 'Underwrite Policy instantly'}
                  </button>
                </div>
              </form>
            </div>

            {/* Insurance details information */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-zinc-950 border border-zinc-850 rounded-2xl p-5 text-left">
                <span className="text-[8px] bg-amber-500/10 border border-amber-500/20 text-amber-500 px-2 py-0.5 rounded font-extrabold uppercase font-mono">Guarantee scope</span>
                <p className="text-white font-semibold text-sm mt-3 font-sans">Transit Protection Scope</p>
                <p className="text-zinc-500 text-[11px] mt-1.5 leading-relaxed leading-snug">
                  Covers complete transport assets against accidental impact damage, vehicular capsizing on federal highways, container electrical fires, Natural Disasters, and organized cargo robbery.
                </p>
              </div>

              <div className="bg-zinc-950 border border-zinc-850 rounded-2xl p-5 text-left">
                <span className="text-[8px] bg-green-500/15 text-green-400 px-2 py-0.5 rounded font-extrabold uppercase font-mono border border-green-500/20">Instant Settlements</span>
                <p className="text-white font-semibold text-sm mt-3 font-sans">Active Claim Settlement Guidelines</p>
                <p className="text-zinc-504 text-zinc-500 text-[11px] mt-1.5 leading-snug">
                  Report cargo damage within 48-hours using unloading photographic reports directly from the terminal cockpit. Underwriter reviews and resolves compensation payouts directly to registered bank escrow accounts.
                </p>
              </div>
            </div>
          </div>

          <div>
            <div className="bg-zinc-950 border border-zinc-850 rounded-2xl p-5 text-left space-y-4">
              <h4 className="text-white text-xs font-bold uppercase tracking-wider pb-2 border-b border-zinc-900 flex items-center justify-between">
                <span>Claims Guidance Help</span>
                {firestoreInsuranceRequestsCount > 0 && (
                  <span className="text-[8px] text-zinc-500 bg-zinc-900 border border-zinc-850 px-2 py-0.5 rounded-full">
                    Active policies: {firestoreInsuranceRequestsCount}
                  </span>
                )}
              </h4>
              <p className="text-zinc-400 text-[11px] mt-2 leading-relaxed leading-snug">
                Claims adjusters audit incident packets with high transparency. Ensure photos are uploaded prior to authorizing warehouse signatures on digital signature pads.
              </p>
              <div className="p-3 bg-zinc-900 rounded-xl border border-zinc-800 text-[10px] text-zinc-500 text-center font-mono uppercase">
                Claims Tollfree: +91 1800 247 9999
              </div>
            </div>
          </div>
        </div>
      )}

      {currentTrackingShipment && (
        <PodDocumentModal
          isOpen={isPodModalOpen}
          onClose={() => setIsPodModalOpen(false)}
          shipment={currentTrackingShipment}
        />
      )}
        </div>
      </div>
    </div>
  );
}
