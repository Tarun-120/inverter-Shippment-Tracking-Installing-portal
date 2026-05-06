'use client';
import { useState } from 'react';
import { X, Package, Zap, FileText, Factory, Loader2, CheckCircle2, AlertCircle, PlusCircle } from 'lucide-react';
import apiService from '../services/apiService';

export default function ProductCreateModal({ visible, onClose, onSuccess }) {
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [success, setSuccess] = useState(false);
    const [form, setForm] = useState({ model_number: '', capacity_kwh: '', description: '', manufacturer: '' });

    const handleClose = () => {
        setForm({ model_number: '', capacity_kwh: '', description: '', manufacturer: '' });
        setError(null);
        setSuccess(false);
        onClose();
    };

    const handleSubmit = async () => {
        if (!form.model_number || !form.capacity_kwh) {
            setError('Model number and capacity are required.');
            return;
        }
        setLoading(true);
        setError(null);
        try {
            await apiService.post('/master/product-models', {
                model_number: form.model_number,
                capacity_kwh: parseFloat(form.capacity_kwh),
                description: form.description || undefined,
                manufacturer: form.manufacturer || undefined,
            });
            setSuccess(true);
            setTimeout(() => onSuccess(), 1000);
        } catch (err) {
            setError(err.response?.data?.message || err.message || 'Failed to create product model.');
        } finally {
            setLoading(false);
        }
    };

    if (!visible) return null;

    return (
        <div
            className="fixed inset-0 z-[9999] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in"
            onClick={handleClose}
        >
            <div
                className="bg-white w-full max-w-md rounded-2xl shadow-2xl border border-slate-100 overflow-hidden"
                onClick={e => e.stopPropagation()}
            >
                {/* Header */}
                <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
                    <div>
                        <p className="text-sm font-bold text-slate-900">Add Product Model</p>
                        <p className="text-[10px] text-slate-400 font-medium mt-0.5">Product master registry</p>
                    </div>
                    <button
                        onClick={handleClose}
                        className="h-8 w-8 rounded-xl border border-slate-200 flex items-center justify-center text-slate-400 hover:bg-rose-50 hover:text-rose-500 hover:border-rose-200 transition-colors"
                    >
                        <X size={15} />
                    </button>
                </div>

                {/* Body */}
                <div className="p-5 space-y-4">
                    {error && (
                        <div className="flex items-start gap-2.5 bg-rose-50 border border-rose-100 rounded-xl px-4 py-3">
                            <AlertCircle size={15} className="text-rose-500 mt-0.5 shrink-0" />
                            <p className="text-rose-700 text-xs font-medium">{error}</p>
                        </div>
                    )}
                    {success && (
                        <div className="flex items-center gap-2.5 bg-emerald-50 border border-emerald-100 rounded-xl px-4 py-3">
                            <CheckCircle2 size={15} className="text-emerald-500 shrink-0" />
                            <p className="text-emerald-700 text-xs font-medium">Product model created successfully.</p>
                        </div>
                    )}

                    <Field label="Model Number" icon={Package} required>
                        <input
                            type="text"
                            className="w-full bg-slate-50 border border-slate-200 rounded-xl h-10 pl-10 pr-4 text-sm text-slate-900 font-medium placeholder:text-slate-400 focus:border-indigo-400 focus:bg-white focus:ring-2 focus:ring-indigo-500/10 transition-all outline-none"
                            placeholder="e.g. UESS-123-OS"
                            value={form.model_number}
                            onChange={e => setForm(p => ({ ...p, model_number: e.target.value }))}
                        />
                    </Field>

                    <Field label="Capacity (kWh)" icon={Zap} required>
                        <input
                            type="number"
                            className="w-full bg-slate-50 border border-slate-200 rounded-xl h-10 pl-10 pr-4 text-sm text-slate-900 font-medium placeholder:text-slate-400 focus:border-indigo-400 focus:bg-white focus:ring-2 focus:ring-indigo-500/10 transition-all outline-none"
                            placeholder="e.g. 233"
                            value={form.capacity_kwh}
                            onChange={e => setForm(p => ({ ...p, capacity_kwh: e.target.value }))}
                        />
                    </Field>

                    <Field label="Manufacturer" icon={Factory}>
                        <input
                            type="text"
                            className="w-full bg-slate-50 border border-slate-200 rounded-xl h-10 pl-10 pr-4 text-sm text-slate-900 font-medium placeholder:text-slate-400 focus:border-indigo-400 focus:bg-white focus:ring-2 focus:ring-indigo-500/10 transition-all outline-none"
                            placeholder="e.g. Acme Energy"
                            value={form.manufacturer}
                            onChange={e => setForm(p => ({ ...p, manufacturer: e.target.value }))}
                        />
                    </Field>

                    <Field label="Description" icon={FileText}>
                        <textarea
                            className="w-full bg-slate-50 border border-slate-200 rounded-xl pt-2.5 pl-10 pr-4 pb-3 text-sm text-slate-900 font-medium placeholder:text-slate-400 focus:border-indigo-400 focus:bg-white focus:ring-2 focus:ring-indigo-500/10 transition-all outline-none resize-none min-h-[72px]"
                            placeholder="Optional technical description..."
                            value={form.description}
                            onChange={e => setForm(p => ({ ...p, description: e.target.value }))}
                        />
                    </Field>

                    <div className="flex gap-3 pt-1 border-t border-slate-100">
                        <button
                            type="button"
                            onClick={handleClose}
                            className="flex-1 h-10 rounded-xl border border-slate-200 bg-white text-slate-600 text-xs font-semibold hover:bg-slate-50 transition-colors"
                        >
                            Cancel
                        </button>
                        <button
                            type="button"
                            onClick={handleSubmit}
                            disabled={loading || success}
                            className="flex-[2] h-10 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold flex items-center justify-center gap-2 transition-colors disabled:opacity-60 shadow-md shadow-indigo-600/20"
                        >
                            {loading ? <><Loader2 size={14} className="animate-spin" /> Saving...</> : <><PlusCircle size={14} /> Register Model</>}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}

function Field({ label, icon: Icon, required, children }) {
    return (
        <div>
            <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-1.5 block">
                {label}{required && <span className="text-rose-400 ml-0.5">*</span>}
            </label>
            <div className="relative">
                {Icon && <Icon size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-300 pointer-events-none" style={children?.type === 'textarea' ? { top: '14px', transform: 'none' } : {}} />}
                {children}
            </div>
        </div>
    );
}
