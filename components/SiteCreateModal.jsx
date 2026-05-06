'use client';
import { useEffect, useState } from 'react';
import { X, MapPin, Globe, Navigation, Loader2, CheckCircle2, AlertCircle, PlusCircle } from 'lucide-react';
import apiService from '../services/apiService';

export default function SiteCreateModal({ visible, onClose, onSuccess }) {
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [success, setSuccess] = useState(false);
    const [countries, setCountries] = useState([]);
    const [cities, setCities] = useState([]);
    const [refsLoading, setRefsLoading] = useState(true);
    const [form, setForm] = useState({ name: '', address: '', city_id: '', country_id: '', latitude: '', longitude: '' });

    useEffect(() => {
        if (visible) {
            setError(null);
            setSuccess(false);
            setForm({ name: '', address: '', city_id: '', country_id: '', latitude: '', longitude: '' });
            setCities([]);
            const fetch = async () => {
                try {
                    const r = await apiService.get('/master/countries?page=1&size=100');
                    setCountries(r.items || []);
                } finally { setRefsLoading(false); }
            };
            fetch();
        }
    }, [visible]);

    const fetchCities = async (countryId) => {
        setRefsLoading(true);
        try {
            const r = await apiService.get(`/master/cities?country_id=${countryId}&page=1&size=100`);
            setCities(r.items || []);
        } finally { setRefsLoading(false); }
    };

    const handleSubmit = async () => {
        if (!form.name || !form.city_id || !form.country_id) {
            setError('Name, city, and country are required.');
            return;
        }
        setLoading(true);
        setError(null);
        try {
            await apiService.post('/master/sites', {
                name: form.name,
                address: form.address || undefined,
                city_id: parseInt(form.city_id),
                country_id: parseInt(form.country_id),
                latitude: form.latitude ? parseFloat(form.latitude) : undefined,
                longitude: form.longitude ? parseFloat(form.longitude) : undefined,
            });
            setSuccess(true);
            setTimeout(() => onSuccess(), 1000);
        } catch (err) {
            setError(err.response?.data?.message || err.message || 'Failed to create site.');
        } finally { setLoading(false); }
    };

    if (!visible) return null;

    return (
        <div
            className="fixed inset-0 z-[9999] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in"
            onClick={onClose}
        >
            <div
                className="bg-white w-full max-w-md rounded-2xl shadow-2xl border border-slate-100 overflow-hidden max-h-[90vh] flex flex-col"
                onClick={e => e.stopPropagation()}
            >
                {/* Header */}
                <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 shrink-0">
                    <div>
                        <p className="text-sm font-bold text-slate-900">Add Installation Site</p>
                        <p className="text-[10px] text-slate-400 font-medium mt-0.5">Site location registry</p>
                    </div>
                    <button
                        onClick={onClose}
                        className="h-8 w-8 rounded-xl border border-slate-200 flex items-center justify-center text-slate-400 hover:bg-rose-50 hover:text-rose-500 hover:border-rose-200 transition-colors"
                    >
                        <X size={15} />
                    </button>
                </div>

                {/* Body */}
                <div className="p-5 space-y-4 overflow-y-auto no-scrollbar">
                    {error && (
                        <div className="flex items-start gap-2.5 bg-rose-50 border border-rose-100 rounded-xl px-4 py-3">
                            <AlertCircle size={15} className="text-rose-500 mt-0.5 shrink-0" />
                            <p className="text-rose-700 text-xs font-medium">{error}</p>
                        </div>
                    )}
                    {success && (
                        <div className="flex items-center gap-2.5 bg-emerald-50 border border-emerald-100 rounded-xl px-4 py-3">
                            <CheckCircle2 size={15} className="text-emerald-500 shrink-0" />
                            <p className="text-emerald-700 text-xs font-medium">Site created successfully.</p>
                        </div>
                    )}

                    <div>
                        <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-1.5 block">Site Name <span className="text-rose-400">*</span></label>
                        <div className="relative">
                            <MapPin size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-300 pointer-events-none" />
                            <input
                                type="text"
                                className="w-full bg-slate-50 border border-slate-200 rounded-xl h-10 pl-10 pr-4 text-sm text-slate-900 font-medium placeholder:text-slate-400 focus:border-indigo-400 focus:bg-white focus:ring-2 focus:ring-indigo-500/10 transition-all outline-none"
                                placeholder="e.g. Mombasa Energy Hub"
                                value={form.name}
                                onChange={e => setForm(p => ({ ...p, name: e.target.value }))}
                            />
                        </div>
                    </div>

                    <div>
                        <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-1.5 block">Address</label>
                        <textarea
                            className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3 px-4 text-sm text-slate-900 font-medium placeholder:text-slate-400 focus:border-indigo-400 focus:bg-white focus:ring-2 focus:ring-indigo-500/10 transition-all outline-none resize-none min-h-[72px]"
                            placeholder="Full installation address..."
                            value={form.address}
                            onChange={e => setForm(p => ({ ...p, address: e.target.value }))}
                        />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-1.5 block">Country <span className="text-rose-400">*</span></label>
                            <div className="relative">
                                <Globe size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-300 pointer-events-none z-10" />
                                <select
                                    className="w-full bg-slate-50 border border-slate-200 rounded-xl h-10 pl-10 pr-4 text-sm text-slate-900 font-medium focus:border-indigo-400 focus:ring-2 focus:ring-indigo-500/10 transition-all outline-none appearance-none cursor-pointer"
                                    value={form.country_id}
                                    onChange={e => { setForm(p => ({ ...p, country_id: e.target.value, city_id: '' })); fetchCities(e.target.value); }}
                                    disabled={refsLoading}
                                >
                                    <option value="">Select</option>
                                    {countries.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                                </select>
                            </div>
                        </div>
                        <div>
                            <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-1.5 block">City <span className="text-rose-400">*</span></label>
                            <div className="relative">
                                <MapPin size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-300 pointer-events-none z-10" />
                                <select
                                    className="w-full bg-slate-50 border border-slate-200 rounded-xl h-10 pl-10 pr-4 text-sm text-slate-900 font-medium focus:border-indigo-400 focus:ring-2 focus:ring-indigo-500/10 transition-all outline-none appearance-none cursor-pointer disabled:opacity-50"
                                    value={form.city_id}
                                    onChange={e => setForm(p => ({ ...p, city_id: e.target.value }))}
                                    disabled={refsLoading || cities.length === 0}
                                >
                                    <option value="">Select</option>
                                    {cities.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                                </select>
                            </div>
                        </div>
                    </div>

                    {/* Coordinates */}
                    <div className="bg-slate-50 rounded-xl border border-slate-100 p-4">
                        <div className="flex items-center gap-2 mb-3">
                            <Navigation size={13} className="text-indigo-500" />
                            <p className="text-xs font-semibold text-slate-600">Coordinates <span className="text-slate-400 font-normal">(optional)</span></p>
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                            <div>
                                <label className="text-[9px] font-semibold text-slate-400 uppercase tracking-wider mb-1 block">Latitude</label>
                                <input
                                    type="number"
                                    step="any"
                                    className="w-full bg-white border border-slate-200 rounded-xl h-9 px-3 text-sm text-slate-900 font-medium placeholder:text-slate-400 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-500/10 transition-all outline-none"
                                    placeholder="0.000000"
                                    value={form.latitude}
                                    onChange={e => setForm(p => ({ ...p, latitude: e.target.value }))}
                                />
                            </div>
                            <div>
                                <label className="text-[9px] font-semibold text-slate-400 uppercase tracking-wider mb-1 block">Longitude</label>
                                <input
                                    type="number"
                                    step="any"
                                    className="w-full bg-white border border-slate-200 rounded-xl h-9 px-3 text-sm text-slate-900 font-medium placeholder:text-slate-400 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-500/10 transition-all outline-none"
                                    placeholder="0.000000"
                                    value={form.longitude}
                                    onChange={e => setForm(p => ({ ...p, longitude: e.target.value }))}
                                />
                            </div>
                        </div>
                    </div>

                    <div className="flex gap-3 pt-1 border-t border-slate-100">
                        <button type="button" onClick={onClose} className="flex-1 h-10 rounded-xl border border-slate-200 bg-white text-slate-600 text-xs font-semibold hover:bg-slate-50 transition-colors">
                            Cancel
                        </button>
                        <button
                            type="button"
                            onClick={handleSubmit}
                            disabled={loading || success}
                            className="flex-[2] h-10 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold flex items-center justify-center gap-2 transition-colors disabled:opacity-60 shadow-md shadow-indigo-600/20"
                        >
                            {loading ? <><Loader2 size={14} className="animate-spin" /> Saving...</> : <><PlusCircle size={14} /> Add Site</>}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
