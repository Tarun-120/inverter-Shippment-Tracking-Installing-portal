'use client';

import { useEffect, useState, useCallback } from 'react';
import {
    X, FileText, Eye, RefreshCcw, ExternalLink,
    Truck, Clock, Search, Loader2, Shield, Archive,
    SearchX, CheckCircle2, Download
} from 'lucide-react';
import apiService from '../services/apiService';
import { BESS_STAGES } from '../constants/status';

const getStageColor = (stage) => {
    switch (stage) {
        case BESS_STAGES.FINAL_ACCEPTANCE:
        case BESS_STAGES.ACTIVE:
        case BESS_STAGES.PRE_COMMISSION:
        case BESS_STAGES.COLD_COMMISSION:
        case BESS_STAGES.HOT_COMMISSION:
        case BESS_STAGES.SITE_ARRIVED:
        case BESS_STAGES.PRE_INSTALLATION:
        case BESS_STAGES.CIVIL_INSTALLATION:
        case BESS_STAGES.DC_INSTALLATION:
        case BESS_STAGES.AC_INSTALLATION:
        case BESS_STAGES.POST_INSTALLATION:
            return { bg: 'bg-emerald-50', border: 'border-emerald-100', text: 'text-emerald-600', dot: 'bg-emerald-500' };
        case BESS_STAGES.PORT_CLEARED:
        case BESS_STAGES.WAREHOUSE_STORED:
        case BESS_STAGES.PRE_DELIVERY:
        case BESS_STAGES.DISPATCHED_TO_SITE:
            return { bg: 'bg-indigo-50', border: 'border-indigo-100', text: 'text-indigo-600', dot: 'bg-indigo-500' };
        case BESS_STAGES.PORT_ARRIVED:
            return { bg: 'bg-blue-50', border: 'border-blue-100', text: 'text-blue-600', dot: 'bg-blue-500' };
        case BESS_STAGES.IN_TRANSIT:
            return { bg: 'bg-sky-50', border: 'border-sky-100', text: 'text-sky-600', dot: 'bg-sky-500' };
        case BESS_STAGES.FACTORY_REGISTERED:
            return { bg: 'bg-amber-50', border: 'border-amber-100', text: 'text-amber-600', dot: 'bg-amber-500' };
        case BESS_STAGES.SHIPMENT_ASSIGNED:
        case BESS_STAGES.PACKED:
            return { bg: 'bg-purple-50', border: 'border-purple-100', text: 'text-purple-600', dot: 'bg-purple-500' };
        default:
            return { bg: 'bg-slate-50', border: 'border-slate-100', text: 'text-slate-500', dot: 'bg-slate-400' };
    }
};

export default function CertificatesModal({ visible, onClose, bessUnitId, shipmentId, serialNumber }) {
    const [certificates, setCertificates] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');

    const fetchCertificates = useCallback(async () => {
        if (!bessUnitId) return;
        try {
            setLoading(true);

            const bessCertsRes = await apiService.get(`/bess/${bessUnitId}/certificates`);
            const bessCertsData = Array.isArray(bessCertsRes) ? bessCertsRes : (bessCertsRes.items || []);

            const bessCerts = bessCertsData.map(cert => ({
                ...cert,
                certificate_name: cert.certificate_name || cert.name || cert.document_name || 'BESS Certificate',
                certificate_url: cert.certificate_url || cert.url || cert.document_url,
                stage: cert.stage || 'STAGE_UNDEFINED',
                created_at: cert.created_at,
                display_type: 'BESS_CERT',
            }));

            let shipmentDocs = [];
            if (shipmentId) {
                try {
                    const shipDocsRes = await apiService.get(`/shipments/${shipmentId}/documents`);
                    const shipDocsData = Array.isArray(shipDocsRes) ? shipDocsRes : (shipDocsRes.items || []);
                    shipmentDocs = shipDocsData.map(doc => ({
                        id: doc.id,
                        certificate_name: doc.document_name || doc.certificate_name || doc.name || 'Shipment Document',
                        certificate_url: doc.document_url || doc.certificate_url || doc.url || doc.file,
                        stage: doc.document_type || doc.stage || 'SHIPMENT',
                        notes: doc.notes,
                        created_at: doc.created_at,
                        display_type: 'SHIPMENT_DOC',
                    }));
                } catch (err) {
                    console.error('[Certificates] Failed to fetch shipment docs:', err);
                }
            }

            const combined = [...bessCerts, ...shipmentDocs].sort((a, b) =>
                new Date(b.created_at) - new Date(a.created_at)
            );
            setCertificates(combined);
        } catch (error) {
            console.error('[Certificates] Failed to fetch:', error);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, [bessUnitId, shipmentId]);

    useEffect(() => {
        if (visible) fetchCertificates();
    }, [visible, fetchCertificates]);

    const handleViewFile = (url) => {
        if (!url) return;
        let absoluteUrl = url;
        if (!url.startsWith('http')) {
            const apiUrl = process.env.NEXT_PUBLIC_API_URL;
            const baseUrl = apiUrl.split('/api/v1')[0];
            absoluteUrl = `${baseUrl}${url.startsWith('/') ? '' : '/'}${url}`;
        }
        window.open(absoluteUrl, '_blank');
    };

    const formatDate = (dateString) => {
        if (!dateString) return 'N/A';
        return new Date(dateString).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
    };

    if (!visible) return null;

    const filteredCerts = certificates.filter(c =>
        c.certificate_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        c.stage.toLowerCase().includes(searchQuery.toLowerCase())
    );

    return (
        <div
            className="fixed inset-0 z-[9999] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in"
            onClick={e => e.target === e.currentTarget && onClose()}
        >
            <div
                className="bg-white w-full max-w-3xl max-h-[88vh] rounded-2xl shadow-2xl border border-slate-100 flex flex-col overflow-hidden"
                onClick={e => e.stopPropagation()}
            >
                {/* Header */}
                <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 shrink-0">
                    <div className="flex items-center gap-3">
                        <div className="w-9 h-9 bg-indigo-600 rounded-xl flex items-center justify-center shadow-md shadow-indigo-600/25 shrink-0">
                            <Archive size={16} className="text-white" />
                        </div>
                        <div>
                            <p className="text-sm font-bold text-slate-900">Documents & Certificates</p>
                            <p className="text-[10px] text-slate-400 font-medium">Unit: {serialNumber || '—'}</p>
                        </div>
                    </div>
                    <div className="flex items-center gap-2">
                        <button
                            onClick={() => { setRefreshing(true); fetchCertificates(); }}
                            className={`h-8 w-8 rounded-xl border border-slate-200 flex items-center justify-center text-slate-400 hover:bg-slate-50 transition-colors ${refreshing ? 'animate-spin' : ''}`}
                        >
                            <RefreshCcw size={14} />
                        </button>
                        <button
                            onClick={onClose}
                            className="h-8 w-8 rounded-xl border border-slate-200 flex items-center justify-center text-slate-400 hover:bg-rose-50 hover:text-rose-500 hover:border-rose-200 transition-colors"
                        >
                            <X size={15} />
                        </button>
                    </div>
                </div>

                {/* Search bar + count */}
                <div className="px-5 py-3 border-b border-slate-100 flex items-center gap-3 shrink-0">
                    <div className="relative flex-1">
                        <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                        <input
                            type="text"
                            placeholder="Search by name or stage..."
                            value={searchQuery}
                            onChange={e => setSearchQuery(e.target.value)}
                            className="w-full h-9 bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-500/10 transition-all outline-none"
                        />
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                        <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Total</span>
                        <span className="text-sm font-bold text-slate-900">{certificates.length}</span>
                    </div>
                </div>

                {/* Content */}
                <div className="flex-1 overflow-y-auto no-scrollbar p-5">
                    {loading && !refreshing ? (
                        <div className="flex flex-col items-center justify-center py-20">
                            <Loader2 size={28} className="text-indigo-600 animate-spin mb-3" />
                            <p className="text-slate-400 text-xs font-medium">Loading documents...</p>
                        </div>
                    ) : filteredCerts.length === 0 ? (
                        <div className="flex flex-col items-center justify-center py-20 border border-dashed border-slate-200 rounded-2xl">
                            <SearchX size={24} className="text-slate-300 mb-3" />
                            <p className="text-slate-700 font-semibold text-sm">No documents found</p>
                            <p className="text-slate-400 text-xs mt-1">No documentation artifacts match this search.</p>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            {filteredCerts.map((cert, index) => {
                                const theme = getStageColor(cert.stage);
                                const isShipment = cert.display_type === 'SHIPMENT_DOC';

                                return (
                                    <div
                                        key={cert.id || index}
                                        className="bg-white border border-slate-100 rounded-2xl p-4 flex flex-col justify-between hover:border-indigo-200 hover:shadow-md transition-all group"
                                    >
                                        {/* Top */}
                                        <div className="space-y-3 mb-4">
                                            <div className="flex items-start justify-between gap-2">
                                                <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[9px] font-semibold border ${theme.bg} ${theme.border} ${theme.text}`}>
                                                    <span className={`w-1.5 h-1.5 rounded-full ${theme.dot} shrink-0`} />
                                                    {cert.stage?.replace(/_/g, ' ')}
                                                </span>
                                                {isShipment
                                                    ? <Truck size={13} className="text-slate-300 shrink-0 mt-0.5" />
                                                    : <Shield size={13} className="text-slate-300 shrink-0 mt-0.5" />
                                                }
                                            </div>

                                            <div>
                                                <p className="text-sm font-semibold text-slate-900 group-hover:text-indigo-600 transition-colors leading-snug line-clamp-2">
                                                    {cert.certificate_name}
                                                </p>
                                                {cert.notes && (
                                                    <p className="text-xs text-slate-400 mt-1.5 italic line-clamp-2">"{cert.notes}"</p>
                                                )}
                                            </div>
                                        </div>

                                        {/* Bottom */}
                                        <div className="flex items-center justify-between pt-3 border-t border-slate-50">
                                            <div className="flex items-center gap-1.5 text-slate-400">
                                                <Clock size={11} />
                                                <span className="text-[10px] font-medium">{formatDate(cert.created_at)}</span>
                                            </div>
                                            <button
                                                onClick={() => handleViewFile(cert.certificate_url)}
                                                className="h-8 px-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl flex items-center gap-1.5 text-[10px] font-semibold transition-colors active:scale-95"
                                            >
                                                <Eye size={12} />
                                                View
                                            </button>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>

                {/* Footer */}
                <div className="px-5 py-3 border-t border-slate-100 bg-slate-50/50 flex items-center justify-between shrink-0">
                    <div className="flex items-center gap-1.5">
                        <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                        <span className="text-[10px] font-medium text-slate-400">Cloud Sync Active</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                        <CheckCircle2 size={12} className="text-indigo-500" />
                        <span className="text-[10px] font-medium text-indigo-600">Access Verified</span>
                    </div>
                </div>
            </div>
        </div>
    );
}
