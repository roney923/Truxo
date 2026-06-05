/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ReturnTrip, Vehicle, VehicleType } from '../types';
import { Truck, PlusCircle, CreditCard, LineChart, FileText, CheckCircle, Clock, ShieldCheck, Navigation, Users, Search, DollarSign, Phone, Briefcase } from 'lucide-react';
import LocationAutocomplete from './LocationAutocomplete';


interface TruckOwnerViewProps {
  vehicles: Vehicle[];
  trips: ReturnTrip[];
  onAddVehicle: (v: Partial<Vehicle>) => void;
  onAddTrip: (t: Partial<ReturnTrip>) => void;
}

export default function TruckOwnerView({
  vehicles,
  trips,
  onAddVehicle,
  onAddTrip,
}: TruckOwnerViewProps) {
  const location = useLocation();
  const navigate = useNavigate();

  // Mapping React Router parameters to corresponding subtabs (Phase 2 Upgrade)
  const activeSubTab = useMemo(() => {
    const path = location.pathname;
    if (path.includes('/truck-owner/post-truck')) return 'post-trip';
    if (path.includes('/truck-owner/earnings') || path.includes('/truck-owner/analytics')) return 'analytics';
    if (path.includes('/truck-owner/my-trucks')) return 'fleet';
    return ''; // Other tabs handled individually
  }, [location.pathname]);

  // Register vehicle form
  const [vehicleNumber, setVehicleNumber] = useState('');
  const [vehicleType, setVehicleType] = useState<VehicleType>('Trailer');
  const [capacity, setCapacity] = useState(15);
  const [rcFile, setRcFile] = useState(false);
  const [insFile, setInsFile] = useState(false);
  const [permFile, setPermFile] = useState(false);

  // Post trip form
  const [curLoc, setCurLoc] = useState('Kolkata, West Bengal');
  const [loadPt, setLoadPt] = useState('Howrah Depot');
  const [dest, setDest] = useState('Rourkela, Odisha');
  const [availDate, setAvailDate] = useState('2026-06-07');
  const [availCap, setAvailCap] = useState(15);
  const [priceTon, setPriceTon] = useState(1400);
  const [assignedDriver, setAssignedDriver] = useState('');

  // Add driver form
  const [drvName, setDrvName] = useState('');
  const [drvPhone, setDrvPhone] = useState('');
  const [drvLicense, setDrvLicense] = useState('');

  // Submit states
  const [actionDone, setActionDone] = useState('');

  const handleRegisterVehicle = (e: React.FormEvent) => {
    e.preventDefault();
    if (!vehicleNumber) return;

    onAddVehicle({
      vehicleNumber,
      vehicleType,
      capacity,
      rcUrl: rcFile ? 'rc_upload_auth.pdf' : undefined,
      insuranceUrl: insFile ? 'ins_upload_auth.pdf' : undefined,
      permitUrl: permFile ? 'permit_upload_auth.pdf' : undefined,
    });

    setVehicleNumber('');
    setActionDone('vehicle');
    setTimeout(() => setActionDone(''), 3000);
  };

  const handlePostTripSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!dest) return;

    onAddTrip({
      vehicleNumber: vehicles[0]?.vehicleNumber || 'MH-12-QW-8845',
      vehicleType: vehicles[0]?.vehicleType || 'Trailer',
      capacityAvailable: availCap,
      currentLocation: curLoc,
      loadingPoint: loadPt,
      destination: dest,
      availableDate: availDate,
      expectedArrival: availDate,
      pricePerTon: priceTon,
      driverId: 'drv-' + Math.random().toString(36).substring(2, 6).toUpperCase(),
      driverName: drvName || 'Self Operated',
      driverPhone: drvPhone || '+91 91234 56789',
    });

    setActionDone('trip');
    setDrvName('');
    setDrvPhone('');
    setTimeout(() => setActionDone(''), 3000);
  };

  // Static stats calculation
  const totalTonsPosted = trips.reduce((acc, t) => acc + t.capacityAvailable, 0);
  const avgExpectedRate = trips.length ? Math.round(trips.reduce((acc, t) => acc + t.pricePerTon, 0) / trips.length) : 1200;

  return (
    <div className="space-y-6 text-left selection:bg-amber-500 selection:text-black">
      
      {/* Two-column Layout: Sidebar and Content */}
      <div className="flex flex-col lg:flex-row gap-6 items-start w-full font-sans">
        {/* Sticky Professional Navigation Sidebar */}
        <div className="w-full lg:w-64 shrink-0 flex flex-nowrap lg:flex-col overflow-x-auto lg:overflow-x-visible bg-zinc-950 p-2 lg:p-4 rounded-2xl border border-zinc-850 gap-1 lg:gap-2 scrollbar-none select-none">
          <button
            onClick={() => navigate('/truck-owner/dashboard')}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-xl transition-all cursor-pointer whitespace-nowrap ${
              location.pathname.includes('/truck-owner/dashboard') ? 'bg-amber-500 text-black shadow-md font-bold' : 'text-zinc-400 hover:text-white hover:bg-zinc-900/50'
            }`}
          >
            <Briefcase className="w-3.5 h-3.5" /> Dashboard
          </button>
          <button
            onClick={() => navigate('/truck-owner/post-truck')}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-xl transition-all cursor-pointer whitespace-nowrap ${
              location.pathname.includes('/truck-owner/post-truck') ? 'bg-amber-500 text-black shadow-md font-bold' : 'text-zinc-400 hover:text-white hover:bg-zinc-900/50'
            }`}
          >
            <PlusCircle className="w-3.5 h-3.5" /> Post Truck
          </button>
          <button
            onClick={() => navigate('/truck-owner/my-trucks')}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-xl transition-all cursor-pointer whitespace-nowrap ${
              location.pathname.includes('/truck-owner/my-trucks') ? 'bg-amber-500 text-black shadow-md font-bold' : 'text-zinc-400 hover:text-white hover:bg-zinc-900/50'
            }`}
          >
            <Truck className="w-3.5 h-3.5" /> My Trucks
          </button>
          <button
            onClick={() => navigate('/truck-owner/bookings')}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-xl transition-all cursor-pointer whitespace-nowrap ${
              location.pathname.includes('/truck-owner/bookings') ? 'bg-amber-500 text-black shadow-md font-bold' : 'text-zinc-400 hover:text-white hover:bg-zinc-900/50'
            }`}
          >
            <FileText className="w-3.5 h-3.5" /> Bookings
          </button>
          <button
            onClick={() => navigate('/truck-owner/earnings')}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-xl transition-all cursor-pointer whitespace-nowrap ${
              location.pathname.includes('/truck-owner/earnings') ? 'bg-amber-500 text-black shadow-md font-bold' : 'text-zinc-400 hover:text-white hover:bg-zinc-900/50'
            }`}
          >
            <LineChart className="w-3.5 h-3.5" /> Earnings
          </button>
          <button
            onClick={() => navigate('/truck-owner/tracking')}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-xl transition-all cursor-pointer whitespace-nowrap ${
              location.pathname.includes('/truck-owner/tracking') ? 'bg-amber-500 text-black shadow-md font-bold' : 'text-zinc-400 hover:text-white hover:bg-zinc-900/50'
            }`}
          >
            <Navigation className="w-3.5 h-3.5" /> Tracking
          </button>
          <button
            onClick={() => navigate('/truck-owner/profile')}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-xl transition-all cursor-pointer whitespace-nowrap ${
              location.pathname.includes('/truck-owner/profile') ? 'bg-amber-500 text-black shadow-md font-bold' : 'text-zinc-400 hover:text-white hover:bg-zinc-900/50'
            }`}
          >
            <Clock className="w-3.5 h-3.5" /> Profile
          </button>
        </div>

        {/* Content Pane */}
        <div className="flex-1 w-full min-w-0 space-y-6">

          {/* New Truck Owner Dashboard View */}
          {location.pathname.includes('/truck-owner/dashboard') && (
            <div className="bg-zinc-950 border border-zinc-850 rounded-2xl p-6 text-left space-y-6 animate-fadeIn duration-500">
              <div>
                <h3 className="text-white text-base font-bold flex items-center gap-2">
                  <Briefcase className="text-amber-500 w-5 h-5 animate-pulse" /> Fleet Manager Terminal
                </h3>
                <p className="text-zinc-450 text-xs mt-1">Real-time telemetry and overview of transporter operations and registered tonnage.</p>
              </div>

              {/* KPI Minicards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-zinc-900 border border-zinc-850 p-4 rounded-xl space-y-1.5">
                  <span className="text-[9px] uppercase tracking-wider font-bold text-zinc-500 block">Active Vehicles</span>
                  <p className="text-white text-xl font-black">{vehicles.length}</p>
                </div>
                <div className="bg-zinc-900 border border-zinc-850 p-4 rounded-xl space-y-1.5">
                  <span className="text-[9px] uppercase tracking-wider font-bold text-zinc-500 block">Registered Capacity</span>
                  <p className="text-amber-400 text-xl font-black">{totalTonsPosted} Tons</p>
                </div>
                <div className="bg-zinc-900 border border-zinc-850 p-4 rounded-xl space-y-1.5">
                  <span className="text-[9px] uppercase tracking-wider font-bold text-zinc-500 block">Pending Approvals</span>
                  <p className="text-emerald-400 text-xl font-black">{vehicles.filter(v => v.rcUrl && !v.isApproved).length}</p>
                </div>
                <div className="bg-zinc-900 border border-zinc-850 p-4 rounded-xl space-y-1.5">
                  <span className="text-[9px] uppercase tracking-wider font-bold text-zinc-500 block">Operational Revenue</span>
                  <p className="text-white text-xl font-black">₹{(totalTonsPosted * avgExpectedRate).toLocaleString()}</p>
                </div>
              </div>

              <div className="border border-zinc-850 rounded-xl p-4 bg-zinc-900/30 space-y-3">
                <h4 className="text-white text-xs font-bold font-mono uppercase text-amber-500">Listed Voyages Status</h4>
                <div className="overflow-x-auto text-[11px]">
                  <table className="w-full text-left">
                    <thead>
                      <tr className="text-zinc-500 border-b border-zinc-900 pb-2">
                        <th className="pb-2 font-bold">Vehicle</th>
                        <th className="pb-2 font-bold">Current Corridor</th>
                        <th className="pb-2 font-bold">Bound For</th>
                        <th className="pb-2 font-bold">Price / Ton</th>
                      </tr>
                    </thead>
                    <tbody>
                      {trips.length === 0 ? (
                        <tr>
                          <td colSpan={4} className="py-4 text-zinc-500 text-center font-mono">
                            No open voyages posted. Visit the "Post Truck" section to capture empty miles.
                          </td>
                        </tr>
                      ) : (
                        trips.slice(0, 5).map((t, idx) => (
                          <tr key={idx} className="border-b border-zinc-900 last:border-0 hover:bg-zinc-900/50">
                            <td className="py-2.5 font-bold text-zinc-300 font-mono">{t.vehicleNumber}</td>
                            <td className="py-2.5 text-zinc-350">{t.currentLocation}</td>
                            <td className="py-2.5 text-zinc-400">{t.destination}</td>
                            <td className="py-2.5 font-bold text-amber-500">₹{t.pricePerTon}</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* New Bookings view */}
          {location.pathname.includes('/truck-owner/bookings') && (
            <div className="bg-zinc-950 border border-zinc-850 rounded-2xl p-6 text-left space-y-6 animate-fadeIn duration-500">
              <div>
                <h3 className="text-white text-base font-bold flex items-center gap-2">
                  <FileText className="text-amber-500 w-5 h-5 animate-pulse" /> Active Voyage Bookings
                </h3>
                <p className="text-zinc-450 text-xs mt-1">SaaS clearing board tracing assignments and live escort agreements.</p>
              </div>

              <div className="space-y-4">
                {trips.length === 0 ? (
                  <p className="text-zinc-500 text-center font-mono py-12">
                    No active bookings. Post dynamic truck availability to list under our national shipper directory.
                  </p>
                ) : (
                  trips.map((t, index) => (
                    <div key={index} className="p-4 bg-zinc-900/60 border border-zinc-850 rounded-xl flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-[8px] bg-amber-500/10 text-amber-400 px-2.5 py-0.5 rounded-full font-extrabold uppercase font-mono">SaaS Booked</span>
                          <span className="text-white font-bold text-xs select-none">ID: #{t.driverId}</span>
                        </div>
                        <p className="text-zinc-350 font-black text-sm mt-1.5 font-mono">{t.vehicleNumber} ({t.vehicleType})</p>
                        <p className="text-zinc-400 text-xs">Route: {t.currentLocation} ➔ {t.destination}</p>
                        <p className="text-zinc-500 text-[10px] mt-1">Driver: {t.driverName} ({t.driverPhone})</p>
                      </div>
                      <div className="text-left md:text-right">
                        <span className="text-[10px] text-zinc-500 block">Locked Rate</span>
                        <p className="text-amber-500 font-bold font-mono">₹{t.pricePerTon} / Ton</p>
                        <span className="text-[9px] text-emerald-400 font-mono mt-1 block">Full Escrow Secured</span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* New Truck Owner Profile View */}
          {location.pathname.includes('/truck-owner/profile') && (
            <div className="bg-zinc-950 border border-zinc-850 rounded-2xl p-6 text-left max-w-2xl space-y-6 animate-fadeIn duration-500">
              <div className="flex items-start gap-4">
                <div className="w-14 h-14 bg-amber-500 text-black flex items-center justify-center font-black text-2xl rounded-2xl shadow-xl uppercase">
                  TF
                </div>
                <div>
                  <span className="inline-flex items-center gap-1 bg-green-500/10 border border-green-500/20 text-green-400 text-[9px] font-black px-2.5 py-0.5 rounded-full uppercase tracking-wider">
                    APPROVED TRANSPORTER
                  </span>
                  <h3 className="text-white text-lg font-black mt-1">India Golden corridor Fleet Owner</h3>
                  <p className="text-zinc-450 text-xs mt-0.5">National Backhaul Clearance License</p>
                </div>
              </div>
              <div className="border-t border-zinc-900 pt-5 grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-sans">
                <div className="bg-zinc-900 p-3 rounded-xl border border-zinc-850 space-y-1">
                  <span className="text-[9px] text-zinc-500 uppercase tracking-widest font-mono">Carrier Account Email</span>
                  <p className="text-white font-bold select-all">fleetowner@truxo.net</p>
                </div>
                <div className="bg-zinc-900 p-3 rounded-xl border border-zinc-850 space-y-1">
                  <span className="text-[9px] text-zinc-500 uppercase tracking-widest font-mono">Support Helpline</span>
                  <p className="text-white font-bold">+91 1800 247 9999</p>
                </div>
                <div className="bg-zinc-900 p-3 rounded-xl border border-zinc-850 space-y-1">
                  <span className="text-[9px] text-zinc-500 uppercase tracking-widest font-mono">Permit Status</span>
                  <p className="font-bold text-green-400">RC & Insurance Validated</p>
                </div>
                <div className="bg-zinc-900 p-3 rounded-xl border border-zinc-850 space-y-1">
                  <span className="text-[9px] text-zinc-500 uppercase tracking-widest font-mono">SaaS Membership</span>
                  <p className="text-amber-500 font-bold">Premium Transporter Core</p>
                </div>
              </div>
            </div>
          )}

          {/* New Truck Owner Tracking View */}
          {location.pathname.includes('/truck-owner/tracking') && (
            <div className="bg-zinc-950 border border-zinc-850 rounded-2xl p-6 text-left space-y-6 animate-fadeIn duration-500">
              <div>
                <h3 className="text-white text-base font-bold flex items-center gap-2">
                  <Navigation className="text-amber-500 w-5 h-5 animate-pulse" /> Active GPS Transponders
                </h3>
                <p className="text-zinc-450 text-xs mt-1">Satellite tracking coordinates syncing directly from NH State Fastags.</p>
              </div>
              <div className="p-12 text-center bg-zinc-900/40 border border-zinc-850 rounded-xl space-y-3 font-sans">
                <Navigation className="w-10 h-10 text-amber-500 mx-auto animate-pulse" />
                <p className="text-white text-xs font-bold font-mono">FASTAG TELEMETRY CONNECTED</p>
                <p className="text-zinc-440 text-[11px] max-w-md mx-auto">FASTag geofencing is synchronized. Real-time corridor coordinates are mapped to active trips database safely.</p>
              </div>
            </div>
          )}

      {activeSubTab === 'fleet' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-zinc-950 border border-zinc-850 rounded-2xl p-6">
              <h3 className="text-white text-lg font-bold flex items-center gap-2">
                <Truck className="text-amber-500 w-5 h-5 animate-pulse" /> Active Vehicle Registry
              </h3>
              <p className="text-zinc-400 text-xs mt-1">
                Approved trucks can list open return voyages immediately. Status syncs in real-time.
              </p>

              {actionDone === 'vehicle' && (
                <div className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs p-3 rounded-lg mt-3 flex items-center gap-2">
                  <CheckCircle className="w-4 h-4" /> Vehicle registered! Pending Admin RC validation.
                </div>
              )}

              {/* Vehicle registration card listing */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-5">
                {vehicles.map((v, index) => (
                  <div key={v.id || `v-${index}`} className="bg-zinc-900 border border-zinc-800 rounded-xl p-4 flex flex-col justify-between">
                    <div>
                      <div className="flex justify-between items-start">
                        <span className="font-mono text-xs text-amber-500 bg-zinc-800 px-2 py-0.5 rounded font-bold">
                          {v.vehicleNumber}
                        </span>
                        <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full ${
                          v.isApproved ? 'bg-green-500/10 text-green-400 border border-green-500/20' : 'bg-yellow-500/10 text-yellow-500 border border-yellow-500/20'
                        }`}>
                          {v.isApproved ? '● Verified Approved' : '● Verification Pending'}
                        </span>
                      </div>
                      <h4 className="text-white font-semibold text-sm mt-3">{v.vehicleType}</h4>
                      <p className="text-zinc-400 text-xs mt-0.5">Capacity payload: <strong className="text-zinc-200">{v.capacity} Tons</strong></p>
                    </div>

                    <div className="border-t border-zinc-800/80 pt-3 mt-4 flex justify-between items-center text-[10px]">
                      <div className="flex gap-2">
                        {v.rcUrl && <span className="text-zinc-500">📄 RC.pdf</span>}
                        {v.insuranceUrl && <span className="text-zinc-500">📄 INS.pdf</span>}
                      </div>
                      <span className={`font-semibold ${
                        v.status === 'Available' ? 'text-green-400' : 'text-amber-400'
                      }`}>
                        {v.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-6">
            {/* Quick Registration Form Drawer (Visual Shortcut) */}
            <div className="bg-zinc-950 border border-zinc-850 rounded-2xl p-5">
              <h4 className="text-white text-xs font-bold uppercase tracking-wider mb-2">Configure Fleet Upload</h4>
              <p className="text-zinc-500 text-[10px]">Add immediate trailer vehicle assets securely on the go.</p>

              <form onSubmit={handleRegisterVehicle} className="space-y-3 mt-4">
                <div>
                  <label className="block text-zinc-400 text-[10px] font-semibold mb-1 uppercase tracking-wide">Vehicle Registration #</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. MH-12-QW-8845"
                    value={vehicleNumber}
                    onChange={(e) => setVehicleNumber(e.target.value)}
                    className="w-full bg-zinc-900 border border-zinc-800 text-white px-3 py-1.5 text-xs rounded-lg focus:outline-none focus:border-amber-500 uppercase"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-zinc-400 text-[10px] font-semibold mb-1 uppercase tracking-wide">Category</label>
                    <select
                      value={vehicleType}
                      onChange={(e) => setVehicleType(e.target.value as VehicleType)}
                      className="w-full bg-zinc-900 border border-zinc-800 text-white px-2 py-1.5 text-[11px] rounded-lg focus:outline-none font-sans"
                    >
                      <option value="Mini Truck">Mini Truck</option>
                      <option value="Tata Ace">Tata Ace</option>
                      <option value="Container">Container</option>
                      <option value="Open Body">Open Body</option>
                      <option value="Closed Body">Closed Body</option>
                      <option value="Trailer">Trailer</option>
                      <option value="Tanker">Tanker</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-zinc-400 text-[10px] font-semibold mb-1 uppercase tracking-wide">Tonnage</label>
                    <input
                      type="number"
                      min={1}
                      value={capacity}
                      onChange={(e) => setCapacity(Number(e.target.value))}
                      className="w-full bg-zinc-900 border border-zinc-800 text-white px-3 py-1.5 text-xs rounded-lg focus:outline-none text-center"
                    />
                  </div>
                </div>

                {/* Upload checklist triggers */}
                <div className="bg-zinc-900 border border-zinc-850 rounded-lg p-2.5 space-y-2 mt-2">
                  <label className="text-zinc-400 text-[9px] block uppercase font-bold tracking-wider">Required Digital Documents</label>
                  
                  <label className="flex items-center gap-2 text-xs text-zinc-300 font-medium cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={rcFile}
                      onChange={() => setRcFile(!rcFile)}
                      className="rounded text-amber-500 focus:ring-0 w-3.5 h-3.5 accent-amber-500"
                    />
                    <span>RC Registration Certificate</span>
                  </label>

                  <label className="flex items-center gap-2 text-xs text-zinc-300 font-medium cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={insFile}
                      onChange={() => setInsFile(!insFile)}
                      className="rounded text-amber-500 focus:ring-0  w-3.5 h-3.5 accent-amber-500"
                    />
                    <span>Insurance Policy Ledger</span>
                  </label>

                  <label className="flex items-center gap-2 text-xs text-zinc-350 font-medium cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={permFile}
                      onChange={() => setPermFile(!permFile)}
                      className="rounded text-amber-500 focus:ring-0  w-3.5 h-3.5 accent-amber-500"
                    />
                    <span>National Permits Form</span>
                  </label>
                </div>

                <button
                  type="submit"
                  className="w-full bg-amber-500 hover:bg-amber-600 text-black font-semibold text-xs py-2 rounded-lg transition-colors cursor-pointer"
                >
                  Upload & Request Verification
                </button>
              </form>
            </div>
          </div>
        </div>
      )}

      {activeSubTab === 'post-trip' && (
        <div className="bg-zinc-950 border border-zinc-850 rounded-2xl p-6">
          <h3 className="text-white text-lg font-bold flex items-center gap-2">
            <PlusCircle className="text-amber-500 w-5 h-5" /> Post Return Loop Route Details
          </h3>
          <p className="text-zinc-400 text-xs mt-1">
            Announce empty routes to nearby shippers at discounted tariffs. Fill empty miles.
          </p>

          {actionDone === 'trip' && (
            <div className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs p-3 rounded-lg mt-3 flex items-center gap-2">
              <CheckCircle className="w-4 h-4" /> Return trip published! Automatically visible on Shippers Marketplace.
            </div>
          )}

          <form onSubmit={handlePostTripSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-5">
            <div>
              <label className="block text-zinc-400 text-[10px] font-semibold mb-1 uppercase tracking-wide">Current Location (Loading Point / Origin)</label>
              <LocationAutocomplete
                value={curLoc}
                onChange={(val) => setCurLoc(val.name)}
                placeholder="Search Truck Origin..."
              />
            </div>
            <div>
              <label className="block text-zinc-400 text-[10px] font-semibold mb-1 uppercase tracking-wide">Destination (Unloading Point / Destination)</label>
              <LocationAutocomplete
                value={dest}
                onChange={(val) => setDest(val.name)}
                placeholder="Search Truck Destination..."
              />
            </div>
            <div>
              <label className="block text-zinc-400 text-[10px] font-semibold mb-1 uppercase tracking-wide">Loading Point Details</label>
              <input
                type="text"
                required
                value={loadPt}
                onChange={(e) => setLoadPt(e.target.value)}
                placeholder="e.g. Outer Gati Yard"
                className="w-full bg-zinc-900 border border-zinc-800 text-white px-3 py-2 text-sm rounded-lg focus:outline-none focus:border-amber-500 font-sans"
              />
            </div>
            <div>
              <label className="block text-zinc-400 text-[10px] font-semibold mb-1 uppercase tracking-wide">Expected Loading Date</label>
              <input
                type="date"
                required
                value={availDate}
                onChange={(e) => setAvailDate(e.target.value)}
                className="w-full bg-zinc-900 border border-zinc-800 text-white px-3 py-2 text-sm rounded-lg focus:outline-none focus:border-amber-500 font-sans"
              />
            </div>
            <div>
              <label className="block text-zinc-400 text-[10px] font-semibold mb-1 uppercase tracking-wide">Capacity Available (Tons)</label>
              <input
                type="number"
                required
                min={1}
                value={availCap}
                onChange={(e) => setAvailCap(Number(e.target.value))}
                className="w-full bg-zinc-900 border border-zinc-800 text-white px-3 py-2 text-sm rounded-lg focus:outline-none focus:border-amber-500 fold-sans"
              />
            </div>
            <div>
              <label className="block text-zinc-400 text-[10px] font-semibold mb-1 uppercase tracking-wide">Tariff Price Per Ton (INR)</label>
              <input
                type="number"
                required
                min={1}
                value={priceTon}
                onChange={(e) => setPriceTon(Number(e.target.value))}
                className="w-full bg-zinc-900 border border-zinc-800 text-white px-3 py-2 text-sm rounded-lg focus:outline-none focus:border-amber-500 font-sans"
              />
            </div>
            <div>
              <label className="block text-zinc-400 text-[10px] font-semibold mb-1 uppercase tracking-wide">Driver Full Name</label>
              <input
                type="text"
                required
                placeholder="e.g. Sukhwinder Singh"
                value={drvName}
                onChange={(e) => setDrvName(e.target.value)}
                className="w-full bg-zinc-900 border border-zinc-800 text-white px-3 py-2 text-sm rounded-lg focus:outline-none focus:border-amber-500 font-sans"
              />
            </div>
            <div>
              <label className="block text-zinc-400 text-[10px] font-semibold mb-1 uppercase tracking-wide">Driver Mobile Number</label>
              <input
                type="tel"
                required
                placeholder="e.g. +91 99887 76655"
                value={drvPhone}
                onChange={(e) => setDrvPhone(e.target.value)}
                className="w-full bg-zinc-900 border border-zinc-800 text-white px-3 py-2 text-sm rounded-lg focus:outline-none focus:border-amber-500 font-sans"
              />
            </div>
            <div className="md:col-span-2 text-right mt-2">
              <button
                type="submit"
                className="bg-amber-500 hover:bg-amber-600 text-black font-semibold py-2.5 px-6 rounded-lg transition-colors cursor-pointer"
              >
                Publish Route
              </button>
            </div>
          </form>
        </div>
      )}

      {activeSubTab === 'analytics' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-zinc-950 border border-zinc-850 rounded-2xl p-6">
            <h3 className="text-white text-lg font-bold flex items-center gap-2">
              <LineChart className="text-amber-500 w-5 h-5" /> Dynamic Operations & Revenue Ledger
            </h3>
            <p className="text-zinc-400 text-xs mt-1">Monthly metrics of return trip bookings, load matches, and empty miles saved.</p>

            {/* Custom SVG graph */}
            <div className="mt-6">
              <p className="text-zinc-300 text-xs font-semibold mb-3">Revenue Generation Trend (FY 2026)</p>
              <div className="bg-zinc-900/60 p-4 rounded-xl border border-zinc-800 h-[180px] flex items-end justify-between relative">
                {/* Grid Lines */}
                <div className="absolute inset-0 flex flex-col justify-between py-4 px-2 pointer-events-none opacity-20">
                  <div className="border-b border-white" />
                  <div className="border-b border-white" />
                  <div className="border-b border-white" />
                </div>

                {/* SVG Line representation */}
                <svg className="absolute inset-0 w-full h-full p-4" viewBox="0 0 100 100" preserveAspectRatio="none">
                  <path
                    d="M 5 80 Q 25 65 45 40 T 85 20"
                    fill="none"
                    stroke="#FFC107"
                    strokeWidth="2.5"
                  />
                  <circle cx="5" cy="80" r="2.5" fill="#FFFFFF" />
                  <circle cx="25" cy="65" r="2.5" fill="#FFFFFF" />
                  <circle cx="45" cy="40" r="2.5" fill="#FFFFFF" />
                  <circle cx="85" cy="20" r="2.5" fill="#FFFFFF" />
                </svg>

                {/* Vertical bars represent month */}
                <div className="text-center z-10 w-12">
                  <p className="text-[10px] font-mono text-zinc-300">₹85K</p>
                  <p className="text-[10px] text-zinc-500 uppercase mt-0.5 font-bold">Mar</p>
                </div>
                <div className="text-center z-10 w-12">
                  <p className="text-[10px] font-mono text-zinc-300">₹142K</p>
                  <p className="text-[10px] text-zinc-500 uppercase mt-0.5 font-bold">Apr</p>
                </div>
                <div className="text-center z-10 w-12">
                  <p className="text-[10px] font-mono text-zinc-300">₹235K</p>
                  <p className="text-[10px] text-zinc-500 uppercase mt-0.5 font-bold">May</p>
                </div>
                <div className="text-center z-10 w-12">
                  <p className="text-[10px] font-mono text-amber-400 font-bold">₹360K</p>
                  <p className="text-[10px] text-amber-500 uppercase mt-0.5 font-extrabold font-sans">Jun</p>
                </div>
              </div>
            </div>
          </div>

          <div>
            {/* Quick Stats list */}
            <div className="bg-zinc-950 border border-zinc-850 rounded-2xl p-5">
              <h4 className="text-white text-xs font-bold uppercase tracking-wider mb-3">Enterprise Transporter Score</h4>
              <div className="space-y-3 font-sans">
                <div className="bg-zinc-900 border border-zinc-805 rounded-xl p-3">
                  <p className="text-[10px] text-zinc-400">Total Registered Capacity</p>
                  <div className="flex justify-between items-baseline mt-1">
                    <p className="text-lg font-mono font-bold text-white">{totalTonsPosted} Tons</p>
                    <span className="text-[10px] text-green-400">4 active trucks</span>
                  </div>
                </div>

                <div className="bg-zinc-900 border border-zinc-805 rounded-xl p-3">
                  <p className="text-[10px] text-zinc-400">Mean Operational Rate</p>
                  <div className="flex justify-between items-baseline mt-1">
                    <p className="text-lg font-mono font-bold text-white">₹{avgExpectedRate}/Ton</p>
                    <span className="text-[10px] text-zinc-400">-30% vs Porter standard</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
        </div>
      </div>
    </div>
  );
}
