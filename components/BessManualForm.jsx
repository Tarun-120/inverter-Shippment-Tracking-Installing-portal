'use client';
import { useEffect, useState } from 'react';
import {
    Upload,
    CheckCircle2,
    X,
    AlertCircle,
    ChevronDown,
    Building2,
    Globe,
    MapPin,
    Layers,
    FileText,
    Type,
    CircleDashed,
    Loader2,
    PlusCircle,
} from 'lucide-react';
import apiService from '../services/apiService';

const MANDATORY_DOCS = [
    { id: 'product_cert',     name: 'Product Certificate'      },
    { id: 'test_inspection',  name: 'Test & Inspection Report'  },
    { id: 'pcs_cert',         name: 'PCS Test Certificate'      },
    { id: 'cooling_warranty', name: 'Cooling Warranty'          },
    { id: 'fire_suppression', name: 'Fire System Certificate'   },
    { id: 'bms_cert',         name: 'BMS Certificate'           },
];

function InputField({ label, value, onChange, placeholder, type = 'text', multiline = false, icon: Icon }) {
    return (
        <div>
            <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-1.5 block">{label}</label>
            <div className="relative">
                {Icon && (
                    <div className={`absolute left-3.5 ${multiline ? 'top-3.5' : 'top-1/2 -translate-y-1/2'} text-slate-300`}>
                        <Icon size={15} />
                    </div>
                )}
                {multiline ? (
                    <textarea
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-4 py-3 text-sm text-slate-900 font-medium placeholder:text-slate-400 focus:border-indigo-400 focus:bg-white focus:ring-2 focus:ring-indigo-500/10 transition-all outline-none resize-none min-h-[80px]"
                        placeholder={placeholder}
                        value={value}
                        onChange={e => onChange(e.target.value)}
                    />
                ) : (
                    <input
                        type={type}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-4 h-10 text-sm text-slate-900 font-medium placeholder:text-slate-400 focus:border-indigo-400 focus:bg-white focus:ring-2 focus:ring-indigo-500/10 transition-all outline-none"
                        placeholder={placeholder}
                        value={value}
                        onChange={e => onChange(e.target.value)}
                    />
                )}
            </div>
        </div>
    );
}

function SelectField({ label, value, options, onSelect, placeholder, loading, icon: Icon }) {
    const [open, setOpen] = useState(false);
    const selected = options.find(o => o.id === value);

    return (
        <div className="relative">
            <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-1.5 block">{label}</label>
            <button
                type="button"
                onClick={() => setOpen(v => !v)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-4 h-10 text-sm font-medium flex items-center justify-between hover:border-indigo-300 transition-all outline-none"
            >
                {Icon && <Icon size={15} className="absolute left-3.5 text-slate-300" />}
                <span className={selected ? 'text-slate-900' : 'text-slate-400'}>
                    {loading ? 'Loading...' : selected ? (selected.name || selected.model_number) : placeholder}
                </span>
                <ChevronDown size={14} className={`text-slate-400 transition-transform ${open ? 'rotate-180' : ''}`} />
            </button>

            {open && !loading && (
                <div className="absolute mt-1 w-full bg-white border border-slate-100 rounded-xl shadow-xl z-[80] overflow-hidden animate-fade-in">
                    <div className="max-h-48 overflow-y-auto">
                        {options.length === 0 ? (
                            <p className="px-4 py-3 text-xs text-slate-400 italic">No options available</p>
                        ) : options.map(opt => (
                            <button
                                key={opt.id}
                                type="button"
                                onClick={() => { onSelect(opt.id); setOpen(false); }}
                                className="w-full text-left px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50 hover:text-indigo-600 transition-colors border-b border-slate-50 last:border-0"
                            >
                                {opt.name || opt.model_number}
                            </button>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}

function SectionTitle({ icon: Icon, iconBg, iconColor, title }) {
    return (
        <div className="flex items-center gap-2.5 mb-3">
            <div className={`w-7 h-7 ${iconBg} rounded-lg flex items-center justify-center shrink-0`}>
                <Icon size={14} className={iconColor} />
            </div>
            <h3 className="text-xs font-semibold text-slate-700">{title}</h3>
        </div>
    );
}

export default function BessManualForm({ initialData = {}, onSuccess, onCancel }) {
    const [form, setForm] = useState({
        serial_number: '',
        regenerate_qr_png: false,
        product_model_id: '',
        country_id: '',
        city_id: '',
        warehouse_id: null,
        site_address: null,
        site_latitude: null,
        site_longitude: null,
        ...initialData,
    });
    const [mandatoryDocs, setMandatoryDocs] = useState({});
    const [loading, setLoading] = useState(false);
    const [refsLoading, setRefsLoading] = useState(true);
    const [error, setError] = useState(null);
    const [references, setReferences] = useState({ models: [], countries: [], cities: [], warehouses: [] });

    useEffect(() => {
        const fetchRefs = async () => {
            try {
                const [models, countries] = await Promise.allSettled([
                    apiService.get('/master/product-models?page=1&size=100'),
                    apiService.get('/master/countries?page=1&size=100'),
                ]);
                setReferences(prev => ({
                    ...prev,
                    models: models.status === 'fulfilled' ? (models.value.items || []) : [],
                    countries: countries.status === 'fulfilled' ? (countries.value.items || []) : [],
                }));
            } finally {
                setRefsLoading(false);
            }
        };
        fetchRefs();
    }, []);

    const fetchCities = async (countryId) => {
        try {
            setRefsLoading(true);
            const response = await apiService.get(`/master/cities?country_id=${countryId}&page=1&size=100`);
            setReferences(prev => ({ ...prev, cities: response.items || [], warehouses: [] }));
        } finally {
            setRefsLoading(false);
        }
    };

    const handleFieldChange = (field, value) => {
        setForm(prev => {
            const next = { ...prev, [field]: value };
            if (field === 'country_id') { next.city_id = ''; next.warehouse_id = null; fetchCities(value); }
            return next;
        });
    };

    const handleDocPick = (docId) => {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = '*/*';
        input.onchange = (e) => {
            const file = e.target.files[0];
            if (file) setMandatoryDocs(prev => ({ ...prev, [docId]: file }));
        };
        input.click();
    };

    const handleSubmit = async () => {
        if (!form.serial_number || !form.product_model_id) {
            setError('Serial number and product model are required.');
            return;
        }
        const missingDocs = MANDATORY_DOCS.filter(d => !mandatoryDocs[d.id]);
        if (missingDocs.length > 0) {
            setError(`${missingDocs.length} mandatory certificate(s) still required.`);
            return;
        }

        setLoading(true);
        setError(null);
        try {
            const payload = {
                ...form,
                site_latitude: form.site_latitude !== null ? parseFloat(form.site_latitude) : null,
                site_longitude: form.site_longitude !== null ? parseFloat(form.site_longitude) : null,
            };
            const bessResponse = await apiService.post('/bess/', payload);
            const bessUnitId = bessResponse.id || bessResponse.unit?.id;
            if (!bessUnitId) throw new Error('Asset ID was not returned.');

            for (const docType of MANDATORY_DOCS) {
                const file = mandatoryDocs[docType.id];
                if (file) {
                    try {
                        const formData = new FormData();
                        formData.append('file', file);
                        formData.append('folder', 'certificates');
                        const uploaded = await apiService.post('/uploads/document', formData, { 'Content-Type': 'multipart/form-data' });
                        const fileUrl = uploaded?.url || uploaded?.data?.url;
                        if (fileUrl) {
                            await apiService.post(`/bess/${bessUnitId}/certificates`, {
                                stage: 'FACTORY_REGISTERED',
                                certificate_name: docType.name,
                                certificate_url: fileUrl,
                                notes: `Certificate: ${docType.name}`,
                            });
                        }
                    } catch (e) { console.error(`Upload failed: ${docType.name}`, e); }
                }
            }

            if (onSuccess) onSuccess();
        } catch (err) {
            setError(err.response?.data?.message || err.message || 'Failed to create asset.');
        } finally {
            setLoading(false);
        }
    };

    const uploadedCount = Object.values(mandatoryDocs).filter(Boolean).length;

    return (
        <div className="px-5 py-5 space-y-6 pb-6">

            {/* Error */}
            {error && (
                <div className="flex items-start gap-3 bg-rose-50 border border-rose-100 rounded-xl px-4 py-3">
                    <AlertCircle size={16} className="text-rose-500 mt-0.5 shrink-0" />
                    <p className="text-rose-700 text-xs font-medium">{error}</p>
                </div>
            )}

            {/* Asset Identification */}
            <div>
                <SectionTitle icon={Type} iconBg="bg-indigo-50" iconColor="text-indigo-600" title="Asset Identification" />
                <div className="space-y-3">
                    <InputField
                        label="Serial Number"
                        placeholder="e.g. BESS-BOX-001234"
                        value={form.serial_number}
                        onChange={v => handleFieldChange('serial_number', v)}
                        icon={ShieldCheck}
                    />
                    <div className="flex items-center justify-between bg-slate-50 border border-slate-100 rounded-xl px-4 py-3">
                        <div>
                            <p className="text-xs font-semibold text-slate-700">Auto-Generate QR Tag</p>
                            <p className="text-[10px] text-slate-400 mt-0.5">Generate a digital QR code for this unit</p>
                        </div>
                        <button
                            type="button"
                            onClick={() => handleFieldChange('regenerate_qr_png', !form.regenerate_qr_png)}
                            className={`w-10 h-5 rounded-full transition-all relative shrink-0 ${form.regenerate_qr_png ? 'bg-indigo-600' : 'bg-slate-300'}`}
                        >
                            <div className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-all ${form.regenerate_qr_png ? 'right-0.5' : 'left-0.5'}`} />
                        </button>
                    </div>
                </div>
            </div>

            {/* Technical & Logistics */}
            <div>
                <SectionTitle icon={Layers} iconBg="bg-blue-50" iconColor="text-blue-600" title="Technical & Logistics" />
                <div className="space-y-3">
                    <SelectField
                        label="Product Model"
                        placeholder="Select model"
                        value={form.product_model_id}
                        options={references.models}
                        loading={refsLoading}
                        onSelect={id => handleFieldChange('product_model_id', id)}
                        icon={Building2}
                    />
                    <div className="grid grid-cols-2 gap-3">
                        <SelectField
                            label="Country"
                            placeholder="Select country"
                            value={form.country_id}
                            options={references.countries}
                            loading={refsLoading}
                            onSelect={id => handleFieldChange('country_id', id)}
                            icon={Globe}
                        />
                        <SelectField
                            label="City"
                            placeholder="Select city"
                            value={form.city_id}
                            options={references.cities}
                            loading={refsLoading}
                            onSelect={id => handleFieldChange('city_id', id)}
                            icon={MapPin}
                        />
                    </div>
                    <InputField
                        label="Site Address"
                        placeholder="Enter deployment address..."
                        value={form.site_address || ''}
                        onChange={v => handleFieldChange('site_address', v)}
                        multiline
                        icon={MapPin}
                    />
                </div>
            </div>

            {/* Compliance Certificates */}
            <div>
                <div className="flex items-center justify-between mb-3">
                    <SectionTitle icon={FileText} iconBg="bg-emerald-50" iconColor="text-emerald-600" title="Compliance Certificates" />
                    <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${uploadedCount === MANDATORY_DOCS.length ? 'bg-emerald-50 text-emerald-600' : 'bg-slate-100 text-slate-500'}`}>
                        {uploadedCount}/{MANDATORY_DOCS.length} uploaded
                    </span>
                </div>
                <div className="space-y-2">
                    {MANDATORY_DOCS.map(docType => {
                        const file = mandatoryDocs[docType.id];
                        return file ? (
                            <div key={docType.id} className="flex items-center justify-between bg-emerald-50 border border-emerald-100 rounded-xl px-4 py-2.5">
                                <div className="flex items-center gap-2.5 min-w-0">
                                    <CheckCircle2 size={15} className="text-emerald-500 shrink-0" />
                                    <div className="min-w-0">
                                        <p className="text-xs font-semibold text-emerald-800 truncate">{file.name}</p>
                                        <p className="text-[10px] text-emerald-600">{docType.name}</p>
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setMandatoryDocs(prev => ({ ...prev, [docType.id]: null }))}
                                    className="text-emerald-400 hover:text-rose-500 transition-colors ml-2 shrink-0"
                                >
                                    <X size={14} />
                                </button>
                            </div>
                        ) : (
                            <button
                                key={docType.id}
                                type="button"
                                onClick={() => handleDocPick(docType.id)}
                                className="w-full flex items-center justify-between border border-dashed border-slate-200 rounded-xl px-4 py-2.5 hover:border-indigo-300 hover:bg-slate-50 transition-all group"
                            >
                                <div className="flex items-center gap-2.5">
                                    <Upload size={14} className="text-slate-400 group-hover:text-indigo-500 transition-colors" />
                                    <span className="text-xs font-medium text-slate-500 group-hover:text-slate-700 transition-colors">{docType.name}</span>
                                </div>
                                <span className="text-[10px] font-semibold text-slate-400 group-hover:text-indigo-600 transition-colors">Upload</span>
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* Actions */}
            <div className="flex gap-3 pt-2 border-t border-slate-100">
                <button
                    type="button"
                    onClick={onCancel}
                    className="flex-1 h-10 rounded-xl border border-slate-200 bg-white text-slate-600 text-xs font-semibold hover:bg-slate-50 transition-colors"
                >
                    Cancel
                </button>
                <button
                    type="button"
                    onClick={handleSubmit}
                    disabled={loading}
                    className="flex-[2] h-10 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold flex items-center justify-center gap-2 transition-colors disabled:opacity-60 disabled:cursor-not-allowed shadow-md shadow-indigo-600/20"
                >
                    {loading ? (
                        <><CircleDashed size={15} className="animate-spin" /> Saving...</>
                    ) : (
                        <><PlusCircle size={15} /> Register Asset</>
                    )}
                </button>
            </div>
        </div>
    );
}

function ShieldCheck({ size, className }) {
    return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className={className}>
            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10" />
            <path d="m9 12 2 2 4-4" />
        </svg>
    );
}
