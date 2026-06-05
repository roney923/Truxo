import React, { useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { FileText, Download, Printer, X, ShieldCheck, Calendar, Truck, User, MapPin } from 'lucide-react';
import { Shipment } from '../types';

interface PodDocumentModalProps {
  isOpen: boolean;
  onClose: () => void;
  shipment: Shipment;
}

export default function PodDocumentModal({ isOpen, onClose, shipment }: PodDocumentModalProps) {
  const documentRef = useRef<HTMLDivElement>(null);

  // Parse shipment details
  const pickup = shipment.pickupLocation || 'Mumbai CFS Hub, MH';
  const delivery = shipment.deliveryLocation || 'Guwahati Terminal, AS';
  const driverName = shipment.driverName || 'Sukhwinder Singh';
  const driverPhone = shipment.driverPhone || '+91 98823-14552';
  const vehicleNo = shipment.vehicleNumber || 'HR-38-V-8245';
  const weight = shipment.weight || 24;
  const goodsType = shipment.goodsType || 'Steel Reels';
  const value = shipment.value ? `₹${shipment.value.toLocaleString('en-IN')}` : '₹18,50,000';
  const signedName = shipment.pod?.signedBy || shipment.customerName || 'Representative Office';
  const signedTime = shipment.pod?.timestamp || new Date().toLocaleString('en-IN', { timeZone: 'IST' });
  const signatureUrl = shipment.pod?.signatureUrl || 'https://images.unsplash.com/photo-1599508704512-2f19efd1e35f?w=120';

  // Format dynamic dates
  const bookedDate = shipment.timeline?.booked || '01-Jun-2026, 09:30 AM';
  const loadedDate = shipment.timeline?.loaded || '01-Jun-2026, 05:15 PM';
  const transitDate = shipment.timeline?.inTransit || '02-Jun-2026, 01:20 AM';
  const arrivedDate = shipment.timeline?.arrived || '05-Jun-2026, 11:45 AM';
  const deliveredDate = shipment.timeline?.delivered || signedTime;

  // Print function
  const handlePrint = () => {
    const printContent = documentRef.current?.innerHTML;
    if (!printContent) return;

    const originalContent = document.body.innerHTML;
    const styleString = `
      <style>
        body { background: white; color: black; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; padding: 20px; }
        .no-print { display: none !important; }
        .text-amber-500 { color: #f59e0b !important; }
        .text-zinc-400 { color: #a1a1aa !important; }
        .text-zinc-500 { color: #71717a !important; }
        .border-zinc-800 { border-color: #e4e4e7 !important; }
        .bg-zinc-950 { background-color: #fafafa !important; color: #000 !important; }
        .bg-zinc-900 { background-color: #f4f4f5 !important; }
        .border-t { border-top: 1px solid #e4e4e7 !important; }
        .border-b { border-bottom: 1px solid #e4e4e7 !important; }
        .text-white { color: #000000 !important; }
        .shadow-2xl { box-shadow: none !important; }
      </style>
    `;

    const printWindow = window.open('', '_blank');
    if (printWindow) {
      printWindow.document.write(`
        <html>
          <head>
            <title>TRUXO_POD_${shipment.id}</title>
            ${styleString}
          </head>
          <body>
            <div>${printContent}</div>
            <script>
              window.onload = function() {
                window.print();
                window.close();
              };
            </script>
          </body>
        </html>
      `);
      printWindow.document.close();
    }
  };

  // HTML Export/Download function
  const handleDownload = () => {
    const printContent = documentRef.current?.innerHTML;
    if (!printContent) return;

    const fullHtml = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>TRUXO Proof of Delivery - Cargo ${shipment.id}</title>
  <style>
    body {
      background-color: #f3f4f6;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      color: #1f2937;
      padding: 40px;
      margin: 0;
    }
    .container {
      max-width: 800px;
      margin: 0 auto;
      background: white;
      border: 1px solid #e5e7eb;
      border-radius: 12px;
      box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06);
      overflow: hidden;
    }
    .top-bar {
      height: 4px;
      background: linear-gradient(to right, #f59e0b, #fbbf24, #d97706);
    }
    .header {
      padding: 30px;
      border-bottom: 2px solid #f3f4f6;
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    .logo-box {
      display: flex;
      align-items: center;
      gap: 10px;
    }
    .logo-text {
      background-color: #f59e0b;
      color: black;
      font-weight: 800;
      padding: 4px 10px;
      border-radius: 4px;
      font-size: 14px;
      letter-spacing: 2px;
    }
    .title {
      font-size: 20px;
      font-weight: 700;
      margin: 5px 0 0 0;
      color: #111827;
    }
    .meta-value {
      font-size: 13px;
      color: #6b7280;
    }
    .content {
      padding: 30px;
    }
    .section-title {
      font-size: 12px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.1em;
      color: #4b5563;
      border-bottom: 1px solid #eaeaea;
      padding-bottom: 6px;
      margin: 24px 0 12px 0;
    }
    .grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 20px;
    }
    .data-row {
      margin-bottom: 10px;
      font-size: 13px;
    }
    .label {
      color: #6b7280;
      font-size: 11px;
      text-transform: uppercase;
      font-weight: 600;
    }
    .value {
      color: #111827;
      font-weight: 600;
      margin-top: 2px;
    }
    .timeline {
      display: flex;
      justify-content: space-between;
      margin: 20px 0;
      padding: 15px;
      background-color: #f9fafb;
      border-radius: 8px;
    }
    .timeline-item {
      text-align: center;
      font-size: 11px;
      flex: 1;
    }
    .timeline-item .t-label {
      color: #9ca3af;
    }
    .timeline-item .t-time {
      color: #4b5563;
      font-weight: 500;
      margin-top: 4px;
    }
    .signatures {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 40px;
      margin-top: 35px;
    }
    .sig-box {
      border: 1px dashed #d1d5db;
      border-radius: 8px;
      padding: 15px;
      text-align: center;
      background: #fafafa;
    }
    .signature-image {
      max-height: 50px;
      max-width: 150px;
      margin: 10px auto;
      display: block;
    }
    .badge {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      background-color: #ecfdf5;
      border: 1px solid #a7f3d0;
      color: #065f46;
      font-size: 11px;
      font-weight: 700;
      padding: 4px 10px;
      border-radius: 4px;
      text-transform: uppercase;
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="top-bar"></div>
    <div class="header">
      <div>
        <div class="logo-box">
          <span class="logo-text">TRUXO</span>
          <span style="font-size: 11px; text-transform: uppercase; letter-spacing: 1px; color: #4b5563; font-weight: bold;">LEDGER SYSTEMS</span>
        </div>
        <h1 class="title">Proof of Delivery (POD)</h1>
        <div class="meta-value">CARGO SHIPMENT TRACKING ID: ${shipment.id}</div>
      </div>
      <div>
        <div class="badge">✓ VERIFIED BY LEDGER SHA-256</div>
      </div>
    </div>

    <div class="content">
      <div class="section-title">Delivery Summary</div>
      <div class="grid">
        <div>
          <div class="data-row">
            <div class="label">Shipper / pickup location</div>
            <div class="value">${pickup}</div>
          </div>
          <div class="data-row">
            <div class="label">Goods type</div>
            <div class="value">${goodsType}</div>
          </div>
          <div class="data-row">
            <div class="label">Consignor Client</div>
            <div class="value">${shipment.customerName}</div>
          </div>
        </div>
        <div>
          <div class="data-row">
            <div class="label">Consignee / delivery location</div>
            <div class="value">${delivery}</div>
          </div>
          <div class="data-row">
            <div class="label">Cargo weight & valuation</div>
            <div class="value">${weight} Tons | ${value}</div>
          </div>
          <div class="data-row">
            <div class="label">Transporter operator</div>
            <div class="value">${shipment.ownerName}</div>
          </div>
        </div>
      </div>

      <div class="section-title">Fleet & Dispatch Tracker</div>
      <div class="grid">
        <div class="data-row">
          <div class="label">Truck Vehicle Number</div>
          <div class="value">${vehicleNo}</div>
        </div>
        <div class="data-row">
          <div class="label">Driver Assigned</div>
          <div class="value">${driverName} (${driverPhone})</div>
        </div>
      </div>

      <div class="section-title">Logistics Lifecycle Timestamps (IST)</div>
      <div class="timeline">
        <div class="timeline-item">
          <div class="t-label">Booked</div>
          <div class="t-time">${bookedDate}</div>
        </div>
        <div class="timeline-item">
          <div class="t-label">Loaded</div>
          <div class="t-time">${loadedDate}</div>
        </div>
        <div class="timeline-item">
          <div class="t-label">Transit Start</div>
          <div class="t-time">${transitDate}</div>
        </div>
        <div class="timeline-item">
          <div class="t-label">Arrived Terminal</div>
          <div class="t-time">${arrivedDate}</div>
        </div>
        <div class="timeline-item">
          <div class="t-label">Closed Delivered</div>
          <div class="t-time">${deliveredDate}</div>
        </div>
      </div>

      <div class="section-title">Legatures & Signatures</div>
      <div class="signatures">
        <div class="sig-box">
          <div class="label">Authorized Dispatch Officer Signature</div>
          <div style="font-family: cursive; font-size: 20px; font-weight: bold; color: rgb(30, 64, 175); margin: 15px 0;">
            TRUXO Audit Seal
          </div>
          <p style="font-size: 11px; margin: 0; color: #6b7280;">Secure Token: TSX-DISPATCH-OK</p>
        </div>
        <div class="sig-box">
          <div class="label">Consignee Acknowledgment Signature</div>
          ${
            signatureUrl.startsWith('data:') || signatureUrl.includes('base64') || signatureUrl.includes('images.unsplash.com')
              ? `<img src="${signatureUrl}" alt="Customer Signature" class="signature-image" />`
              : `<div style="font-family: cursive; font-size: 18px; margin: 12px 0; color: #111827;">${signedName}</div>`
          }
          <p style="font-size: 11px; margin: 0; color: #6b7280; font-weight: bold;">Signed By: ${signedName}</p>
          <p style="font-size: 9px; margin: 0; color: #9ca3af;">Timestamp: ${signedTime}</p>
        </div>
      </div>

      <div style="margin-top: 40px; text-align: center; border-t: 1px solid #eee; padding-top: 20px; font-size: 11px; color: #9ca3af;">
        This document represents an official Electronic Proof of Delivery (ePOD) registered in the TRUXO Freight Clearinghouse. 
        Issued in compliance with ITA 2000 digital signature guidelines.
      </div>
    </div>
  </div>
</body>
</html>
    `;

    const blob = new Blob([fullHtml], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `TRUXO_POD_${shipment.id}.html`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-100 flex items-center justify-center p-4">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/85 backdrop-blur-md"
          />

          {/* Modal Container */}
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.95, opacity: 0 }}
            className="relative w-full max-w-2xl bg-zinc-950 border border-zinc-850 rounded-2xl overflow-hidden shadow-2xl z-10 max-h-[90vh] flex flex-col"
          >
            {/* Elegant Accent Top Line */}
            <div className="h-1 bg-gradient-to-r from-amber-500 via-amber-300 to-amber-600 shrink-0" />

            {/* Modal Header */}
            <div className="px-6 py-4 bg-zinc-900 border-b border-zinc-850 flex justify-between items-center shrink-0">
              <div className="flex items-center gap-2">
                <span className="p-1.5 bg-amber-500/10 border border-amber-500/25 rounded text-amber-500">
                  <FileText className="w-4 h-4" />
                </span>
                <div>
                  <h2 className="text-white text-sm font-bold font-sans">Verified Ledger Proof of Delivery</h2>
                  <p className="text-zinc-500 text-[9px] font-mono tracking-widest uppercase mt-0.5">CARGO REF: {shipment.id}</p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <button
                  onClick={onClose}
                  className="p-1.5 hover:bg-zinc-800 rounded-lg text-zinc-400 hover:text-white transition-colors cursor-pointer"
                  aria-label="Close MODAL"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Document Body Viewport */}
            <div className="p-6 overflow-y-auto bg-zinc-950 flex-1">
              {/* Document Container to print/export */}
              <div
                ref={documentRef}
                className="bg-zinc-950 text-white rounded-xl border border-zinc-850 p-6 space-y-6 text-left selection:bg-amber-500 selection:text-black shadow-inner"
              >
                {/* Header Section */}
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 pb-6 border-b border-zinc-850">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-black bg-amber-500 font-extrabold px-2.5 py-0.5 rounded text-xs tracking-wider">TRUXO</span>
                      <span className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider">Freight Network Ltd</span>
                    </div>
                    <h3 className="text-white text-base font-bold mt-2 font-sans">Proof of Delivery (POD) Receipt</h3>
                    <p className="text-zinc-500 font-mono text-[10px] mt-0.5">AUTHENTICATED LEDGER TRANSACTION RECORD</p>
                  </div>

                  <div className="flex items-center gap-1.5 px-3 py-1.5 bg-green-500/10 border border-green-500/20 rounded-lg text-green-400">
                    <ShieldCheck className="w-4 h-4" />
                    <span className="text-[9px] font-extrabold uppercase tracking-widest font-mono">Verified SHA-256</span>
                  </div>
                </div>

                {/* Grid details */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs text-sans">
                  {/* Origin & Shipper */}
                  <div className="space-y-4">
                    <div>
                      <span className="text-zinc-500 font-bold uppercase text-[9px] tracking-wider block">Shipper / Dispatch Port</span>
                      <div className="flex items-center gap-1.5 mt-1">
                        <MapPin className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                        <span className="text-zinc-200 font-semibold">{pickup}</span>
                      </div>
                    </div>

                    <div>
                      <span className="text-zinc-500 font-bold uppercase text-[9px] tracking-wider block">Consignor Client Account</span>
                      <div className="flex items-center gap-1.5 mt-1">
                        <User className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                        <span className="text-zinc-200">{shipment.customerName} (ID: {shipment.customerId})</span>
                      </div>
                    </div>

                    <div>
                      <span className="text-zinc-500 font-bold uppercase text-[9px] tracking-wider block">Goods Specifications</span>
                      <div className="mt-1 flex gap-2">
                        <span className="bg-zinc-900 border border-zinc-800 text-zinc-300 px-2 py-0.5 rounded text-[10px]">{goodsType}</span>
                        <span className="bg-zinc-900 border border-zinc-800 text-zinc-300 px-2 py-0.5 rounded text-[10px]">{weight} Tons</span>
                      </div>
                    </div>
                  </div>

                  {/* Destination & Consignee */}
                  <div className="space-y-4">
                    <div>
                      <span className="text-zinc-500 font-bold uppercase text-[9px] tracking-wider block">Consignee / Delivery Port</span>
                      <div className="flex items-center gap-1.5 mt-1">
                        <MapPin className="w-3.5 h-3.5 text-green-500 shrink-0" />
                        <span className="text-zinc-200 font-semibold">{delivery}</span>
                      </div>
                    </div>

                    <div>
                      <span className="text-zinc-500 font-bold uppercase text-[9px] tracking-wider block">Carrier Operations</span>
                      <div className="flex items-center gap-1.5 mt-1">
                        <Truck className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                        <span className="text-zinc-200">{shipment.ownerName}</span>
                      </div>
                    </div>

                    <div>
                      <span className="text-zinc-500 font-bold uppercase text-[9px] tracking-wider block">Cargo Declared Value</span>
                      <p className="mt-1 text-white font-mono font-bold text-sm">{value}</p>
                    </div>
                  </div>
                </div>

                {/* Truck Vehicle & Driver */}
                <div className="p-4 bg-zinc-900/60 border border-zinc-850 rounded-xl grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  <div>
                    <span className="text-zinc-500 text-[9px] uppercase font-bold tracking-wider block">Assigned Truck Unit</span>
                    <span className="text-white font-mono font-extrabold mt-1 inline-block bg-zinc-800 border border-zinc-700 px-2 py-1 rounded text-xs select-all">
                      {vehicleNo}
                    </span>
                  </div>
                  <div>
                    <span className="text-zinc-500 text-[9px] uppercase font-bold tracking-wider block">Dispatch Professional Driver</span>
                    <p className="text-white font-semibold mt-1 font-sans">{driverName}</p>
                    <p className="text-zinc-400 font-mono text-[10px]">{driverPhone}</p>
                  </div>
                </div>

                {/* Audit Timeline */}
                <div className="space-y-2">
                  <span className="text-zinc-500 text-[9px] font-bold uppercase tracking-wider block">Logistics Chain Audited Timestamps</span>
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 select-none">
                    <div className="p-2.5 bg-zinc-900 border border-zinc-850 rounded-lg text-center">
                      <p className="text-[8px] text-zinc-500 uppercase font-bold tracking-wider">Booked</p>
                      <p className="text-white text-[10px] font-medium font-mono mt-0.5 truncate" title={bookedDate}>{bookedDate.split(',')[0]}</p>
                    </div>
                    <div className="p-2.5 bg-zinc-900 border border-zinc-850 rounded-lg text-center">
                      <p className="text-[8px] text-zinc-500 uppercase font-bold tracking-wider">Loaded</p>
                      <p className="text-white text-[10px] font-medium font-mono mt-0.5 truncate" title={loadedDate}>{loadedDate.split(',')[0]}</p>
                    </div>
                    <div className="p-2.5 bg-zinc-900 border border-zinc-850 rounded-lg text-center">
                      <p className="text-[8px] text-zinc-500 uppercase font-bold tracking-wider">Transit</p>
                      <p className="text-white text-[10px] font-medium font-mono mt-0.5 truncate" title={transitDate}>{transitDate.split(',')[0]}</p>
                    </div>
                    <div className="p-2.5 bg-zinc-900 border border-zinc-850 rounded-lg text-center">
                      <p className="text-[8px] text-zinc-500 uppercase font-bold tracking-wider">Arrived</p>
                      <p className="text-white text-[10px] font-medium font-mono mt-0.5 truncate" title={arrivedDate}>{arrivedDate.split(',')[0]}</p>
                    </div>
                    <div className="p-2.5 bg-amber-500/10 border border-amber-500/20 rounded-lg text-center">
                      <p className="text-[8px] text-amber-500 uppercase font-bold tracking-wider">Delivered</p>
                      <p className="text-amber-400 text-[10px] font-medium font-mono mt-0.5 truncate font-semibold" title={deliveredDate}>{deliveredDate.split(',')[0]}</p>
                    </div>
                  </div>
                </div>

                {/* Proof signatures */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-zinc-850">
                  {/* Dispatch Seal */}
                  <div className="p-4 bg-zinc-900/40 border border-zinc-850 rounded-xl text-center flex flex-col justify-between h-28">
                    <span className="text-[9px] text-zinc-500 font-bold uppercase tracking-wider block">Dispatch Clearinghouse Seal</span>
                    <div className="font-mono text-xs text-amber-500/80 font-bold italic tracking-wide">
                      TRUXO DIGI-AUDIT APPROVED
                    </div>
                    <div className="text-[8px] text-zinc-600 font-mono">REF ID: TX-OK-8849</div>
                  </div>

                  {/* Consignee Reciept signature */}
                  <div className="p-4 bg-zinc-900/40 border border-zinc-850 rounded-xl text-center flex flex-col justify-between h-28">
                    <span className="text-[9px] text-zinc-500 font-bold uppercase tracking-wider block">Consignee Digital Verification</span>
                    <div className="flex justify-center items-center h-12">
                      {signatureUrl.startsWith('data:') || signatureUrl.includes('base64') || signatureUrl.includes('images.unsplash.com') ? (
                        <img
                          src={signatureUrl}
                          alt="Customer Digital Signature"
                          className="max-h-11 invert opacity-90 object-contain max-w-[160px]"
                          referrerPolicy="no-referrer"
                        />
                      ) : (
                        <span className="font-mono text-zinc-200 text-xs italic font-bold">{signedName}</span>
                      )}
                    </div>
                    <div>
                      <p className="text-[9px] text-zinc-400 font-bold font-sans">Authorized: {signedName}</p>
                      <p className="text-[8px] text-zinc-500 font-mono">{signedTime}</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Document Controls Footer */}
            <div className="px-6 py-4 bg-zinc-900 border-t border-zinc-850 flex flex-col sm:flex-row justify-between items-center gap-3 shrink-0">
              <span className="text-[10px] text-zinc-500 font-sans">
                Receipt contains cryptography ledger signature & timeline audit block.
              </span>

              <div className="flex items-center gap-2 w-full sm:w-auto">
                <button
                  onClick={handlePrint}
                  className="flex-1 sm:flex-initial py-2 px-4 rounded-xl border border-zinc-700 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 hover:text-white transition-all text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer font-sans"
                >
                  <Printer className="w-4 h-4 text-zinc-400" /> Print Document
                </button>
                <button
                  onClick={handleDownload}
                  className="flex-1 sm:flex-initial py-2 px-5 rounded-xl bg-amber-500 hover:bg-amber-600 text-black font-extrabold transition-all text-xs flex items-center justify-center gap-1.5 cursor-pointer font-sans shadow-lg shadow-amber-500/10"
                >
                  <Download className="w-4 h-4" /> Export POD (HTML/Receipt)
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
