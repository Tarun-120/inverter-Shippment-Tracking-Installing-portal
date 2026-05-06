'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import { 
    X, 
    Truck, 
    CheckCircle2, 
    AlertTriangle, 
    Loader2, 
    ArrowRight,
    MapPin,
    Hash,
    ChevronDown,
    Plus,
    Package,
    Globe,
    Activity,
    Shield
} from 'lucide-react';
import apiService from '../services/apiService';

const InputField = ({ label, value, onChange, placeholder, icon: Icon }) => (
    <div className="mb-6 group">
        <label className="text-slate-400 text-[10px] font-black uppercase tracking-widest mb-1.5 ml-1 block transition-colors group-focus-within:text-indigo-600">{label}</label>
        <div className="relative">
            {Icon && <Icon className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-300 transition-colors group-focus-within:text-indigo-600" />}
            <input
                type="text"
                className={`w-full bg-slate-50 text-slate-900 px-5 py-3.5 ${Icon ? 'pl-12' : ''} rounded-2xl border border-slate-200 text-sm focus:border-indigo-500/50 focus:bg-white focus:ring-4 focus:ring-indigo-500/5 outline-none transition-all placeholder:text-slate-300 font-bold`}
                placeholder={placeholder}
                value={value}
                onChange={(e) => onChange(e.target.value)}
            />
        </div>
    </div>
);

const SelectField = ({ label, value, options, onSelect, placeholder, loading, icon: Icon }) => {
    const [showOptions, setShowOptions] = useState(false);
    const selectedOption = options.find(opt => opt.id === value);
    const dropdownRef = useRef(null);

    useEffect(() => {
        const handleClickOutside = (e) => {
            if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
                setShowOptions(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    return (
        <div className="mb-6 relative group" ref={dropdownRef}>
            <label className="text-slate-400 text-[10px] font-black uppercase tracking-widest mb-1.5 ml-1 block transition-colors group-focus-within:text-indigo-600">{label}</label>
            <button
                type="button"
                onClick={() => setShowOptions(!showOptions)}
                className="w-full bg-slate-50 px-5 py-3.5 rounded-2xl border border-slate-200 flex justify-between items-center transition-all hover:bg-slate-100 group-focus-within:border-indigo-500/50 focus:ring-4 focus:ring-indigo-500/5 outline-none"
            >
                <div className="flex items-center gap-3">
                    {Icon && <Icon className="w-4 h-4 text-slate-300 group-focus-within:text-indigo-600" />}
                    <span className={`text-sm font-bold ${selectedOption ? "text-slate-900" : "text-slate-400"}`}>
                        {loading ? 'Initializing Roster...' : selectedOption ? selectedOption.name : placeholder}
                    </span>
                </div>
                <ChevronDown className={`w-4 h-4 text-slate-300 transition-transform duration-300 ${showOptions ? 'rotate-180 text-indigo-500' : ''}`} />
            </button>

            {showOptions && !loading && (
                <div className="absolute z-50 mt-2 w-full bg-white border border-slate-100 rounded-2xl overflow-hidden shadow-2xl animate-slide-down max-h-60 overflow-y-auto">
                    {options.length === 0 ? (
                        <div className="px-6 py-8 text-center">
                            <p className="text-slate-400 text-[10px] font-black uppercase tracking-widest leading-loose">No regional nodes mapped</p>
                        </div>
                    ) : (
                        options.map((option) => (
                            <button
                                key={option.id}
                                type="button"
                                className={`w-full px-5 py-3.5 flex items-center justify-between transition-all hover:bg-slate-50 border-b border-slate-50 last:border-0 ${value === option.id ? 'bg-indigo-50/50' : ''}`}
                                onClick={() => {
                                    onSelect(option.id);
                                    setShowOptions(false);
                                }}
                            >
                                <span className={`text-xs font-bold ${value === option.id ? 'text-indigo-600' : 'text-slate-700'}`}>{option.name}</span>
                                {value === option.id && <CheckCircle2 className="w-4 h-4 text-indigo-500" />}
                            </button>
                        ))
                    )}
                </div>
            )}
        </div>
    );
};

export default function ShipmentCreateModal({ visible, onClose, onSuccess, initialValues = {}, bessUnitId }) {
    const [form, setForm] = useState({
        shipment_code: '',
        origin_country_id: initialValues.country_id || '',
        destination_country_id: '',
    });

    const [loading, setLoading] = useState(false);
    const [step, setStep] = useState(''); // 'creating' | 'assigning' | ''
    const [countriesLoading, setCountriesLoading] = useState(true);
    const [countries, setCountries] = useState([]);
    const [error, setError] = useState(null);

    const fetchCountries = useCallback(async () => {
        try {
            setCountriesLoading(true);
            const response = await apiService.get('/master/countries?page=1&size=100');
            setCountries(response.items || []);
        } catch (err) {
            console.error('Failed to fetch countries:', err);
        } finally {
            setCountriesLoading(false);
        }
    }, []);

    useEffect(() => {
        if (visible) {
            fetchCountries();
            setStep('');
            setError(null);
            setForm({
                shipment_code: '',
                origin_country_id: initialValues.country_id || '',
                destination_country_id: '',
            });
        }
    }, [visible, initialValues, fetchCountries]);

    const handleSubmit = async (e) => {
        if (e) e.preventDefault();
        
        if (!form.shipment_code || !form.origin_country_id || !form.destination_country_id) {
            setError('Strategic parameters required: manifest code and regional nodes.');
            return;
        }

        setLoading(true);
        setError(null);
        try {
            setStep('creating');
            const shipment = await apiService.post('/shipments/', form);

            if (bessUnitId && shipment?.id) {
                setStep('assigning');
                await apiService.post(`/shipments/${shipment.id}/units`, {
                    bess_unit_id: bessUnitId,
                });
            }

            if (onSuccess) onSuccess(shipment);
            onClose();
        } catch (err) {
            setError(err.response?.data?.detail || err.response?.data?.message || err.message || 'Logistic uplink failed');
        } finally {
            setLoading(false);
            setStep('');
        }
    };

    if (!visible) return null;

    return (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4 lg:p-10 animate-fade-in" onClick={(e) => e.target === e.currentTarget && onClose()}>
            <div className="bg-white w-full max-w-lg rounded-[2.5rem] border border-slate-200 shadow-2xl flex flex-col overflow-hidden animate-scale-up">
                
                {/* Header */}
                <div className="px-8 py-6 border-b border-slate-50 flex justify-between items-center bg-slate-50/50">
                    <div className="flex items-center gap-4">
                        <div className="bg-indigo-600 w-12 h-12 rounded-2xl flex items-center justify-center shadow-lg shadow-indigo-600/20">
                            <Truck size={24} className="text-white" />
                        </div>
                        <div>
                            <h2 className="text-slate-900 font-black text-xl tracking-tight uppercase">Manifest Initiation</h2>
                            <p className="text-slate-400 text-[10px] font-black uppercase tracking-[2px] mt-0.5">Global Logistics Protocol</p>
                        </div>
                    </div>
                    <button onClick={onClose} className="w-10 h-10 bg-white border border-slate-200 flex items-center justify-center rounded-xl text-slate-300 hover:text-rose-500 hover:border-rose-500 transition-all shadow-sm">
                        <X size={20} />
                    </button>
                </div>

                {/* Form Area */}
                <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-8 space-y-6">
                    {error && (
                        <div className="bg-rose-50 border border-rose-100 p-5 rounded-2xl flex items-start gap-4 animate-shake">
                            <AlertTriangle className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" />
                            <p className="text-rose-700 text-xs font-black uppercase leading-tight tracking-wide">{error}</p>
                        </div>
                    )}

                    <div className="space-y-4">
                        <div className="bg-indigo-50/30 p-6 rounded-3xl border border-indigo-100/50">
                            <InputField
                                label="Manifest Digital Signature"
                                placeholder="e.g. SHP-GLOBAL-0881"
                                value={form.shipment_code}
                                onChange={(v) => setForm({ ...form, shipment_code: v })}
                                icon={Hash}
                            />
                        </div>

                        <div className="grid grid-cols-1 gap-1">
                            <div className="flex items-center gap-4 px-2 mb-2">
                                <div className="h-px bg-slate-100 flex-1"></div>
                                <span className="text-[9px] font-black text-slate-300 uppercase tracking-[4px]">Regional Routing</span>
                                <div className="h-px bg-slate-100 flex-1"></div>
                            </div>
                            
                            <SelectField
                                label="Embarkation Node (Origin)"
                                placeholder="Locate Origin"
                                value={form.origin_country_id}
                                options={countries}
                                loading={countriesLoading}
                                onSelect={(id) => setForm({ ...form, origin_country_id: id })}
                                icon={Globe}
                            />

                            <SelectField
                                label="Terminal Node (Destination)"
                                placeholder="Locate Destination"
                                value={form.destination_country_id}
                                options={countries}
                                loading={countriesLoading}
                                onSelect={(id) => setForm({ ...form, destination_country_id: id })}
                                icon={MapPin}
                            />
                        </div>
                    </div>

                    <div className="pt-6">
                        <button
                            type="submit"
                            disabled={loading}
                            className={`w-full h-16 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-200 rounded-[1.5rem] flex items-center justify-center transition-all group shadow-xl shadow-indigo-600/20 active:scale-95 text-white`}
                        >
                            {loading ? (
                                <div className="flex items-center gap-4">
                                    <Loader2 className="w-6 h-6 text-white animate-spin" />
                                    <span className="text-white font-black uppercase tracking-[3px] text-xs">
                                        {step === 'creating' ? 'Syncing Manifest...' : 'Linking Asset...'}
                                    </span>
                                </div>
                            ) : (
                                <>
                                    <span className="text-white font-black uppercase tracking-[3px] text-xs">Authorize Logistics Hub</span>
                                    <ArrowRight className="w-5 h-5 text-white ml-3 group-hover:translate-x-1 transition-transform" />
                                </>
                            )}
                        </button>
                    </div>

                    <div className="text-center pt-2">
                        <p className="text-slate-300 text-[10px] font-black uppercase tracking-[4px] leading-relaxed">Secured via Unified Asset Protocol</p>
                    </div>
                </form>

                {/* Status Bar */}
                <div className="bg-slate-50 px-8 py-5 border-t border-slate-100 flex justify-between items-center">
                    <div className="flex items-center gap-3">
                        <div className="w-2 h-2 rounded-full bg-indigo-500 animate-pulse" />
                        <span className="text-slate-400 text-[10px] font-black uppercase tracking-widest tracking-[1.5px]">Master Sync Active</span>
                    </div>
                    {bessUnitId && (
                        <div className="flex items-center gap-2 bg-indigo-600 px-4 py-1.5 rounded-full shadow-lg shadow-indigo-600/20">
                            <Shield className="w-3.2 h-3.2 text-white opacity-80" />
                            <span className="text-white text-[9px] font-black uppercase tracking-widest">Target Unit: {bessUnitId.toString().slice(-6)}</span>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
