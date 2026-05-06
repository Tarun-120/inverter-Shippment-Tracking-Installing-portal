'use client';
import { useEffect, useState } from 'react';
import { X, User, Briefcase, Globe, MapPin, Hash, Shield, Loader2, CheckCircle2, AlertCircle, ChevronDown, Search, PlusCircle, Minus, Plus } from 'lucide-react';
import apiService from '../services/apiService';

function SelectField({ label, value, options, onSelect, placeholder, loading, icon: Icon }) {
    const [open, setOpen] = useState(false);
    const [query, setQuery] = useState('');
    const selected = options.find(o => o.id === value);
    const filtered = options.filter(o => (o.name || '').toLowerCase().includes(query.toLowerCase()));

    return (
        <div className="relative">
            <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-1.5 block">{label}</label>
            <button
                type="button"
                disabled={loading}
                onClick={() => { setOpen(v => !v); setQuery(''); }}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl h-10 pl-10 pr-4 flex items-center justify-between text-left hover:border-indigo-300 transition-all outline-none"
            >
                {Icon && <Icon size={14} className="absolute left-3.5 text-slate-300 pointer-events-none" />}
                <span className={`text-sm font-medium truncate ${selected ? 'text-slate-900' : 'text-slate-400'}`}>
                    {loading ? 'Loading...' : selected ? selected.name : placeholder}
                </span>
                <ChevronDown size={14} className={`text-slate-400 shrink-0 ml-2 transition-transform ${open ? 'rotate-180' : ''}`} />
            </button>

            {open && !loading && (
                <div
                    className="fixed inset-0 z-[10000] flex items-center justify-center p-4 bg-black/20"
                    onClick={() => setOpen(false)}
                >
                    <div
                        className="bg-white border border-slate-100 rounded-2xl shadow-2xl w-full max-w-xs flex flex-col overflow-hidden"
                        onClick={e => e.stopPropagation()}
                    >
                        <div className="p-3 border-b border-slate-100">
                            <div className="relative">
                                <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                                <input
                                    autoFocus
                                    className="w-full bg-slate-50 border border-slate-200 rounded-xl h-9 pl-9 pr-3 text-xs text-slate-900 font-medium outline-none focus:border-indigo-400 transition-all"
                                    placeholder="Search..."
                                    value={query}
                                    onChange={e => setQuery(e.target.value)}
                                />
                            </div>
                        </div>
                        <div className="max-h-48 overflow-y-auto no-scrollbar">
                            {filtered.length === 0 ? (
                                <p className="px-4 py-3 text-xs text-slate-400 italic text-center">No options found</p>
                            ) : filtered.map(opt => (
                                <button
                                    key={opt.id}
                                    type="button"
                                    onClick={() => { onSelect(opt.id); setOpen(false); }}
                                    className={`w-full text-left px-4 py-2.5 text-sm flex items-center justify-between border-b border-slate-50 last:border-0 transition-colors ${value === opt.id ? 'bg-indigo-50 text-indigo-700 font-semibold' : 'text-slate-700 hover:bg-slate-50'}`}
                                >
                                    {opt.name}
                                    {value === opt.id && <CheckCircle2 size={13} className="text-indigo-500 shrink-0" />}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

export default function EngineerCreateModal({ visible, onClose, onSuccess }) {
    const [loading, setLoading] = useState(false);
    const [refsLoading, setRefsLoading] = useState(false);
    const [error, setError] = useState(null);
    const [success, setSuccess] = useState(false);
    const [countries, setCountries] = useState([]);
    const [cities, setCities] = useState([]);
    const [users, setUsers] = useState([]);
    const [usersLoading, setUsersLoading] = useState(false);
    const [selectedCountry, setSelectedCountry] = useState(null);
    const [form, setForm] = useState({
        user_id: '', employee_code: '', specialization: 'GENERAL',
        city_id: null, country_id: null, is_available: true, max_concurrent_assignments: 2,
    });

    useEffect(() => {
        if (visible) {
            setError(null);
            setSuccess(false);
            setForm({ user_id: '', employee_code: '', specialization: 'GENERAL', city_id: null, country_id: null, is_available: true, max_concurrent_assignments: 2 });
            setSelectedCountry(null);
            setCities([]);
            fetchUsers();
            fetchCountries();
        }
    }, [visible]);

    const fetchUsers = async () => {
        setUsersLoading(true);
        try {
            const r = await apiService.get('/engineers/candidate-users?unassigned_only=true&page=1&size=50&q=');
            setUsers((r.items || []).map(u => ({ id: u.id, name: u.full_name || u.email })));
        } finally { setUsersLoading(false); }
    };

    const fetchCountries = async () => {
        setRefsLoading(true);
        try {
            const r = await apiService.get('/master/countries?page=1&size=50');
            setCountries(r.items || []);
        } finally { setRefsLoading(false); }
    };

    const fetchCities = async (countryId) => {
        setRefsLoading(true);
        try {
            const r = await apiService.get(`/master/cities?country_id=${countryId}&page=1&size=50`);
            setCities(r.items || []);
        } finally { setRefsLoading(false); }
    };

    const handleCountrySelect = (id) => {
        setSelectedCountry(id);
        setForm(p => ({ ...p, country_id: id, city_id: null }));
        fetchCities(id);
    };

    const handleSubmit = async () => {
        if (!form.user_id || !form.employee_code || !form.city_id || !form.country_id) {
            setError('User, employee code, city, and country are required.');
            return;
        }
        setLoading(true);
        setError(null);
        try {
            await apiService.post('/engineers', {
                user_id: parseInt(form.user_id),
                employee_code: form.employee_code,
                specialization: form.specialization,
                city_id: parseInt(form.city_id),
                country_id: parseInt(form.country_id),
                is_available: form.is_available,
                max_concurrent_assignments: form.max_concurrent_assignments,
                certifications: {},
            });
            setSuccess(true);
            setTimeout(() => onSuccess(), 1000);
        } catch (err) {
            const detail = err.response?.data?.detail;
            if (typeof detail === 'string' && detail.includes('engineers_user_id_key')) {
                setError('This user is already registered as an engineer.');
            } else {
                setError(typeof detail === 'string' ? detail : 'Failed to create engineer.');
            }
        } finally { setLoading(false); }
    };

    if (!visible) return null;

    const SPECIALIZATIONS = [
        { id: 'GENERAL',        name: 'General Support'      },
        { id: 'DC_ELECTRICAL',  name: 'DC Electrical'        },
        { id: 'AC_ELECTRICAL',  name: 'AC Electrical'        },
        { id: 'CIVIL',          name: 'Civil Engineering'    },
        { id: 'COMMISSIONING',  name: 'System Commissioning' },
    ];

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
                            <User size={16} className="text-white" />
                        </div>
                        <div>
                            <p className="text-sm font-bold text-slate-900">Add Engineer</p>
                            <p className="text-[10px] text-slate-400 font-medium">Register a new field engineer</p>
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
                            <p className="text-emerald-700 text-xs font-medium">Engineer registered successfully.</p>
                        </div>
                    )}

                    {/* User link */}
                    <SelectField
                        label={<>User Account <span className="text-rose-400">*</span></>}
                        placeholder="Link user to engineer"
                        value={form.user_id}
                        options={users}
                        loading={usersLoading}
                        icon={User}
                        onSelect={id => setForm(p => ({ ...p, user_id: id }))}
                    />

                    {/* Employee code + Specialization */}
                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-1.5 block">
                                Employee ID <span className="text-rose-400">*</span>
                            </label>
                            <div className="relative">
                                <Hash size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-300 pointer-events-none" />
                                <input
                                    type="text"
                                    className="w-full bg-slate-50 border border-slate-200 rounded-xl h-10 pl-10 pr-4 text-sm text-slate-900 font-medium placeholder:text-slate-400 focus:border-indigo-400 focus:bg-white focus:ring-2 focus:ring-indigo-500/10 transition-all outline-none"
                                    placeholder="e.g. ENG-001"
                                    value={form.employee_code}
                                    onChange={e => setForm(p => ({ ...p, employee_code: e.target.value }))}
                                />
                            </div>
                        </div>
                        <SelectField
                            label="Specialization"
                            placeholder="Select skill"
                            value={form.specialization}
                            options={SPECIALIZATIONS}
                            icon={Briefcase}
                            onSelect={id => setForm(p => ({ ...p, specialization: id }))}
                        />
                    </div>

                    {/* Region */}
                    <div className="bg-slate-50 rounded-xl border border-slate-100 p-4 space-y-3">
                        <div className="flex items-center gap-2 mb-1">
                            <Globe size={13} className="text-indigo-500" />
                            <p className="text-xs font-semibold text-slate-600">Location <span className="text-rose-400 font-normal text-[10px]">*</span></p>
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                            <SelectField
                                label="Country"
                                placeholder="Select country"
                                value={selectedCountry}
                                options={countries}
                                loading={refsLoading}
                                icon={Globe}
                                onSelect={handleCountrySelect}
                            />
                            <SelectField
                                label="City"
                                placeholder={selectedCountry ? 'Select city' : 'Country first'}
                                value={form.city_id}
                                options={cities}
                                loading={refsLoading}
                                icon={MapPin}
                                onSelect={id => setForm(p => ({ ...p, city_id: id }))}
                            />
                        </div>
                    </div>

                    {/* Max concurrent assignments */}
                    <div className="flex items-center justify-between bg-slate-50 border border-slate-100 rounded-xl px-4 py-3">
                        <div className="flex items-center gap-2.5">
                            <div className="w-7 h-7 bg-indigo-50 rounded-lg flex items-center justify-center shrink-0">
                                <Shield size={13} className="text-indigo-600" />
                            </div>
                            <div>
                                <p className="text-xs font-semibold text-slate-700">Max Concurrent Tasks</p>
                                <p className="text-[9px] text-slate-400 font-medium">Simultaneous field assignments</p>
                            </div>
                        </div>
                        <div className="flex items-center gap-2">
                            <button
                                type="button"
                                onClick={() => setForm(p => ({ ...p, max_concurrent_assignments: Math.max(1, p.max_concurrent_assignments - 1) }))}
                                className="w-7 h-7 bg-white border border-slate-200 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-100 transition-colors"
                            >
                                <Minus size={12} />
                            </button>
                            <span className="w-8 text-center text-sm font-bold text-slate-900">{form.max_concurrent_assignments}</span>
                            <button
                                type="button"
                                onClick={() => setForm(p => ({ ...p, max_concurrent_assignments: p.max_concurrent_assignments + 1 }))}
                                className="w-7 h-7 bg-indigo-600 rounded-lg flex items-center justify-center text-white hover:bg-indigo-700 transition-colors"
                            >
                                <Plus size={12} />
                            </button>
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
                            ? <><Loader2 size={14} className="animate-spin" /> Saving...</>
                            : <><PlusCircle size={14} /> Add Engineer</>
                        }
                    </button>
                </div>
            </div>
        </div>
    );
}
