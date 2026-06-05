/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Vehicle, Dispute, InsuranceClaim, Shipment } from '../types';
import { ShieldCheck, Scale, CheckCircle2, AlertTriangle, Coins, FileCheck, Layers, Users, UserPlus, Trash2, LayoutDashboard, Settings, Activity } from 'lucide-react';
import { createAuthAccountByAdmin } from '../firebase';

interface AdminViewProps {
  vehicles: Vehicle[];
  disputes: Dispute[];
  claims: InsuranceClaim[];
  shipments: Shipment[];
  onApproveVehicle: (vehicleId: string) => void;
  onResolveDispute: (disputeId: string) => void;
  onApproveClaim: (claimId: string) => void;
  allUsers?: any[];
  onUpdateUserRole?: (userId: string, newRole: string) => void;
  onDeleteUserProfile?: (userId: string) => void;
}

export default function AdminView({
  vehicles,
  disputes,
  claims,
  shipments,
  onApproveVehicle,
  onResolveDispute,
  onApproveClaim,
  allUsers = [],
  onUpdateUserRole,
  onDeleteUserProfile
}: AdminViewProps) {
  const location = useLocation();
  const navigate = useNavigate();

  // Mapping React Router parameters to corresponding subtabs (Phase 2 Upgrade)
  const activeTab = useMemo(() => {
    const path = location.pathname;
    if (path.includes('/admin/users')) return 'user-management';
    if (path.includes('/admin/trucks')) return 'approvals';
    if (path.includes('/admin/loads')) return 'disputes'; // Displays disputes & claims
    return ''; // Other administrative panels handled individually
  }, [location.pathname]) as 'approvals' | 'disputes' | 'insurance-claims' | 'user-management' | '';

  const [actDone, setActDone] = useState('');

  // Privileged enrollment form state
  const [newUserName, setNewUserName] = useState('');
  const [newUserEmail, setNewUserEmail] = useState('');
  const [newUserPassword, setNewUserPassword] = useState('');
  const [newUserRole, setNewUserRole] = useState<'admin' | 'investor'>('admin');
  const [createUserLoading, setCreateUserLoading] = useState(false);
  const [createUserSuccessMsg, setCreateUserSuccessMsg] = useState('');
  const [createUserErrorMsg, setCreateUserErrorMsg] = useState('');

  const handleCreatePrivilegedUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateUserErrorMsg('');
    setCreateUserSuccessMsg('');
    setCreateUserLoading(true);

    try {
      if (!newUserName.trim() || !newUserEmail.trim() || !newUserPassword.trim()) {
        throw new Error('Please fill in all details.');
      }
      if (newUserPassword.length < 6) {
        throw new Error('Password must be at least 6 characters.');
      }

      await createAuthAccountByAdmin(
        newUserName.trim(),
        newUserEmail.trim(),
        newUserPassword,
        newUserRole
      );

      setCreateUserSuccessMsg(
        `SUCCESS! Privileged user profile enrolled: "${newUserName}" can now securely session login under the "${newUserRole === 'admin' ? 'Admin' : 'Investor'}" template using Email: "${newUserEmail}" with Password: "${newUserPassword}".`
      );

      // Clean out inputs
      setNewUserName('');
      setNewUserEmail('');
      setNewUserPassword('');
    } catch (err: any) {
      console.error(err);
      setCreateUserErrorMsg(err.message || 'Failed to create privileged user account.');
    } finally {
      setCreateUserLoading(false);
    }
  };

  // Calculations
  const pendingVehiclesGroup = vehicles.filter((v) => !v.isApproved);
  const openDisputesGroup = disputes.filter((d) => d.status === 'Open');
  const activeClaimsGroup = claims.filter((c) => c.status === 'Submitted');

  // Total gross transaction value commission simulation (e.g. 5% fee on all load bookings)
  const totalGMV = shipments.reduce((acc, s) => acc + s.pricePaid, 0);
  const adminCommissionsEarned = Math.round(totalGMV * 0.05);

  return (
    <div className="space-y-6">
      
      {/* HUD metrics dashboard row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        
        <div className="bg-zinc-950 border border-zinc-850 p-4 rounded-xl flex items-center justify-between">
          <div>
            <span className="text-[10px] text-zinc-500 font-mono uppercase">Earned Commissions (5% Platform Fee)</span>
            <p className="text-xl font-bold font-mono text-amber-500 mt-1">₹{adminCommissionsEarned.toLocaleString()}</p>
          </div>
          <Coins className="w-8 h-8 text-amber-500 opacity-25" />
        </div>

        <div className="bg-zinc-950 border border-zinc-850 p-4 rounded-xl flex items-center justify-between">
          <div>
            <span className="text-[10px] text-zinc-500 font-mono uppercase">RC Verifications Pending</span>
            <p className="text-xl font-bold font-mono text-white mt-1">{pendingVehiclesGroup.length} Trucks</p>
          </div>
          <FileCheck className="w-8 h-8 text-zinc-500 opacity-25" />
        </div>

        <div className="bg-zinc-950 border border-zinc-850 p-4 rounded-xl flex items-center justify-between">
          <div>
            <span className="text-[10px] text-zinc-500 font-mono uppercase">Active Dispute Audits</span>
            <p className="text-xl font-bold font-mono text-rose-400 mt-1">{openDisputesGroup.length} Tickets</p>
          </div>
          <Scale className="w-8 h-8 text-rose-500 opacity-25" />
        </div>

      </div>

      {/* Two-column Layout: Sidebar and Content */}
      <div className="flex flex-col lg:flex-row gap-6 items-start w-full font-sans">
        {/* Sticky Admin Navigation Sidebar */}
        <div className="w-full lg:w-64 shrink-0 flex flex-nowrap lg:flex-col overflow-x-auto lg:overflow-x-visible bg-zinc-950 p-2 lg:p-4 rounded-2xl border border-zinc-850 gap-1 lg:gap-2 scrollbar-none select-none">
          <button
            onClick={() => navigate('/admin/dashboard')}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-xl transition-all cursor-pointer whitespace-nowrap ${
              location.pathname.includes('/admin/dashboard') ? 'bg-amber-500 text-black shadow-md font-bold' : 'text-zinc-400 hover:text-white hover:bg-zinc-900/50'
            }`}
          >
            <LayoutDashboard className="w-3.5 h-3.5" /> Dashboard
          </button>
          <button
            onClick={() => navigate('/admin/users')}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-xl transition-all cursor-pointer whitespace-nowrap ${
              location.pathname.includes('/admin/users') ? 'bg-amber-500 text-black shadow-md font-bold' : 'text-zinc-400 hover:text-white hover:bg-zinc-900/50'
            }`}
          >
            <Users className="w-3.5 h-3.5" /> Users
          </button>
          <button
            onClick={() => navigate('/admin/trucks')}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-xl transition-all cursor-pointer whitespace-nowrap ${
              location.pathname.includes('/admin/trucks') ? 'bg-amber-500 text-black shadow-md font-bold' : 'text-zinc-400 hover:text-white hover:bg-zinc-900/50'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" /> Trucks
          </button>
          <button
            onClick={() => navigate('/admin/loads')}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-xl transition-all cursor-pointer whitespace-nowrap ${
              location.pathname.includes('/admin/loads') ? 'bg-amber-500 text-black shadow-md font-bold' : 'text-zinc-400 hover:text-white hover:bg-zinc-900/50'
            }`}
          >
            <Scale className="w-3.5 h-3.5" /> Loads & Claims
          </button>
          <button
            onClick={() => navigate('/admin/analytics')}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-xl transition-all cursor-pointer whitespace-nowrap ${
              location.pathname.includes('/admin/analytics') ? 'bg-amber-500 text-black shadow-md font-bold' : 'text-zinc-400 hover:text-white hover:bg-zinc-900/50'
            }`}
          >
            <Activity className="w-3.5 h-3.5" /> Analytics
          </button>
          <button
            onClick={() => navigate('/admin/settings')}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-xl transition-all cursor-pointer whitespace-nowrap ${
              location.pathname.includes('/admin/settings') ? 'bg-amber-500 text-black shadow-md font-bold' : 'text-zinc-400 hover:text-white hover:bg-zinc-900/50'
            }`}
          >
            <Settings className="w-3.5 h-3.5" /> Settings
          </button>
        </div>

        {/* Content Area */}
        <div className="flex-1 w-full min-w-0 space-y-6">

          {/* New Admin Dashboard View */}
          {location.pathname.includes('/admin/dashboard') && (
            <div className="bg-zinc-950 border border-zinc-850 rounded-2xl p-6 text-left space-y-6 animate-fadeIn duration-500">
              <div>
                <h3 className="text-white text-base font-bold flex items-center gap-2">
                  <LayoutDashboard className="text-amber-500 w-5 h-5 animate-pulse" /> Platform Operations Control
                </h3>
                <p className="text-zinc-450 text-xs mt-1">SaaS telemetry console tracking all cargo, active carriers, and secure escrow accounts.</p>
              </div>

              {/* Operations KPI Metrics */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 flex-wrap">
                <div className="bg-zinc-900 border border-zinc-850 p-4 rounded-xl space-y-1">
                  <span className="text-[9px] uppercase tracking-wider font-bold text-zinc-500 block">Total Registered Shipments</span>
                  <p className="text-white text-xl font-black">{shipments.length}</p>
                </div>
                <div className="bg-zinc-900 border border-zinc-850 p-4 rounded-xl space-y-1">
                  <span className="text-[9px] uppercase tracking-wider font-bold text-zinc-500 block">Open Disputes</span>
                  <p className="text-red-400 text-xl font-black">{openDisputesGroup.length}</p>
                </div>
                <div className="bg-zinc-900 border border-zinc-850 p-4 rounded-xl space-y-1">
                  <span className="text-[9px] uppercase tracking-wider font-bold text-zinc-500 block">Total Escrow Vault</span>
                  <p className="text-amber-400 text-xl font-black">₹{(adminCommissionsEarned * 20).toLocaleString()}</p>
                </div>
                <div className="bg-zinc-900 border border-zinc-850 p-4 rounded-xl space-y-1">
                  <span className="text-[9px] uppercase tracking-wider font-bold text-zinc-500 block">Fee Earnings</span>
                  <p className="text-white text-xl font-black">₹{adminCommissionsEarned.toLocaleString()}</p>
                </div>
              </div>

              <div className="p-4 bg-zinc-900/40 border border-zinc-850 rounded-xl space-y-2">
                <h4 className="text-white text-xs font-bold font-mono text-amber-500 uppercase">Recent System Alerts</h4>
                <div className="space-y-2 text-[11px] font-mono">
                  <div className="flex justify-between text-zinc-400">
                    <span>• New Carrier Signed Up: fleetowner@truxo.net</span>
                    <span className="text-zinc-650">Just Now</span>
                  </div>
                  <div className="flex justify-between text-zinc-400">
                    <span>• FASTag Geofencing Hub Connected successfully</span>
                    <span className="text-zinc-650">10m ago</span>
                  </div>
                  <div className="flex justify-between text-zinc-400">
                    <span>• ESCROW payout of ₹1,20,000 released successfully</span>
                    <span className="text-zinc-650">1h ago</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* New Admin Analytics View */}
          {location.pathname.includes('/admin/analytics') && (
            <div className="bg-zinc-950 border border-zinc-850 rounded-2xl p-6 text-left space-y-6 animate-fadeIn duration-500">
              <div>
                <h3 className="text-white text-base font-bold flex items-center gap-2">
                  <Activity className="text-amber-500 w-5 h-5 animate-pulse" /> Comprehensive Platform Telemetry
                </h3>
                <p className="text-zinc-450 text-xs mt-1">Real-time throughput analysis and logistical efficiency parameters.</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="p-4 bg-zinc-900 border border-zinc-850 rounded-xl space-y-3">
                  <h4 className="text-white text-xs font-bold">Logistics Corridors Volumes</h4>
                  <div className="space-y-2 text-[11px]">
                    <div className="flex justify-between text-zinc-400">
                      <span>Mumbai ➔ Delhi Corridor</span>
                      <span className="font-bold text-amber-500">42% weight</span>
                    </div>
                    <div className="flex justify-between text-zinc-400">
                      <span>Chennai ➔ Bangalore Corridor</span>
                      <span className="font-bold text-zinc-300">28% weight</span>
                    </div>
                    <div className="flex justify-between text-zinc-400">
                      <span>Kolkata ➔ Patna Corridor</span>
                      <span className="font-bold text-zinc-300">18% weight</span>
                    </div>
                  </div>
                </div>
                <div className="p-4 bg-zinc-900 border border-zinc-850 rounded-xl space-y-3">
                  <h4 className="text-white text-xs font-bold font-mono">Operations SLA Score</h4>
                  <div className="flex justify-between items-baseline">
                    <p className="text-2xl font-black text-white font-mono">99.4%</p>
                    <span className="text-[10px] text-green-400 font-bold">&#9650; 0.2% vs target</span>
                  </div>
                  <p className="text-zinc-500 text-[10px]">Turnaround and POD collection speeds exceed pre-agreed service targets.</p>
                </div>
              </div>
            </div>
          )}

          {/* New Admin Settings View */}
          {location.pathname.includes('/admin/settings') && (
            <div className="bg-zinc-950 border border-zinc-850 rounded-2xl p-6 text-left max-w-xl space-y-6 animate-fadeIn duration-500">
              <div>
                <h3 className="text-white text-base font-bold flex items-center gap-2">
                  <Settings className="text-amber-500 w-5 h-5" /> Commission and Escrow Gateways Settings
                </h3>
                <p className="text-zinc-450 text-xs mt-1">Configure systemic multipliers and gateway escrow clearance windows.</p>
              </div>
              <div className="space-y-4 text-xs font-sans">
                <div className="p-3.5 bg-zinc-900 border border-zinc-850 rounded-xl flex justify-between items-center">
                  <div>
                    <p className="text-white font-bold">Standard Service Commission fee</p>
                    <p className="text-[10px] text-zinc-500">Currently set value across regional transporters.</p>
                  </div>
                  <span className="bg-amber-500/10 text-amber-500 px-3 py-1 rounded-lg font-bold font-mono">5.0%</span>
                </div>
                <div className="p-3.5 bg-zinc-900 border border-zinc-850 rounded-xl flex justify-between items-center">
                  <div>
                    <p className="text-white font-bold">Escrow Clearance hold time</p>
                    <p className="text-[10px] text-zinc-500">Grace period after proof-of-delivery upload.</p>
                  </div>
                  <span className="bg-zinc-800 text-zinc-300 px-3 py-1 rounded-lg font-bold font-mono">24 Hours</span>
                </div>
              </div>
            </div>
          )}

      <div className="bg-zinc-950 border border-zinc-850 rounded-2xl p-6">
        
        {activeTab === 'approvals' && (
          <div>
            <h3 className="text-white text-base font-bold flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-amber-500" /> Carrier RC Documentation Verification
            </h3>
            <p className="text-zinc-400 text-xs mt-1">Review legal Registrations, Permits, and Fitness Certificates uploaded by Cargo Owners.</p>

            {pendingVehiclesGroup.length === 0 ? (
              <div className="border border-dashed border-zinc-800 rounded-xl p-8 mt-5 text-center">
                <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto opacity-55 mb-2" />
                <p className="text-white text-sm font-bold">All Fleets Fully Verified</p>
                <p className="text-zinc-500 text-xs mt-1">New registration applications will appear here as soon as they are uploaded.</p>
              </div>
            ) : (
              <div className="space-y-4 mt-5">
                {pendingVehiclesGroup.map((v) => (
                  <div key={v.id} className="bg-zinc-900 border border-zinc-805 rounded-xl p-4 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-zinc-300 font-bold bg-zinc-950 border border-zinc-800 px-2 py-0.5 rounded text-xs">
                          {v.vehicleNumber}
                        </span>
                        <span className="text-[10px] text-zinc-550">Requested by: owner_{v.ownerId.slice(-4)}</span>
                      </div>
                      <h4 className="text-white font-bold text-sm mt-3">{v.vehicleType}</h4>
                      <p className="text-zinc-400 text-xs mt-0.5">Capacity payload: {v.capacity} Tons</p>
                    </div>

                    <div className="flex items-center gap-2.5 max-md:w-full">
                      <button
                        onClick={() => alert(`Reviewing PDF files:\n- rc_certificate.pdf\n- insurance_cover.pdf`)}
                        className="bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs px-3.5 py-2 rounded-lg font-medium transition-colors cursor-pointer"
                      >
                        Inspect Files
                      </button>
                      <button
                        onClick={() => {
                          onApproveVehicle(v.id);
                          setActDone(`v-${v.id}`);
                          setTimeout(() => setActDone(''), 2500);
                        }}
                        className="bg-amber-500 hover:bg-amber-600 text-black text-xs font-bold px-4 py-2 rounded-lg transition-colors cursor-pointer"
                      >
                        Verify & Approve RC
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {(activeTab === 'disputes' || location.pathname.includes('/admin/loads')) && (
          <div>
            <h3 className="text-white text-base font-bold flex items-center gap-2">
              <Scale className="w-5 h-5 text-amber-500" /> Shippers & Transporters Dispute Resolution Center
            </h3>
            <p className="text-zinc-400 text-xs mt-1">Audit active logistic delays or transit damages. Intervene to resolve disputes.</p>

            {openDisputesGroup.length === 0 ? (
              <div className="border border-dashed border-zinc-800 rounded-xl p-8 mt-5 text-center">
                <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto opacity-55 mb-2" />
                <p className="text-white text-sm font-bold">Zero Open Dispute Cases</p>
                <p className="text-zinc-550 text-xs mt-1">Excellent fleet coordination services are currently maintained.</p>
              </div>
            ) : (
              <div className="space-y-4 mt-5">
                {openDisputesGroup.map((d) => (
                  <div key={d.id} className="bg-zinc-900 border border-zinc-805 rounded-xl p-4 flex flex-col justify-between">
                    <div>
                      <div className="flex justify-between items-start">
                        <span className="text-[10px] bg-rose-500/10 border border-rose-500/20 text-rose-400 px-2 py-0.5 rounded font-extrabold uppercase tracking-wide">
                          DI_STATE: OPEN DISPUTE
                        </span>
                        <span className="text-[10px] text-zinc-500 font-mono">Case ID: {d.id}</span>
                      </div>
                      <h4 className="text-white font-bold text-sm mt-3">{d.reason}</h4>
                      <p className="text-zinc-400 text-xs mt-1 leading-relaxed">{d.details}</p>

                      <div className="flex gap-2 text-[10px] text-zinc-500 mt-3 border-t border-zinc-850 pt-2.5">
                        {d.parties.map((p) => (
                          <span key={p} className="bg-zinc-950 px-2.5 py-0.5 rounded border border-zinc-850">{p}</span>
                        ))}
                      </div>
                    </div>

                    <div className="mt-4 flex gap-2 justify-end self-end max-md:w-full">
                      <button
                        onClick={() => alert('Sending notification to Both Parties to submit details.')}
                        className="bg-zinc-850 hover:bg-zinc-80 hover:text-white text-zinc-300 text-xs font-semibold px-3 py-1.5 rounded-lg transition-all"
                      >
                        Request Documents
                      </button>
                      <button
                        onClick={() => {
                          onResolveDispute(d.id);
                          alert('Dispute Case successfully marked resolved. Advise escrow payment settlement.');
                        }}
                        className="bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold px-3.5 py-1.5 rounded-lg transition-colors cursor-pointer"
                      >
                        Acknowledge & Resolve Case
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {(activeTab === 'insurance-claims' || location.pathname.includes('/admin/loads')) && (
          <div>
            <h3 className="text-white text-base font-bold flex items-center gap-2">
              <Layers className="w-5 h-5 text-amber-500 animate-pulse" /> Cargo Insurance Underwriter Claims Reviews
            </h3>
            <p className="text-zinc-400 text-xs mt-1">Approve or deny submitted claims according to HDFC Ergo and ICICI Lombard acts.</p>

            {activeClaimsGroup.length === 0 ? (
              <div className="border border-dashed border-zinc-800 rounded-xl p-8 mt-5 text-center">
                <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto opacity-55 mb-2" />
                <p className="text-white text-sm font-bold">Claims Ledger Clear</p>
                <p className="text-zinc-550 text-xs mt-1">No claims waiting for review from logistics underwriters.</p>
              </div>
            ) : (
              <div className="space-y-4 mt-5">
                {activeClaimsGroup.map((c) => (
                  <div key={c.id} className="bg-zinc-900 border border-zinc-805 rounded-xl p-4 flex flex-col justify-between">
                    <div>
                      <div className="flex justify-between items-start">
                        <span className="text-[10px] bg-amber-500/15 border border-amber-500/20 text-amber-400 px-2 py-0.5 rounded font-bold uppercase tracking-wide">
                          Under Claim Review
                        </span>
                        <span className="text-emerald-400 font-mono font-bold text-xs">{c.provider} Ledger</span>
                      </div>
                      <h4 className="text-white font-bold text-sm mt-3">{c.reason} Claim: ID #{c.id}</h4>
                      <p className="text-zinc-400 text-xs mt-1 leading-relaxed">{c.details}</p>
                      <p className="text-amber-500 font-bold font-mono text-xs mt-2">Loss valuation amount: ₹{c.lossValue.toLocaleString()}</p>
                    </div>

                    <div className="mt-4 flex gap-2 justify-end self-end">
                      <button
                        onClick={() => alert(`Denial dispatch sent to ${c.customerName}.`)}
                        className="bg-zinc-800 hover:bg-zinc-700 text-zinc-400 hover:text-zinc-200 text-xs font-semibold px-3 py-1.5 rounded-lg transition-all"
                      >
                        Reject Claim
                      </button>
                      <button
                        onClick={() => {
                          onApproveClaim(c.id);
                          alert('Cargo Damage claim approved! Wire settlement dispatched.');
                        }}
                        className="bg-amber-500 hover:bg-amber-600 text-black text-xs font-bold px-3.5 py-1.5 rounded-lg transition-all cursor-pointer"
                      >
                        Authorize & Disburse Settlement
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'user-management' && (
          <div className="space-y-6 animate-fade-in">
            <div>
              <h3 className="text-white text-base font-bold flex items-center gap-2">
                <Users className="w-5 h-5 text-amber-500 animate-pulse" /> Platform Access Directory & User Desk
              </h3>
              <p className="text-zinc-400 text-xs mt-1">
                Configure roles, provision privileged Admin/Investor credentials, and manage platform membership securely.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Form - Enroll New Privileged User */}
              <div className="lg:col-span-5 bg-zinc-900 border border-zinc-800 rounded-xl p-5 space-y-4">
                <div className="flex items-center gap-2">
                  <UserPlus className="w-4.5 h-4.5 text-amber-500" />
                  <h4 className="text-white font-bold text-sm">Enroll Privileged User Profile</h4>
                </div>
                <p className="text-zinc-500 text-[11px] leading-relaxed">
                  Admins and Investors cannot register publicly. Use this form to securely configure a new authorized profile. Provide them with their credentials directly.
                </p>

                {createUserSuccessMsg && (
                  <div className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs p-3 rounded-lg leading-relaxed select-text font-mono">
                    <strong>Success!</strong> {createUserSuccessMsg}
                  </div>
                )}

                {createUserErrorMsg && (
                  <div className="bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs p-3 rounded-lg leading-relaxed">
                    <strong>Error:</strong> {createUserErrorMsg}
                  </div>
                )}

                <form onSubmit={handleCreatePrivilegedUser} className="space-y-3">
                  <div>
                    <label className="block text-zinc-400 text-[10px] font-semibold mb-1 uppercase tracking-wide">Full Name</label>
                    <input
                      type="text"
                      required
                      placeholder="Rahul Pradhan"
                      value={newUserName}
                      onChange={(e) => setNewUserName(e.target.value)}
                      className="w-full bg-zinc-950 border border-zinc-800 text-white px-3 py-1.5 text-xs rounded-lg focus:outline-none focus:border-amber-500 placeholder-zinc-700"
                    />
                  </div>

                  <div>
                    <label className="block text-zinc-400 text-[10px] font-semibold mb-1 uppercase tracking-wide">Work Email</label>
                    <input
                      type="email"
                      required
                      placeholder="rahulpradhan@gmail.com"
                      value={newUserEmail}
                      onChange={(e) => setNewUserEmail(e.target.value)}
                      className="w-full bg-zinc-950 border border-zinc-800 text-white px-3 py-1.5 text-xs rounded-lg focus:outline-none focus:border-amber-500 placeholder-zinc-700"
                    />
                  </div>

                  <div>
                    <label className="block text-zinc-400 text-[10px] font-semibold mb-1 uppercase tracking-wide">Secure Password</label>
                    <input
                      type="text"
                      required
                      placeholder="113654rahul"
                      value={newUserPassword}
                      onChange={(e) => setNewUserPassword(e.target.value)}
                      className="w-full bg-zinc-950 border border-zinc-800 text-white px-3 py-1.5 text-xs rounded-lg focus:outline-none focus:border-amber-500 placeholder-zinc-700 font-mono"
                    />
                  </div>

                  <div>
                    <label className="block text-zinc-400 text-[10px] font-semibold mb-1.5 uppercase tracking-wide">Designated Role</label>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setNewUserRole('admin')}
                        className={`py-1.5 text-xs font-semibold rounded-lg border transition-all text-center ${
                          newUserRole === 'admin'
                            ? 'bg-amber-500 border-amber-500 text-black font-extrabold'
                            : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:border-zinc-700'
                        }`}
                      >
                        Admin
                      </button>
                      <button
                        type="button"
                        onClick={() => setNewUserRole('investor')}
                        className={`py-1.5 text-xs font-semibold rounded-lg border transition-all text-center ${
                          newUserRole === 'investor'
                            ? 'bg-amber-500 border-amber-500 text-black font-extrabold'
                            : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:border-zinc-700'
                        }`}
                      >
                        Investor
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={createUserLoading}
                    className="w-full bg-amber-500 hover:bg-amber-600 text-black font-bold py-2 px-3 rounded-lg text-xs mt-4 transition-colors flex items-center justify-center gap-1 cursor-pointer disabled:opacity-50"
                  >
                    {createUserLoading ? (
                      <div className="w-3.5 h-3.5 border-2 border-black border-t-transparent rounded-full animate-spin" />
                    ) : (
                      <UserPlus className="w-3.5 h-3.5" />
                    )}
                    <span>{createUserLoading ? 'Provisioning...' : 'Enroll Privileged User'}</span>
                  </button>
                </form>
              </div>

              {/* Roster List of registered users */}
              <div className="lg:col-span-7 space-y-3">
                <div className="flex justify-between items-center bg-zinc-900 border border-zinc-800 p-3 rounded-xl">
                  <span className="text-white text-xs font-bold font-mono">System Directory Roster ({allUsers.length})</span>
                  <span className="text-[9px] font-mono text-zinc-500 uppercase">Secure Database View</span>
                </div>

                {allUsers.length === 0 ? (
                  <div className="border border-dashed border-zinc-800 rounded-xl p-8 text-center bg-zinc-900/40">
                    <Users className="w-8 h-8 text-zinc-650 mx-auto opacity-55 mb-2 animate-pulse" />
                    <p className="text-zinc-400 text-xs font-bold">No Records Found</p>
                    <p className="text-zinc-500 text-[10px] mt-1">Connecting to system auth database...</p>
                  </div>
                ) : (
                  <div className="space-y-2 max-h-[420px] overflow-y-auto pr-1">
                    {allUsers.map((u) => {
                      const initial = (u.name || u.email || 'U').charAt(0).toUpperCase();
                      const roleColorCls = 
                        u.role === 'admin' ? 'bg-amber-500/10 text-amber-500 border-amber-500/20' :
                        u.role === 'investor' ? 'bg-blue-500/10 text-blue-400 border-blue-500/20' :
                        u.role === 'driver' ? 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20' :
                        u.role === 'truck_owner' ? 'bg-orange-500/10 text-orange-400 border-orange-500/20' :
                        'bg-zinc-500/15 text-zinc-400 border-zinc-800';

                      return (
                        <div key={u.id} className="bg-zinc-900/60 border border-zinc-850 p-3 rounded-xl flex items-center justify-between gap-3 text-xs">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className="w-8 h-8 shrink-0 rounded-full bg-zinc-805 border border-zinc-700 flex items-center justify-center font-mono font-bold text-white text-sm">
                              {initial}
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="text-white font-bold truncate max-w-[120px]">{u.name}</span>
                                <span className={`text-[9px] px-1.5 py-0.5 rounded border uppercase font-extrabold ${roleColorCls}`}>
                                  {u.role === 'truck_owner' ? 'Owner' : u.role}
                                </span>
                              </div>
                              <p className="text-zinc-500 text-[10px] truncate max-w-[170px] mt-0.5">{u.email}</p>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            {/* Role transition action */}
                            {onUpdateUserRole && (
                              <select
                                value={u.role || 'customer'}
                                onChange={(e) => onUpdateUserRole(u.id, e.target.value)}
                                className="bg-zinc-950 border border-zinc-800 text-zinc-300 text-[10px] px-2 py-1 rounded focus:outline-none focus:border-amber-500 font-semibold uppercase cursor-pointer"
                              >
                                <option value="customer">Customer</option>
                                <option value="truck_owner">Truck Owner</option>
                                <option value="driver">Driver</option>
                                <option value="admin">Admin</option>
                                <option value="investor">Investor</option>
                              </select>
                            )}

                            {/* Drop account action */}
                            {onDeleteUserProfile && (
                              <button
                                onClick={() => {
                                  if (confirm(`Are you sure you want to permanently delete user "${u.name}"'s system access?`)) {
                                    onDeleteUserProfile(u.id);
                                  }
                                }}
                                className="text-zinc-500 hover:text-rose-450 p-1 rounded hover:bg-zinc-850 transition-all cursor-pointer"
                                title="Delete user profile"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
        </div>
      </div>
    </div>
    </div>
  );
}
