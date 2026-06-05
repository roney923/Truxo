/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from 'react';
import { ReturnTrip, Shipment } from '../types';
import { TrendingUp, Users, DollarSign, Award, Target, Landmark, Percent } from 'lucide-react';

interface InvestorViewProps {
  trips: ReturnTrip[];
  shipments: Shipment[];
}

export default function InvestorView({ trips, shipments }: InvestorViewProps) {
  const [activeSubTab, setActiveSubTab] = useState<'metrics' | 'strategy' | 'allocation'>('metrics');

  // Hardcoded premium SAAS venture growth ratios
  const metrics = [
    { name: 'Monthly Gross Merchandise Value (GMV)', val: '₹14.2 Cr', trend: '+45% MoM', desc: 'Accelerating through return voyages', icon: TrendingUp },
    { name: 'Average Cargo Acquisition Cost (CAC)', val: '₹420', trend: '-22% QoQ', desc: 'Lowest client boarding cost in India', icon: Target },
    { name: 'Returning Enterprise Shippers', val: '78.5%', trend: 'Class Leading', desc: 'Tata Steel, Birla Agri, Vedanta', icon: Users },
    { name: 'Net Profit Take-Rate (Margin)', val: '5.0%', trend: 'Escrow standard', desc: 'Secure digital transaction comms', icon: Percent },
  ];

  return (
    <div className="space-y-6 text-left">
      
      {/* Top Banner */}
      <div className="bg-zinc-950 border border-zinc-850 p-6 rounded-2xl relative overflow-hidden">
        {/* Background glow effects */}
        <div className="absolute right-0 top-0 w-36 h-36 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />
        <div>
          <span className="text-[10px] text-amber-500 font-mono tracking-widest uppercase mb-1 block">VENTURE HUB DIRECT</span>
          <h3 className="text-white text-lg font-bold">TRUXO Series A Investor Dashboard</h3>
          <p className="text-zinc-400 text-xs mt-1">Real-time analytical ledger representing unit-economics, GMV parameters, and logistics scale factors.</p>
        </div>
      </div>

      {/* HUD Sub Toolbar */}
      <div className="flex bg-zinc-950 p-1 rounded-xl border border-zinc-850 md:max-w-md select-none">
        <button
          onClick={() => setActiveSubTab('metrics')}
          className={`flex-1 py-2 text-xs font-semibold rounded-lg flex items-center justify-center gap-1.5 transition-all ${
            activeSubTab === 'metrics' ? 'bg-amber-500 text-black shadow-md' : 'text-zinc-400 hover:text-white'
          }`}
        >
          <TrendingUp className="w-3.5 h-3.5" /> SaaS Metrics
        </button>
        <button
          onClick={() => setActiveSubTab('strategy')}
          className={`flex-1 py-2 text-xs font-semibold rounded-lg flex items-center justify-center gap-1.5 transition-all ${
            activeSubTab === 'strategy' ? 'bg-amber-500 text-black shadow-md' : 'text-zinc-400 hover:text-white'
          }`}
        >
          <Target className="w-3.5 h-3.5" /> Scale Strategy
        </button>
        <button
          onClick={() => setActiveSubTab('allocation')}
          className={`flex-1 py-2 text-xs font-semibold rounded-lg flex items-center justify-center gap-1.5 transition-all ${
            activeSubTab === 'allocation' ? 'bg-amber-500 text-black shadow-md' : 'text-zinc-400 hover:text-white'
          }`}
        >
          <Landmark className="w-3.5 h-3.5" /> Capital Allocation
        </button>
      </div>

      {/* Grid statistics metrics block */}
      {activeSubTab === 'metrics' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 animate-in fade-in duration-200">
          {metrics.map((m) => {
            const Icon = m.icon;
            return (
              <div key={m.name} className="bg-zinc-950 border border-zinc-850 p-5 rounded-xl text-left flex flex-col justify-between">
                <div>
                  <div className="flex justify-between items-start">
                    <span className="p-2.5 bg-amber-500/10 border border-amber-500/25 rounded-lg text-amber-400">
                      <Icon className="w-5 h-5" />
                    </span>
                    <span className="text-[9px] bg-green-500/10 border border-green-500/20 text-green-400 px-2 py-0.5 rounded font-bold uppercase font-sans">
                      {m.trend}
                    </span>
                  </div>
                  <h4 className="text-zinc-400 text-[10px] font-bold uppercase tracking-wide mt-4">{m.name}</h4>
                  <p className="text-xl font-bold font-mono text-white mt-1">{m.val}</p>
                </div>
                <p className="text-[10px] text-zinc-500 mt-3 border-t border-zinc-850 pt-2">{m.desc}</p>
              </div>
            );
          })}
        </div>
      )}

      {/* Narrative investor review section */}
      {activeSubTab === 'strategy' && (
        <div className="bg-zinc-950 border border-zinc-850 p-6 rounded-2xl space-y-4 animate-in fade-in duration-200">
          <h4 className="text-white text-sm font-bold uppercase tracking-wider mb-2">Platform Unit Economics & Scale Strategy</h4>
          
          <div className="space-y-3 font-sans text-xs text-zinc-350">
            <div className="p-3 bg-zinc-900 border border-zinc-805 rounded-xl">
              <p className="text-white font-bold mb-1">Return-Trip Arbitrage Profit Model</p>
              <p className="text-zinc-400 leading-relaxed text-[11px]">
                Standard logistics aggregators suffer from high empty return routes (usually 35% empty mileage globally). TRUXO connects these empty trucks with discount-seeking bulk shippers. By charging a 5% commission on this arbitrage premium, we maintain positive unit revenue on day one.
              </p>
            </div>

            <div className="p-3 bg-zinc-900 border border-zinc-805 rounded-xl">
              <p className="text-white font-bold mb-1">E-Commerce Return Loop Hyper-Growth</p>
              <p className="text-zinc-400 leading-relaxed text-[11px]">
                By partnering with enterprise-tier cargo generators like Cement and Heavy Steel industries, TRUXO captures continuous container lanes. The Average Contract Value (ACV) currently grows by 32% quarter-on-quarter.
              </p>
            </div>
          </div>
        </div>
      )}

      {activeSubTab === 'allocation' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 animate-in fade-in duration-200">
          <div className="bg-zinc-950 border border-zinc-850 p-6 rounded-2xl md:col-span-2 flex flex-col justify-between">
            <div>
              <h4 className="text-white text-sm font-bold uppercase tracking-wider">Fund Utilization Allocation</h4>
              <div className="space-y-4 mt-5">
                <div>
                  <div className="flex justify-between text-[11px] mb-1">
                    <span className="text-zinc-400">AI Load Matching Algorithm Core R&D</span>
                    <span className="text-white font-bold font-mono">40%</span>
                  </div>
                  <div className="w-full bg-zinc-900 rounded-full h-1.5 overflow-hidden">
                    <div className="bg-amber-500 h-1.5 rounded-full" style={{ width: '40%' }} />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-[11px] mb-1">
                    <span className="text-zinc-400">Transporter Onboarding Operations</span>
                    <span className="text-white font-bold font-mono">35%</span>
                  </div>
                  <div className="w-full bg-zinc-900 rounded-full h-1.5 overflow-hidden">
                    <div className="bg-amber-500 h-1.5 rounded-full" style={{ width: '35%' }} />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-[11px] mb-1">
                    <span className="text-zinc-400">Enterprise Brand Marketing</span>
                    <span className="text-white font-bold font-mono">25%</span>
                  </div>
                  <div className="w-full bg-zinc-900 rounded-full h-1.5 overflow-hidden">
                    <div className="bg-amber-500 h-1.5 rounded-full" style={{ width: '25%' }} />
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-zinc-950 border border-zinc-850 p-6 rounded-2xl flex flex-col justify-center items-center">
            <span className="text-[10px] text-zinc-500 block uppercase font-mono mb-1">Platform Valuation Cap</span>
            <p className="text-base font-bold text-white font-mono">₹850 Crore Series-A Target</p>
          </div>
        </div>
      )}

    </div>
  );
}
