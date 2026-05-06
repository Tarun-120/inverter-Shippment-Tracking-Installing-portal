'use client';
import { useEffect, useState } from 'react';
import { X, Truck, Globe, MapPin, Hash, Package, FileText, Calendar, Loader2, CheckCircle2, AlertCircle, ChevronDown, PlusCircle } from 'lucide-react';
import apiService from '../services/apiService';

function SelectField({ label, value, options, onSelect, placeholder, loading, icon: Icon }) {
    const [open, setOpen] = useState(false);
    const selected = options.find(o => o.id === value);
    return (
        <div className="relative">
            <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-1.5 block">{label}</label>
            <button
                type="button"
                onClick={() => setOpen(v => !v)}
                disabled={loading}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl h-10 pl-10 pr-4 flex items-center justify-between text-left hover:border-indigo-300 transition-all outline-none"
            >
                {Icon && <Icon size={14} className="absolute left-3.5 text-slate-300 pointer-events-none" />}
                <span className={`text-sm font-medium ${selected ? 'text-slate-900' : 'text-slate-400'}`}>
                    {loading ? 'Loading...' : selected ? selected.name : placeholder}
                </span>
                <ChevronDown size={14} className={`text-slate-400 transition-transform shrink-0 ${open ? 'rotate-180' : ''}`} />
            </button>
            {open && !loading && (
                <div className="absolute z-[100] mt-1 w-full bg-white border border-slate-100 rounded-xl shadow-xl overflow-hidden animate-fade-in">
                    <div className="max-h-44 overflow-y-auto no-scrollbar">
                        {options.length === 0 ? (
                            <p className="px-4 py-3 text-xs text-slate-400 italic">No options available</p>
                        ) : options.map(opt => (
                            <button
                                key={opt.id}
                                type="button"
                                onClick={() => { onSelect(opt.id); setOpen(false); }}
                                className={`w-full text-left px-4 py-2.5 text-sm border-b border-slate-50 last:border-0 transition-colors flex items-center justify-between ${value === opt.id ? 'bg-indigo-50 text-indigo-700 font-semibold' : 'text-slate-700 hover:bg-slate-50'}`}
                            >
                                {opt.name}
                                {value === opt.id && <CheckCircle2 size={13} className="text-indigo-500 shrink-0" />}
                            </button>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}

export default function CreateShipmentModal({ visible, onClose, onSuccess }) {
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [success, setSuccess] = useState(false);
    const [countries, setCountries] = useState([]);
    const [refsLoading, setRefsLoading] = useState(true);
    const [form, setForm] = useState({
        shipment_code: '',
        origin_country_id: '',
        destination_country_id: '',
        expected_quantity: '',
        expected_arrival_date: '',
        notes: '',
    });

    useEffect(() => {
        if (visible) {
            setError(null);
            setSuccess(false);
            setForm({ shipment_code: '', origin_country_id: '', destination_country_id: '', expected_quantity: '', expected_arrival_date: '', notes: '' });
            const fetch = async () => {
                try {
                    const r = await apiService.get('/master/countries?page=1&size=100');
                    setCountries(r.items || []);
                } finally { setRefsLoading(false); }
            };
            fetch();
        }
    }, [visible]);

    const handleSubmit = async () => {
        if (!form.shipment_code || !form.origin_country_id || !form.destination_country_id) {
            setError('Shipment code, origin, and destination are required.');
            return;
        }
        setLoading(true);
        setError(null);
        try {
            await apiService.post('/shipments/', {
                shipment_code: form.shipment_code,
                origin_country_id: parseInt(form.origin_country_id),
                destination_country_id: parseInt(form.destination_country_id),
                expected_quantity: form.expected_quantity ? parseInt(form.expected_quantity) : undefined,
                expected_arrival_date: form.expected_arrival_date || undefined,
                notes: form.notes || undefined,
            });
            setSuccess(true);
            setTimeout(() => onSuccess(), 1000);
        } catch (err) {
            setError(err.response?.data?.message || err.message || 'Failed to create shipment.');
        } finally { setLoading(false); }
    };

    if (!visible) return null;

    return (
        <div
            className="fixed inset-0 z-[9999] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in"
            onClick={onClose}
        >
            <div
                className="bg-white w-full max-w-md rounded-2xl shadow-2xl border border-slate-100 flex flex-col max-h-[90vh] overflow-hidden"
                onClick={e => e.stopPropagation()}
            >
                {/* Header */}
                <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 shrink-0">
                    <div className="flex items-center gap-3">
                        <div className="w-9 h-9 bg-indigo-600 rounded-xl flex items-center justify-center shadow-md shadow-indigo-600/25 shrink-0">
                            <Truck size={16} className="text-white" />
                        </div>
                        <div>
                            <p className="text-sm font-bold text-slate-900">New Shipment</p>
                            <p className="text-[10px] text-slate-400 font-medium">Create a shipment manifest</p>
                        </div>
                    </div>
                    <button
                        onClick={onClose}
                        className="h-8 w-8 rounded-xl border border-slate-200 flex items-center justify-center text-slate-400 hover:bg-rose-50 hover:text-rose-500 hover:border-rose-200 transition-colors"
                    >
                        <X size={15} />
                    </button>
                </div>

                {/* Body */}
                <div className="overflow-y-auto no-scrollbar p-5 space-y-4">
                    {error && (
                        <div className="flex items-start gap-2.5 bg-rose-50 border border-rose-100 rounded-xl px-4 py-3">
                            <AlertCircle size={15} className="text-rose-500 mt-0.5 shrink-0" />
                            <p className="text-rose-700 text-xs font-medium">{error}</p>
                        </div>
                    )}
                    {success && (
                        <div className="flex items-center gap-2.5 bg-emerald-50 border border-emerald-100 rounded-xl px-4 py-3">
                            <CheckCircle2 size={15} className="text-emerald-500 shrink-0" />
                            <p className="text-emerald-700 text-xs font-medium">Shipment created successfully.</p>
                        </div>
                    )}

                    {/* Shipment code */}
                    <div>
                        <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-1.5 block">
                            Shipment Code <span className="text-rose-400">*</span>
                        </label>
                        <div className="relative">
                            <Hash size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-300 pointer-events-none" />
                            <input
                                type="text"
                                className="w-full bg-slate-50 border border-slate-200 rounded-xl h-10 pl-10 pr-4 text-sm text-slate-900 font-medium placeholder:text-slate-400 focus:border-indigo-400 focus:bg-white focus:ring-2 focus:ring-indigo-500/10 transition-all outline-none"
                                placeholder="e.g. SHP-4JWC6-0023"
                                value={form.shipment_code}
                                onChange={e => setForm(p => ({ ...p, shipment_code: e.target.value }))}
                            />
                        </div>
                    </div>

                    {/* Routing */}
                    <div className="bg-slate-50 rounded-xl border border-slate-100 p-4 space-y-3">
                        <div className="flex items-center gap-2 mb-1">
                            <Globe size={13} className="text-indigo-500" />
                            <p className="text-xs font-semibold text-slate-600">Route</p>
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                            <SelectField
                                label={<span>Origin <span className="text-rose-400">*</span></span>}
                                placeholder="Select origin"
                                value={form.origin_country_id}
                                options={countries}
                                loading={refsLoading}
                                icon={Package}
                                onSelect={v => setForm(p => ({ ...p, origin_country_id: v }))}
                            />
                            <SelectField
                                label={<span>Destination <span className="text-rose-400">*</span></span>}
                                placeholder="Select destination"
                                value={form.destination_country_id}
                                options={countries}
                                loading={refsLoading}
                                icon={MapPin}
                                onSelect={v => setForm(p => ({ ...p, destination_country_id: v }))}
                            />
                        </div>
                    </div>

                    {/* Qty + Date */}
                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-1.5 block">Expected Qty</label>
                            <div className="relative">
                                <Package size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-300 pointer-events-none" />
                                <input
                                    type="number"
                                    className="w-full bg-slate-50 border border-slate-200 rounded-xl h-10 pl-10 pr-4 text-sm text-slate-900 font-medium placeholder:text-slate-400 focus:border-indigo-400 focus:bg-white focus:ring-2 focus:ring-indigo-500/10 transition-all outline-none"
                                    placeholder="0"
                                    value={form.expected_quantity}
                                    onChange={e => setForm(p => ({ ...p, expected_quantity: e.target.value }))}
                                />
                            </div>
                        </div>
                        <div>
                            <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-1.5 block">ETA Date</label>
                            <div className="relative">
                                <Calendar size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-300 pointer-events-none" />
                                <input
                                    type="date"
                                    className="w-full bg-slate-50 border border-slate-200 rounded-xl h-10 pl-10 pr-4 text-sm text-slate-900 font-medium focus:border-indigo-400 focus:bg-white focus:ring-2 focus:ring-indigo-500/10 transition-all outline-none"
                                    value={form.expected_arrival_date}
                                    onChange={e => setForm(p => ({ ...p, expected_arrival_date: e.target.value }))}
                                />
                            </div>
                        </div>
                    </div>

                    {/* Notes */}
                    <div>
                        <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-1.5 block">Notes</label>
                        <div className="relative">
                            <FileText size={14} className="absolute left-3.5 top-3 text-slate-300 pointer-events-none" />
                            <textarea
                                className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3 pl-10 pr-4 text-sm text-slate-900 font-medium placeholder:text-slate-400 focus:border-indigo-400 focus:bg-white focus:ring-2 focus:ring-indigo-500/10 transition-all outline-none resize-none min-h-[72px]"
                                placeholder="Optional shipment notes..."
                                value={form.notes}
                                onChange={e => setForm(p => ({ ...p, notes: e.target.value }))}
                            />
                        </div>
                    </div>
                </div>

                {/* Footer */}
                <div className="flex gap-3 px-5 py-4 border-t border-slate-100 shrink-0">
                    <button
                        type="button"
                        onClick={onClose}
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
                        {loading
                            ? <><Loader2 size={14} className="animate-spin" /> Creating...</>
                            : <><PlusCircle size={14} /> Create Shipment</>
                        }
                    </button>
                </div>
            </div>
        </div>
    );
}
