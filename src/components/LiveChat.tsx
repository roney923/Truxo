/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { ChatMessage, UserRole } from '../types';
import { Send, Phone, MessageSquare, Image, Paperclip, CheckCheck, Smile, MapPin } from 'lucide-react';

interface LiveChatProps {
  shipmentId: string;
  driverName: string;
  driverPhone: string;
  ownerName: string;
  ownerPhone: string;
  currentUserRole: UserRole;
}

export default function LiveChat({
  shipmentId,
  driverName,
  driverPhone,
  ownerName,
  ownerPhone,
  currentUserRole,
}: LiveChatProps) {
  const [activeTab, setActiveTab] = useState<'driver' | 'owner'>('driver');
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  // Separate message lists for Driver and Owner discussions
  const [driverMessages, setDriverMessages] = useState<ChatMessage[]>([
    {
      id: 'd-msg-1',
      senderRole: 'Driver',
      senderName: driverName,
      text: `Namaste! I am Baldev driving vehicles container ${shipmentId}. I am arriving with the empty truck return soon.`,
      timestamp: '11:32 AM',
    },
    {
      id: 'd-msg-2',
      senderRole: 'Customer',
      senderName: 'Rohit Kumar Sahu',
      text: 'Great, Baldev. Please keep me posted on the status and let me know when you cross the Kharagpur toll.',
      timestamp: '11:45 AM',
    },
    {
      id: 'd-msg-3',
      senderRole: 'Driver',
      senderName: driverName,
      text: 'Ji, crossed toll. On track. Average speed is 55 km/h.',
      timestamp: '12:05 PM',
      location: { lat: 13.0827, lng: 80.2707, name: 'NH-16 Toll Plaza Way' },
    },
  ]);

  const [ownerMessages, setOwnerMessages] = useState<ChatMessage[]>([
    {
      id: 'o-msg-1',
      senderRole: 'Truck Owner',
      senderName: ownerName,
      text: 'Thanks for securing this return load. Insurance covers all. RC certificates have been verified.',
      timestamp: '09:15 AM',
    },
    {
      id: 'o-msg-2',
      senderRole: 'Customer',
      senderName: 'Rohit Kumar Sahu',
      text: 'Thank you Sukhwinder, I will clear the remaining 80% once Digital POD is uploaded.',
      timestamp: '10:00 AM',
    },
  ]);

  const activeMessages = activeTab === 'driver' ? driverMessages : ownerMessages;
  const partnerName = activeTab === 'driver' ? driverName : ownerName;
  const partnerPhone = activeTab === 'driver' ? driverPhone : ownerPhone;

  // Auto scroll
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [driverMessages, ownerMessages, activeTab]);

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim()) return;

    const newMsg: ChatMessage = {
      id: `m-chat-${Math.random()}`,
      senderRole: currentUserRole,
      senderName: currentUserRole === 'Customer' ? 'Rohit Kumar Sahu' : 'Sukhwinder Singh',
      text: inputText,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    if (activeTab === 'driver') {
      setDriverMessages((prev) => [...prev, newMsg]);
      setInputText('');
      triggerDriverReply(inputText);
    } else {
      setOwnerMessages((prev) => [...prev, newMsg]);
      setInputText('');
      triggerOwnerReply(inputText);
    }
  };

  // Fun automated replies representing real SaaS dynamic tracking
  const triggerDriverReply = (custQuery: string) => {
    setIsLoading(true);
    setTimeout(() => {
      let replyText = 'Noted. Moving securely.';
      const q = custQuery?.toLowerCase() || "";
      if (q.includes('where') || q.includes('status') || q.includes('location') || q.includes('position')) {
        replyText = 'Just crossed bypass, no major jam. High efficiency driving to maximize savings!';
      } else if (q.includes('delay') || q.includes('time') || q.includes('eta') || q.includes('where')) {
        replyText = 'On track to arrive at unloading point within estimated timeline. No worries!';
      } else if (q.includes('paper') || q.includes('rc') || q.includes('document')) {
        replyText = 'Sardarji owner has uploaded RC paper and fitness permit to secure dashboard ledger.';
      }

      setDriverMessages((prev) => [
        ...prev,
        {
          id: `m-chat-rep-${Math.random()}`,
          senderRole: 'Driver',
          senderName: driverName,
          text: replyText,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
      setIsLoading(false);
    }, 1500);
  };

  const triggerOwnerReply = (custQuery: string) => {
    setIsLoading(true);
    setTimeout(() => {
      let replyText = 'Copy that. Our fleet guarantees zero transshipment damage.';
      const q = custQuery?.toLowerCase() || "";
      if (q.includes('price') || q.includes('discount') || q.includes('pay')) {
        replyText = 'Our Return Route rate is fixed at discounted budget to save cost on fuel, fully certified.';
      } else if (q.includes('insurance') || q.includes('safe') || q.includes('cover')) {
        replyText = 'Consignment is transit-insured. High-level tier with ICICI Lombard for peace of mind.';
      }

      setOwnerMessages((prev) => [
        ...prev,
        {
          id: `m-chat-rep-${Math.random()}`,
          senderRole: 'Truck Owner',
          senderName: ownerName,
          text: replyText,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
      setIsLoading(false);
    }, 1600);
  };

  const shareMockDocument = () => {
    const docMsg: ChatMessage = {
      id: `m-chat-${Math.random()}`,
      senderRole: currentUserRole,
      senderName: 'Rohit Kumar Sahu',
      text: '🔗 Dispatched: E-Way Transit Bill Copy',
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      fileUrl: '#',
    };
    if (activeTab === 'driver') {
      setDriverMessages((prev) => [...prev, docMsg]);
    } else {
      setOwnerMessages((prev) => [...prev, docMsg]);
    }
  };

  return (
    <div className="bg-zinc-950 border border-zinc-800 rounded-2xl flex flex-col h-[400px] overflow-hidden">
      
      {/* Top Header Selector: Driver Chat vs Owner Chat */}
      <div className="flex bg-zinc-900 border-b border-zinc-800 p-1 select-none">
        <button
          onClick={() => setActiveTab('driver')}
          className={`flex-1 py-2 text-xs font-bold rounded-lg flex items-center justify-center gap-1.5 transition-colors ${
            activeTab === 'driver' ? 'bg-amber-500 text-black' : 'text-zinc-400 hover:text-white'
          }`}
        >
          <MessageSquare className="w-3.5 h-3.5" /> Driver: {driverName.split(' ')[0]}
        </button>
        <button
          onClick={() => setActiveTab('owner')}
          className={`flex-1 py-2 text-xs font-bold rounded-lg flex items-center justify-center gap-1.5 transition-colors ${
            activeTab === 'owner' ? 'bg-amber-500 text-black' : 'text-zinc-400 hover:text-white'
          }`}
        >
          <MessageSquare className="w-3.5 h-3.5" /> Owner: {ownerName.split(' ')[0]}
        </button>
      </div>

      {/* Connection Stats Bar */}
      <div className="bg-zinc-900/40 px-4 py-2 border-b border-zinc-850 flex justify-between items-center text-xs">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
          <p className="text-zinc-300 font-medium">Securing Line • {partnerName}</p>
        </div>
        <div className="flex gap-2.5">
          <a
            href={`tel:${partnerPhone}`}
            className="text-amber-500 hover:text-amber-400 font-semibold flex items-center gap-1 bg-zinc-900/80 px-2 py-0.5 rounded border border-zinc-800 transition-colors"
          >
            <Phone className="w-3 h-3" /> Call Partner
          </a>
          <a
            href={`https://wa.me/${partnerPhone.replace(/\s+/g, '')}`}
            target="_blank"
            rel="noopener noreferrer"
            className="text-emerald-400 hover:text-emerald-300 font-semibold bg-zinc-900/80 px-2 py-0.5 rounded border border-zinc-800 transition-colors"
          >
            WhatsApp
          </a>
        </div>
      </div>

      {/* Mesage Box Display */}
      <div className="flex-1 p-4 overflow-y-auto space-y-3 scrollbar-none">
        {activeMessages.map((msg) => {
          const isSenderSelf =
            (msg.senderRole === 'Customer' && currentUserRole === 'Customer') ||
            (msg.senderRole === 'Truck Owner' && currentUserRole === 'Truck Owner');

          return (
            <div key={msg.id} className={`flex flex-col ${isSenderSelf ? 'items-end' : 'items-start'}`}>
              <div className="flex items-center gap-1.5 mb-0.5">
                <span className="text-[9px] font-bold text-zinc-500">{msg.senderName}</span>
                <span className="text-[8px] text-zinc-650 font-mono">{msg.timestamp}</span>
              </div>
              <div
                className={`max-w-[85%] rounded-2xl px-3.5 py-2 text-xs relative ${
                  isSenderSelf
                    ? 'bg-amber-500 text-black rounded-tr-none font-medium'
                    : 'bg-zinc-900 text-white rounded-tl-none border border-zinc-800'
                }`}
              >
                {/* Regular text */}
                <p className="leading-relaxed">{msg.text}</p>

                {/* Shared Coordinate Map Link */}
                {msg.location && (
                  <div className="mt-2 p-2 bg-black/40 rounded-lg flex items-center gap-1.5">
                    <MapPin className="w-4 h-4 text-rose-500" />
                    <div>
                      <p className="text-[10px] font-bold text-zinc-200">{msg.location.name}</p>
                      <p className="text-[8px] text-zinc-400">Lat: {msg.location.lat.toFixed(4)}, Lng: {msg.location.lng.toFixed(4)}</p>
                    </div>
                  </div>
                )}

                {/* File Download box if present */}
                {msg.fileUrl && (
                  <div className="mt-1.5 border-t border-black/10 pt-1.5">
                    <button
                      onClick={() => alert('Downloading file: e_way_bill_secured_trx.pdf')}
                      className="text-[10px] bg-black/20 hover:bg-black/35 px-2 py-1 rounded inline-flex items-center gap-1 transition-colors"
                    >
                      ⇩ Download PDF Certificate
                    </button>
                  </div>
                )}

                {isSenderSelf && (
                  <span className="absolute bottom-1 right-2 text-[9px] text-zinc-700">
                    <CheckCheck className="w-3.5 h-3.5 inline text-black/50" />
                  </span>
                )}
              </div>
            </div>
          );
        })}

        {isLoading && (
          <div className="flex items-center gap-1.5 text-[10px] text-zinc-500 animate-pulse font-mono">
            <span>●</span>
            <span>{partnerName.split(' ')[0]} typing reply...</span>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input Tray */}
      <form onSubmit={handleSendMessage} className="p-3 bg-zinc-900 border-t border-zinc-800 flex gap-2">
        <button
          type="button"
          onClick={shareMockDocument}
          title="Share E-Way copy"
          className="p-2 bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-zinc-400 hover:text-white rounded-lg transition-colors scale-95 cursor-pointer"
        >
          <Paperclip className="w-4 h-4" />
        </button>
        <div className="flex-1 relative">
          <input
            type="text"
            required
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder={`Ask ${partnerName.split(' ')[0]} for location, ETA, or rates...`}
            className="w-full bg-zinc-950 border border-zinc-800 text-white pl-3.5 pr-10 py-1.5 text-xs rounded-xl focus:outline-none focus:border-amber-500 placeholder-zinc-650"
          />
          <button
            type="button"
            className="absolute right-2.5 top-1.5 text-zinc-500 hover:text-zinc-300 scale-95"
          >
            <Smile className="w-4 h-4" />
          </button>
        </div>
        <button
          type="submit"
          disabled={!inputText.trim()}
          className={`p-2 rounded-xl transition-all scale-95 cursor-pointer ${
            inputText.trim() ? 'bg-amber-500 text-black font-bold shadow-md' : 'bg-zinc-800 text-zinc-500 cursor-not-allowed'
          }`}
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
}
