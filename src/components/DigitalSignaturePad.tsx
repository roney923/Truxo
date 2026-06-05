/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useRef, useState, useEffect } from 'react';
import { Pencil, Trash2, CheckCircle2 } from 'lucide-react';

interface DigitalSignaturePadProps {
  onSaveSignature: (dataUrl: string) => void;
  savedSignatureUrl?: string;
}

export default function DigitalSignaturePad({ onSaveSignature, savedSignatureUrl }: DigitalSignaturePadProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [hasSigned, setHasSigned] = useState(!!savedSignatureUrl);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Line drawing setup
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#000000'; // Black professional ink
  }, []);

  const getCoordinates = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();

    if ('touches' in e) {
      if (e.touches.length === 0) return { x: 0, y: 0 };
      return {
        x: e.touches[0].clientX - rect.left,
        y: e.touches[0].clientY - rect.top
      };
    } else {
      return {
        x: e.clientX - rect.left,
        y: e.clientY - rect.top
      };
    }
  };

  const startDrawing = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { x, y } = getCoordinates(e);
    ctx.beginPath();
    ctx.moveTo(x, y);
    setIsDrawing(true);
  };

  const draw = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    e.preventDefault();
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { x, y } = getCoordinates(e);
    ctx.lineTo(x, y);
    ctx.stroke();
    setHasSigned(true);
  };

  const stopDrawing = () => {
    setIsDrawing(false);
  };

  const clearPad = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setHasSigned(false);
    onSaveSignature('');
  };

  const confirmSignature = () => {
    const canvas = canvasRef.current;
    if (!canvas || !hasSigned) return;
    const dataUrl = canvas.toDataURL('image/png');
    onSaveSignature(dataUrl);
  };

  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4">
      <div className="flex justify-between items-center mb-2">
        <label className="text-zinc-300 text-xs font-semibold flex items-center gap-1.5 uppercase tracking-wide">
          <Pencil className="w-3.5 h-3.5 text-amber-500" /> Consignee Digital Signature
        </label>
        {hasSigned && !savedSignatureUrl && (
          <span className="text-[10px] bg-green-500/10 border border-green-500/20 text-green-400 px-2 py-0.5 rounded-full inline-flex items-center gap-1">
            <CheckCircle2 className="w-2.5 h-2.5" /> Sign captured
          </span>
        )}
      </div>

      <div className="relative border border-dashed border-zinc-700 bg-white rounded-lg overflow-hidden h-[130px]">
        {savedSignatureUrl ? (
          <div className="w-full h-full flex items-center justify-center p-2 bg-zinc-50">
            <img src={savedSignatureUrl} alt="Saved Signature" className="max-h-full object-contain" referrerPolicy="no-referrer" />
          </div>
        ) : (
          <canvas
            ref={canvasRef}
            width={380}
            height={130}
            className="w-full h-full block cursor-crosshair"
            onMouseDown={startDrawing}
            onMouseMove={draw}
            onMouseUp={stopDrawing}
            onMouseLeave={stopDrawing}
            onTouchStart={startDrawing}
            onTouchMove={draw}
            onTouchEnd={stopDrawing}
          />
        )}
      </div>

      {!savedSignatureUrl && (
        <div className="flex gap-2 justify-end mt-2.5">
          <button
            type="button"
            onClick={clearPad}
            className="bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-zinc-300 hover:text-white px-3 py-1 text-xs font-medium rounded-lg transition-colors flex items-center gap-1"
          >
            <Trash2 className="w-3 h-3" /> Clear
          </button>
          <button
            type="button"
            onClick={confirmSignature}
            disabled={!hasSigned}
            className={`px-3 py-1 text-xs font-semibold rounded-lg transition-colors flex items-center gap-1 ${
              hasSigned
                ? 'bg-amber-500 hover:bg-amber-600 text-black shadow-md'
                : 'bg-zinc-800 border border-zinc-700 text-zinc-500 cursor-not-allowed'
            }`}
          >
            Confirm Signature
          </button>
        </div>
      )}
    </div>
  );
}
