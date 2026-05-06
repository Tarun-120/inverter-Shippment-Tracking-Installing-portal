'use client';
import { useState } from 'react';
import { X, ChevronLeft, ChevronRight, Scan, Edit3, Plus } from 'lucide-react';
import BessManualForm from './BessManualForm';
import BessQRScanner from './BessQRScanner';

export default function BessCreateModal({ visible, onClose, onSuccess }) {
    const [mode, setMode] = useState('selection');

    const handleClose = () => {
        setMode('selection');
        onClose();
    };

    const handleBack = () => {
        if (mode === 'selection') handleClose();
        else setMode('selection');
    };

    if (!visible) return null;

    const title = mode === 'manual' ? 'Manual Entry' : mode === 'scan' ? 'QR Scanner' : 'Add Unit';

    return (
        <div
            className="fixed inset-0 z-[9999] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in"
            onClick={handleClose}
        >
            {/* Modal — stop click propagation so it doesn't close when clicking inside */}
            <div
                className="relative bg-white w-full max-w-md rounded-2xl shadow-2xl overflow-hidden flex flex-col border border-slate-100"
                onClick={e => e.stopPropagation()}
            >

                {/* Header */}
                <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
                    <div className="flex items-center gap-2.5">
                        {mode !== 'selection' && (
                            <button
                                onClick={handleBack}
                                className="h-7 w-7 rounded-lg border border-slate-200 flex items-center justify-center text-slate-400 hover:bg-slate-50 hover:text-slate-700 transition-colors"
                            >
                                <ChevronLeft size={14} />
                            </button>
                        )}
                        <div>
                            <p className="text-sm font-bold text-slate-900">{title}</p>
                            <p className="text-[10px] text-slate-400 font-medium">BESS fleet management</p>
                        </div>
                    </div>
                    <button
                        onClick={handleClose}
                        className="h-8 w-8 rounded-xl border border-slate-200 flex items-center justify-center text-slate-400 hover:bg-rose-50 hover:text-rose-500 hover:border-rose-200 transition-colors"
                    >
                        <X size={15} />
                    </button>
                </div>

                {/* Body */}
                <div className="overflow-y-auto max-h-[80vh]">

                    {/* Selection view */}
                    {mode === 'selection' && (
                        <div className="p-5 animate-fade-in">
                            {/* Hero row */}
                            <div className="flex items-center gap-3 mb-5 pb-5 border-b border-slate-50">
                                <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center shadow-md shadow-indigo-600/25 shrink-0">
                                    <Plus size={20} className="text-white" />
                                </div>
                                <div>
                                    <h2 className="text-base font-bold text-slate-900 leading-tight">Register New BESS</h2>
                                    <p className="text-xs text-slate-400 mt-0.5">Initialize a new unit into the asset registry</p>
                                </div>
                            </div>

                            {/* Options */}
                            <div className="space-y-2.5">
                                <OptionButton
                                    onClick={() => setMode('manual')}
                                    icon={<Edit3 size={18} />}
                                    iconBg="bg-indigo-50"
                                    iconColor="text-indigo-600"
                                    hoverBorder="hover:border-indigo-200"
                                    hoverIconBg="group-hover:bg-indigo-600"
                                    title="Manual Data Entry"
                                    description="Direct input of serial numbers, localization, and certificates."
                                />
                                <OptionButton
                                    onClick={() => setMode('scan')}
                                    icon={<Scan size={18} />}
                                    iconBg="bg-emerald-50"
                                    iconColor="text-emerald-600"
                                    hoverBorder="hover:border-emerald-200"
                                    hoverIconBg="group-hover:bg-emerald-600"
                                    title="Hardware QR Scanner"
                                    description="Automated identification via high-speed optical scanning."
                                />
                            </div>
                        </div>
                    )}

                    {/* Manual form */}
                    {mode === 'manual' && (
                        <div className="animate-fade-in">
                            <BessManualForm
                                onSuccess={() => { setMode('selection'); onSuccess(); }}
                                onCancel={handleBack}
                            />
                        </div>
                    )}

                    {/* QR scanner */}
                    {mode === 'scan' && (
                        <BessQRScanner
                            onScan={() => setMode('manual')}
                            onCancel={handleBack}
                        />
                    )}
                </div>
            </div>
        </div>
    );
}

function OptionButton({ onClick, icon, iconBg, iconColor, hoverBorder, hoverIconBg, title, description }) {
    return (
        <button
            onClick={onClick}
            className={`group w-full flex items-center gap-4 bg-white border border-slate-100 p-4 rounded-xl text-left ${hoverBorder} hover:shadow-md transition-all duration-200`}
        >
            <div className={`w-10 h-10 ${iconBg} rounded-xl flex items-center justify-center shrink-0 ${hoverIconBg} transition-colors`}>
                <span className={`${iconColor} group-hover:text-white transition-colors`}>{icon}</span>
            </div>
            <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-slate-800 leading-tight">{title}</p>
                <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">{description}</p>
            </div>
            <ChevronRight size={16} className="text-slate-300 group-hover:text-slate-500 shrink-0 transition-colors" />
        </button>
    );
}
