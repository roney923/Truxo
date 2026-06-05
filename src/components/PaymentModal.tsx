/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { CreditCard, Wallet, Landmark, ShieldCheck, ArrowRight, CheckCircle2 } from 'lucide-react';

interface PaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  truckRoute: {
    pickup: string;
    destination: string;
    price: number;
    owner: string;
  };
  onPaymentSuccess: (amount: number, method: string) => void;
}

export default function PaymentModal({ isOpen, onClose, truckRoute, onPaymentSuccess }: PaymentModalProps) {
  const [payMethod, setPayMethod] = useState<'upi' | 'card' | 'netbank'>('upi');
  const [upiId, setUpiId] = useState('user@okaxis');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');
  const [bankName, setBankName] = useState('State Bank of India');
  const [escrowTier, setEscrowTier] = useState<'advance' | 'escrow' | 'full'>('escrow');
  const [isProcessing, setIsProcessing] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  if (!isOpen) return null;

  // Pricing calculation
  const totalAmount = truckRoute.price;
  const payNowAmount =
    escrowTier === 'advance'
      ? Math.round(totalAmount * 0.2) // 20% advance
      : escrowTier === 'escrow'
      ? Math.round(totalAmount * 0.5) // 50% held in trust
      : totalAmount; // 100% upfront

  const handleRazorpayMock = (e: React.FormEvent) => {
    e.preventDefault();
    setIsProcessing(true);

    setTimeout(() => {
      setIsProcessing(false);
      setIsSuccess(true);
      setTimeout(() => {
        onPaymentSuccess(payNowAmount, payMethod === 'upi' ? 'UPI' : payMethod === 'card' ? 'Visa Card' : 'Net Banking');
        setIsSuccess(false);
        onClose();
      }, 1500);
    }, 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm animate-fade-in">
      <div className="relative w-full max-w-md bg-zinc-950 border border-zinc-800 rounded-xl overflow-hidden shadow-2xl">
        
        {/* Razorpay Brand Header Bar */}
        <div className="bg-zinc-900 px-5 py-3.5 border-b border-zinc-800 flex justify-between items-center text-xs">
          <div className="flex items-center gap-2">
            <span className="font-sans font-bold text-sky-400 bg-sky-950/50 px-2 py-0.5 rounded tracking-wide text-[10px] uppercase border border-sky-900">Razorpay Secures</span>
            <span className="text-zinc-500 font-mono">ID: pay_trx_{Math.floor(Math.random()*89999 + 10000)}</span>
          </div>
          <button onClick={onClose} className="text-zinc-500 hover:text-white transition-colors text-sm">✕</button>
        </div>

        {isSuccess ? (
          <div className="p-10 text-center flex flex-col items-center justify-center space-y-4">
            <div className="w-16 h-16 bg-green-500/10 border border-green-500 text-green-400 rounded-full flex items-center justify-center animate-bounce-slow">
              <CheckCircle2 className="w-10 h-10" />
            </div>
            <div>
              <h3 className="text-white text-lg font-bold">Payment Escrow Authorized</h3>
              <p className="text-zinc-400 text-xs mt-1">Transaction verified successfully via Razorpay Vault.</p>
              <p className="text-amber-400 text-sm font-mono mt-2 font-semibold">Amount: ₹{payNowAmount.toLocaleString()}</p>
            </div>
          </div>
        ) : isProcessing ? (
          <div className="p-12 text-center flex flex-col items-center justify-center space-y-4">
            <div className="relative w-12 h-12">
              <div className="absolute inset-0 rounded-full border-4 border-zinc-800"></div>
              <div className="absolute inset-0 rounded-full border-4 border-t-amber-500 animate-spin"></div>
            </div>
            <div>
              <h3 className="text-white text-sm font-bold">Contacting Razorpay Gateway...</h3>
              <p className="text-zinc-500 text-[10px] font-mono mt-1">Acquiring 256-bit bank authorization token.</p>
            </div>
          </div>
        ) : (
          <div className="p-5">
            {/* Direct Route Summary Box */}
            <div className="bg-zinc-900/60 border border-zinc-800 rounded-lg p-3 mb-4">
              <div className="flex justify-between items-start text-xs text-zinc-400">
                <span>Shipper Carrier</span>
                <span className="text-zinc-100 font-semibold">{truckRoute.owner}</span>
              </div>
              <div className="text-white font-semibold text-xs mt-1.5 flex items-center justify-between">
                <span>{truckRoute.pickup} ➔ {truckRoute.destination}</span>
                <span className="text-zinc-300">Total: ₹{totalAmount.toLocaleString()}</span>
              </div>
            </div>

            {/* Escrow Tier Split Selection */}
            <div>
              <label className="block text-zinc-400 text-[10px] font-bold mb-1.5 uppercase tracking-wide flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" /> Choose TRUXO Payout Terms
              </label>
              <div className="grid grid-cols-3 gap-1.5 mb-4">
                <button
                  type="button"
                  onClick={() => setEscrowTier('advance')}
                  className={`p-2 rounded-lg text-left border transition-all ${
                    escrowTier === 'advance' ? 'bg-amber-500/20 border-amber-500/80 text-white' : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:border-zinc-700'
                  }`}
                >
                  <p className="text-[10px] font-bold">20% Upfront</p>
                  <p className="text-[8px] text-zinc-400 mt-0.5">₹{(totalAmount * 0.2).toLocaleString()}</p>
                </button>
                <button
                  type="button"
                  onClick={() => setEscrowTier('escrow')}
                  className={`p-2 rounded-lg text-left border transition-all ${
                    escrowTier === 'escrow' ? 'bg-amber-500/20 border-amber-500/80 text-white' : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:border-zinc-700'
                  }`}
                >
                  <p className="text-[10px] font-bold">Escrow Secure</p>
                  <p className="text-[8px] text-zinc-300 mt-0.5">50% Hold Trust</p>
                </button>
                <button
                  type="button"
                  onClick={() => setEscrowTier('full')}
                  className={`p-2 rounded-lg text-left border transition-all ${
                    escrowTier === 'full' ? 'bg-amber-500/20 border-amber-500/80 text-white' : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:border-zinc-700'
                  }`}
                >
                  <p className="text-[10px] font-bold">100% Upfront</p>
                  <p className="text-[8px] text-zinc-400 mt-0.5">₹{totalAmount.toLocaleString()}</p>
                </button>
              </div>
            </div>

            {/* Payment Method Tabs */}
            <div className="flex bg-zinc-900 rounded-lg p-1.5 gap-1 border border-zinc-850 mb-3 text-xs">
              <button
                type="button"
                onClick={() => setPayMethod('upi')}
                className={`flex-1 py-1.5 font-medium rounded-md transition-all flex items-center justify-center gap-1.5 ${
                  payMethod === 'upi' ? 'bg-zinc-800 text-white shadow-sm' : 'text-zinc-400'
                }`}
              >
                <Wallet className="w-3.5 h-3.5 text-sky-400" /> UPI
              </button>
              <button
                type="button"
                onClick={() => setPayMethod('card')}
                className={`flex-1 py-1.5 font-medium rounded-md transition-all flex items-center justify-center gap-1.5 ${
                  payMethod === 'card' ? 'bg-zinc-800 text-white shadow-sm' : 'text-zinc-400'
                }`}
              >
                <CreditCard className="w-3.5 h-3.5 text-yellow-400" /> Card
              </button>
              <button
                type="button"
                onClick={() => setPayMethod('netbank')}
                className={`flex-1 py-1.5 font-medium rounded-md transition-all flex items-center justify-center gap-1.5 ${
                  payMethod === 'netbank' ? 'bg-zinc-800 text-white shadow-sm' : 'text-zinc-400'
                }`}
              >
                <Landmark className="w-3.5 h-3.5 text-emerald-400" /> Banking
              </button>
            </div>

            <form onSubmit={handleRazorpayMock} className="space-y-3 font-sans">
              {payMethod === 'upi' && (
                <div>
                  <label className="block text-zinc-400 text-[10px] font-semibold mb-1 uppercase tracking-wide">Dynamic UPI VPA ID</label>
                  <input
                    type="text"
                    required
                    value={upiId}
                    onChange={(e) => setUpiId(e.target.value)}
                    className="w-full bg-zinc-900 border border-zinc-800 text-white px-3.5 py-2 text-sm rounded-lg focus:outline-none focus:border-amber-500 placeholder-zinc-700"
                  />
                  <span className="text-[9px] text-zinc-500 block mt-1">Accepts GPay, PhonePe, BHIM, Paytm instantly</span>
                </div>
              )}

              {payMethod === 'card' && (
                <div className="space-y-2">
                  <div>
                    <label className="block text-zinc-400 text-[10px] font-semibold mb-1 uppercase tracking-wide">Credit Card Number</label>
                    <input
                      type="text"
                      required
                      placeholder="4321 •••• •••• 9012"
                      value={cardNumber}
                      onChange={(e) => setCardNumber(e.target.value)}
                      className="w-full bg-zinc-900 border border-zinc-800 text-white px-3.5 py-2 text-sm rounded-lg focus:outline-none focus:border-amber-500 placeholder-zinc-700"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-zinc-400 text-[10px] font-semibold mb-1 uppercase tracking-wide">Valid Thru</label>
                      <input
                        type="text"
                        required
                        placeholder="MM/YY"
                        value={cardExpiry}
                        onChange={(e) => setCardExpiry(e.target.value)}
                        className="w-full bg-zinc-900 border border-zinc-800 text-white px-3.5 py-2 text-sm rounded-lg focus:outline-none focus:border-amber-500 text-center placeholder-zinc-700"
                      />
                    </div>
                    <div>
                      <label className="block text-zinc-400 text-[10px] font-semibold mb-1 uppercase tracking-wide">CVV Info</label>
                      <input
                        type="password"
                        required
                        maxLength={3}
                        placeholder="•••"
                        value={cardCvv}
                        onChange={(e) => setCardCvv(e.target.value)}
                        className="w-full bg-zinc-900 border border-zinc-800 text-white px-3.5 py-2 text-sm rounded-lg focus:outline-none focus:border-amber-500 text-center placeholder-zinc-700"
                      />
                    </div>
                  </div>
                </div>
              )}

              {payMethod === 'netbank' && (
                <div>
                  <label className="block text-zinc-400 text-[10px] font-semibold mb-1 uppercase tracking-wide font-sans">Corporate bank partner</label>
                  <select
                    value={bankName}
                    onChange={(e) => setBankName(e.target.value)}
                    className="w-full bg-zinc-900 border border-zinc-800 text-white px-3.5 py-2 text-sm rounded-lg focus:outline-none focus:border-amber-500"
                  >
                    <option value="State Bank of India">State Bank of India (SBI)</option>
                    <option value="HDFC Corporate Bank">HDFC Corporate Bank</option>
                    <option value="ICIFI Gateway Trade">ICICI Commercial Banking</option>
                    <option value="Axis Trade Portal">Axis Trade Portal</option>
                  </select>
                </div>
              )}

              {/* Secure authorization button */}
              <button
                type="submit"
                className="w-full bg-amber-500 hover:bg-amber-600 text-black text-sm font-bold py-2.5 rounded-lg border border-amber-500 mt-4 transition-all flex items-center justify-center gap-1.5 shadow-md hover:shadow-amber-500/20 active:scale-95 cursor-pointer"
              >
                Proceed to pay ₹{payNowAmount.toLocaleString()}{' '}
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
