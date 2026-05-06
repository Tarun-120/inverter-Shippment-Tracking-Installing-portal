'use client';

import { useParams, useRouter } from 'next/navigation';
import { useEffect, useState, useCallback } from 'react';
import {
    ChevronLeft, Truck, Calendar, Package, FileText,
    ArrowRight, Download, ExternalLink, Loader2, MapPin,
    Building2, Box, Eye, Globe, Activity, Clock, CheckCircle2, Edit2
} from 'lucide-react';
import apiService from '../../../services/apiService';
import ShipmentStatusModal from '../../../components/ShipmentStatusModal';

const STATUS_STYLES = {
    CREATED:            { dot: 'bg-amber-500',   text: 'text-amber-700',   bg: 'bg-amber-50',   border: 'border-amber-200'  },
    PACKED:             { dot: 'bg-purple-500',  text: 'text-purple-700',  bg: 'bg-purple-50',  border: 'border-purple-200' },
    IN_TRANSIT:         { dot: 'bg-blue-500',    text: 'text-blue-700',    bg: 'bg-blue-50',    border: 'border-blue-200'   },
    ARRIVED:            { dot: 'bg-emerald-500', text: 'text-emerald-700', bg: 'bg-emerald-50', border: 'border-emerald-200'},
    PORT_CLEARED:       { dot: 'bg-indigo-500',  text: 'text-indigo-700',  bg: 'bg-indigo-50',  border: 'border-indigo-200' },
    WAREHOUSE_STORED:   { dot: 'bg-slate-500',   text: 'text-slate-700',   bg: 'bg-slate-100',  border: 'border-slate-300'  },
    DISPATCHED_TO_SITE: { dot: 'bg-cyan-500',    text: 'text-cyan-700',    bg: 'bg-cyan-50',    border: 'border-cyan-200'   },
};

export default function ShipmentDetailPage() {
    const { id } = useParams();
    const router = useRouter();
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [countries, setCountries] = useState({});
    const [statusModalOpen, setStatusModalOpen] = useState(false);

    const fetchDetail = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const countriesRes = await apiService.get('/master/countries?page=1&size=100');
            const countryMap = {};
            (countriesRes.items || []).forEach(c => { countryMap[c.id] = c.name; });
            setCountries(countryMap);

            const response = await apiService.get(`/shipments/${id}`);
            const units = response.units || [];

            if (units.length > 0) {
                const enriched = await Promise.all(
                    units.map(async (unit) => {
                        if (unit.bess_unit_id && !unit.serial_number && !unit.bess_unit?.serial_number) {
                            try {
                                const bessData = await apiService.get(`/bess/${unit.bess_unit_id}`);
                                return { ...unit, bess_unit: bessData };
                            } catch { return unit; }
                        }
                        return unit;
                    })
                );
                response.units = enriched;
            }
            setData(response);
        } catch {
            setError('Failed to load shipment details');
        } finally {
            setLoading(false);
        }
    }, [id]);

    useEffect(() => { if (id) fetchDetail(); }, [id, fetchDetail]);

    const handleOpenDocument = (url) => {
        if (!url) return;
        let absoluteUrl = url;
        if (!url.startsWith('http')) {
            const apiUrl = process.env.NEXT_PUBLIC_API_URL;
            if (apiUrl) {
                const baseUrl = apiUrl.split('/api/v1')[0];
                absoluteUrl = `${baseUrl}${url.startsWith('/') ? '' : '/'}${url}`;
            }
        }
        window.open(absoluteUrl, '_blank');
    };

    if (loading) return (
        <div className="flex flex-col items-center justify-center min-h-[400px] animate-fade-in">
            <Loader2 className="w-7 h-7 text-indigo-600 animate-spin mb-3" />
            <p className="text-slate-400 text-[10px] font-semibold tracking-[2px] uppercase">Loading Manifest</p>
        </div>
    );

    if (error || !data) return (
        <div className="flex flex-col items-center justify-center min-h-[400px]">
            <p className="text-rose-500 font-semibold text-sm mb-4">{error || 'Manifest not found'}</p>
            <button onClick={() => router.back()} className="h-9 px-4 bg-indigo-600 hover:bg-indigo-700 rounded-xl text-white text-xs font-semibold transition-colors">Go Back</button>
        </div>
    );

    const { shipment, units = [], documents = [] } = data;
    const s = STATUS_STYLES[shipment?.status] || STATUS_STYLES.CREATED;

    const originName = countries[shipment?.origin_country_id] || shipment?.origin_country?.name || '—';
    const destName = countries[shipment?.destination_country_id] || shipment?.destination_country?.name || '—';
    const eta = shipment?.expected_arrival_date
        ? new Date(shipment.expected_arrival_date).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })
        : 'N/A';

    return (
        <>
        <div className="animate-fade-in pb-12 space-y-6">

            {/* Header */}
            <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                    <button
                        onClick={() => router.back()}
                        className="w-9 h-9 rounded-xl border border-slate-200 bg-white flex items-center justify-center text-slate-400 hover:bg-slate-50 transition-colors"
                    >
                        <ChevronLeft size={16} />
                    </button>
                    <div>
                        <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-0.5">Manifest Detail · Logistics</p>
                        <h1 className="text-xl font-bold text-slate-900 tracking-tight">{shipment?.shipment_code || `#${id}`}</h1>
                    </div>
                </div>
                <div className="flex items-center gap-2">
                    <span className={`inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-[10px] font-semibold border ${s.bg} ${s.text} ${s.border}`}>
                        <span className={`w-2 h-2 rounded-full ${s.dot}`} />
                        {shipment?.status?.replace(/_/g, ' ')}
                    </span>
                    {shipment?.status === 'DISPATCHED_TO_SITE' ? (
                        <span className="h-9 px-4 bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-xl flex items-center gap-1.5 text-xs font-semibold">
                            <CheckCircle2 size={13} />
                            Completed
                        </span>
                    ) : (
                        <button
                            onClick={() => setStatusModalOpen(true)}
                            className="h-9 px-4 bg-indigo-600 hover:bg-indigo-700 rounded-xl flex items-center gap-1.5 text-white text-xs font-semibold transition-colors shadow-md shadow-indigo-600/20"
                        >
                            <Edit2 size={13} />
                            Update Status
                        </button>
                    )}
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">

                {/* Left col (2/3) */}
                <div className="lg:col-span-2 space-y-5">

                    {/* Manifest Summary Card */}
                    <div className="bg-white border border-slate-100 rounded-2xl shadow-sm overflow-hidden">
                        <div className="px-5 py-4 border-b border-slate-100 flex items-center gap-2">
                            <Truck size={14} className="text-indigo-500" />
                            <p className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Manifest Summary</p>
                        </div>
                        <div className="p-5 space-y-5">
                            {/* Stats row */}
                            <div className="grid grid-cols-2 gap-4">
                                <div className="bg-slate-50 border border-slate-100 rounded-xl px-4 py-3">
                                    <p className="text-[9px] font-semibold text-slate-400 uppercase tracking-wider mb-1">Total Units</p>
                                    <div className="flex items-center gap-2">
                                        <Package size={16} className="text-indigo-500" />
                                        <span className="text-xl font-bold text-slate-900">
                                            {shipment?.expected_quantity || units.length || '—'}
                                        </span>
                                    </div>
                                </div>
                                <div className="bg-slate-50 border border-slate-100 rounded-xl px-4 py-3">
                                    <p className="text-[9px] font-semibold text-slate-400 uppercase tracking-wider mb-1">Registry ETA</p>
                                    <div className="flex items-center gap-2">
                                        <Clock size={16} className="text-blue-500" />
                                        <span className="text-sm font-bold text-slate-900">{eta}</span>
                                    </div>
                                </div>
                            </div>

                            {/* Route */}
                            <div className="bg-slate-50 border border-slate-100 rounded-xl p-4">
                                <div className="flex items-center justify-between">
                                    <div className="flex flex-col items-center gap-2">
                                        <p className="text-[9px] font-semibold text-slate-400 uppercase tracking-wider">Origin</p>
                                        <div className="w-12 h-12 bg-white border border-slate-200 rounded-xl flex items-center justify-center shadow-sm">
                                            <Globe size={20} className="text-indigo-500" />
                                        </div>
                                        <p className="text-xs font-bold text-slate-800 text-center max-w-[100px]">{originName}</p>
                                    </div>

                                    <div className="flex-1 mx-4 flex flex-col items-center gap-1">
                                        <div className="w-full flex items-center gap-2">
                                            <div className="flex-1 h-px bg-slate-200" />
                                            <Activity size={14} className="text-indigo-400 shrink-0" />
                                            <div className="flex-1 h-px bg-slate-200" />
                                        </div>
                                        <span className="text-[9px] font-semibold text-slate-300 uppercase tracking-widest">Transit</span>
                                    </div>

                                    <div className="flex flex-col items-center gap-2">
                                        <p className="text-[9px] font-semibold text-slate-400 uppercase tracking-wider">Destination</p>
                                        <div className="w-12 h-12 bg-white border border-slate-200 rounded-xl flex items-center justify-center shadow-sm">
                                            <Building2 size={20} className="text-emerald-500" />
                                        </div>
                                        <p className="text-xs font-bold text-slate-800 text-center max-w-[100px]">{destName}</p>
                                    </div>
                                </div>
                            </div>

                            {/* Notes */}
                            {shipment?.notes && (
                                <div className="flex items-start gap-3 bg-amber-50 border border-amber-100 rounded-xl px-4 py-3">
                                    <FileText size={13} className="text-amber-500 mt-0.5 shrink-0" />
                                    <p className="text-xs text-amber-700 font-medium">{shipment.notes}</p>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Linked Assets */}
                    <div className="bg-white border border-slate-100 rounded-2xl shadow-sm overflow-hidden">
                        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
                            <div className="flex items-center gap-2">
                                <Box size={14} className="text-indigo-500" />
                                <p className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Linked Assets Registry</p>
                            </div>
                            <span className="bg-indigo-50 border border-indigo-100 text-indigo-600 text-[10px] font-semibold px-3 py-1 rounded-full">
                                {units.length} / {shipment?.expected_quantity ?? '?'} Synchronized
                            </span>
                        </div>

                        <div className="p-5">
                            {units.length === 0 ? (
                                <div className="flex flex-col items-center justify-center py-12 border border-dashed border-slate-200 rounded-xl">
                                    <Box size={20} className="text-slate-300 mb-2" />
                                    <p className="text-slate-400 text-xs font-medium">No assets linked to this manifest</p>
                                </div>
                            ) : (
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    {units.map((unit, idx) => {
                                        const unitData = unit.bess_unit || unit;
                                        return (
                                            <div
                                                key={unit.id || idx}
                                                onClick={() => unit.bess_unit_id && router.push(`/bess/${unit.bess_unit_id}`)}
                                                className="flex items-center gap-3 bg-slate-50 border border-slate-100 rounded-xl px-4 py-3 hover:border-indigo-200 hover:bg-indigo-50/30 transition-all cursor-pointer group"
                                            >
                                                <div className="w-9 h-9 bg-white border border-slate-200 rounded-lg flex items-center justify-center shrink-0 group-hover:bg-indigo-600 group-hover:border-indigo-600 transition-colors">
                                                    <Box size={15} className="text-indigo-500 group-hover:text-white transition-colors" />
                                                </div>
                                                <div className="flex-1 min-w-0">
                                                    <p className="text-xs font-bold text-slate-900 truncate group-hover:text-indigo-600 transition-colors">
                                                        {unitData?.serial_number || unit.bess_unit_serial || `UNIT-${idx + 1}`}
                                                    </p>
                                                    {unit.linked_at && (
                                                        <p className="text-[10px] text-slate-400 font-medium mt-0.5 flex items-center gap-1">
                                                            <Calendar size={9} />
                                                            {new Date(unit.linked_at).toLocaleDateString()}
                                                        </p>
                                                    )}
                                                </div>
                                                <ArrowRight size={13} className="text-slate-300 group-hover:text-indigo-500 transition-colors shrink-0" />
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {/* Right col (1/3) */}
                <div className="space-y-5">

                    {/* Documentation */}
                    <div className="bg-white border border-slate-100 rounded-2xl shadow-sm overflow-hidden flex flex-col" style={{ maxHeight: '420px' }}>
                        {/* Fixed header */}
                        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between shrink-0">
                            <div className="flex items-center gap-2">
                                <FileText size={14} className="text-indigo-500" />
                                <p className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Documentation</p>
                            </div>
                            <span className="bg-slate-100 text-slate-500 text-[10px] font-semibold px-2.5 py-1 rounded-full">
                                {documents.length} Files
                            </span>
                        </div>

                        {/* Scrollable rows */}
                        <div className="overflow-y-auto no-scrollbar flex-1 p-4">
                            {documents.length === 0 ? (
                                <div className="flex flex-col items-center justify-center py-10 border border-dashed border-slate-200 rounded-xl">
                                    <FileText size={18} className="text-slate-300 mb-2" />
                                    <p className="text-slate-400 text-xs font-medium">No objects archived</p>
                                </div>
                            ) : (
                                <div className="space-y-2">
                                    {documents.map((doc, idx) => (
                                        <div
                                            key={doc.id || idx}
                                            onClick={() => handleOpenDocument(doc.file || doc.document_url || doc.certificate_url)}
                                            className="flex items-center gap-3 bg-slate-50 border border-slate-100 rounded-xl px-3 py-2.5 hover:border-indigo-200 transition-all cursor-pointer group"
                                        >
                                            <div className="w-8 h-8 bg-white border border-slate-200 rounded-lg flex items-center justify-center shrink-0">
                                                <FileText size={13} className="text-indigo-500" />
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <p className="text-xs font-semibold text-slate-800 truncate group-hover:text-indigo-600 transition-colors">
                                                    {doc.document_name || doc.certificate_name || doc.name || `Document ${idx + 1}`}
                                                </p>
                                                <p className="text-[10px] text-slate-400 flex items-center gap-1 mt-0.5">
                                                    <Download size={9} /> Secure file
                                                </p>
                                            </div>
                                            <ExternalLink size={12} className="text-slate-300 group-hover:text-indigo-500 transition-colors shrink-0" />
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Audit */}
                    <div className="bg-white border border-indigo-100 border-dashed rounded-2xl p-5 flex flex-col items-center text-center">
                        <div className="w-12 h-12 bg-indigo-50 border border-indigo-100 rounded-xl flex items-center justify-center mb-3">
                            <CheckCircle2 size={20} className="text-indigo-500" />
                        </div>
                        <p className="text-sm font-bold text-slate-800 mb-1">Audit Synchronization</p>
                        <p className="text-xs text-slate-400 font-medium leading-relaxed">
                            All manifest objects are verified against active registry protocol.
                        </p>
                    </div>
                </div>
            </div>
        </div>

        <ShipmentStatusModal
            visible={statusModalOpen}
            shipment={shipment ? { ...shipment, id: parseInt(id) } : null}
            onClose={() => setStatusModalOpen(false)}
            onSuccess={() => { setStatusModalOpen(false); fetchDetail(); }}
        />
        </>
    );
}
