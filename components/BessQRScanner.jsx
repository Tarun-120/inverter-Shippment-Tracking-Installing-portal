'use client';
import { Camera, X, RefreshCw, Type } from 'lucide-react';
import { useState } from 'react';

export default function BessQRScanner({ onScan, onCancel }) {
    const [manualSerial, setManualSerial] = useState('');

    const handleManualSubmit = () => {
        if (!manualSerial.trim()) return;
        onScan({
            existing_qr_code_url: '',
            serial_number: manualSerial.trim()
        });
    };

    return (
        <div className="fixed inset-0 z-[100] bg-slate-900/90 backdrop-blur-xl flex flex-col items-center justify-center p-6 animate-fade-in">
            {/* Header */}
            <div className="w-full max-w-md flex justify-between items-center mb-10">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center shadow-lg shadow-indigo-600/20">
                        <Camera size={20} className="text-white" />
                    </div>
                    <div>
                        <p className="text-white font-black text-lg tracking-tight">Asset Scanner</p>
                        <p className="text-slate-400 text-[10px] font-black uppercase tracking-widest">Web Protocol • Secure Sync</p>
                    </div>
                </div>
                <button 
                    onClick={onCancel}
                    className="w-10 h-10 bg-white/10 hover:bg-white/20 rounded-xl flex items-center justify-center text-white transition-colors"
                >
                    <X size={20} />
                </button>
            </div>

            {/* Scanner Viewport Placeholder */}
            <div className="relative group">
                <div className="w-72 h-72 border-2 border-indigo-500/50 rounded-[3rem] relative overflow-hidden flex flex-col items-center justify-center bg-slate-800/50 shadow-2xl">
                    <div className="absolute inset-0 bg-gradient-to-b from-transparent via-indigo-500/10 to-transparent animate-scan-slow pointer-events-none" />
                    
                    <div className="text-center p-8 space-y-4">
                        <RefreshCw size={32} className="text-indigo-400 mx-auto animate-spin-slow opacity-50" />
                        <p className="text-slate-300 text-[10px] font-black uppercase tracking-[3px] leading-relaxed">
                            Initializing Web Camera Node...
                        </p>
                    </div>

                    {/* Corner Decorators */}
                    <div className="absolute top-6 left-6 w-8 h-8 border-t-2 border-l-2 border-indigo-500 rounded-tl-xl" />
                    <div className="absolute top-6 right-6 w-8 h-8 border-t-2 border-r-2 border-indigo-500 rounded-tr-xl" />
                    <div className="absolute bottom-6 left-6 w-8 h-8 border-b-2 border-l-2 border-indigo-500 rounded-bl-xl" />
                    <div className="absolute bottom-6 right-6 w-8 h-8 border-b-2 border-r-2 border-indigo-500 rounded-br-xl" />
                </div>
            </div>

            <p className="text-slate-400 text-[10px] font-medium mt-10 mb-8 max-w-xs text-center leading-relaxed">
                Center the physical QR code within the frame for automatic detection. Best performance on Chrome/Edge.
            </p>

            {/* Manual Entry Fallback */}
            <div className="w-full max-w-md bg-white p-2 rounded-2xl shadow-2xl flex items-center gap-2">
                <div className="w-10 h-10 bg-slate-50 border border-slate-100 rounded-xl flex items-center justify-center">
                    <Type size={18} className="text-slate-400" />
                </div>
                <input 
                    type="text"
                    placeholder="Enter Serial Number manually..."
                    value={manualSerial}
                    onChange={(e) => setManualSerial(e.target.value)}
                    className="flex-1 bg-transparent border-none outline-none text-slate-900 text-sm font-bold placeholder:text-slate-300 px-2"
                />
                <button 
                    onClick={handleManualSubmit}
                    disabled={!manualSerial.trim()}
                    className="bg-indigo-600 disabled:bg-slate-200 text-white px-6 py-2.5 rounded-xl font-black text-[10px] uppercase tracking-widest transition-all active:scale-95 shadow-lg shadow-indigo-600/20"
                >
                    Identify
                </button>
            </div>

            <button 
                onClick={onCancel}
                className="mt-12 text-slate-500 hover:text-white font-black text-[10px] uppercase tracking-[4px] transition-colors"
            >
                Terminate Session
            </button>

            <style jsx>{`
                @keyframes fade-in { from { opacity: 0; } to { opacity: 1; } }
                .animate-fade-in { animation: fade-in 0.3s ease-out; }
            `}</style>
        </div>
    );
}
