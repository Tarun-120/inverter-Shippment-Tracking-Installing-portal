'use client';
import { Box, Plus, Search, Loader2, Truck, Globe, MapPin, Package, Calendar, ArrowRight, Clock } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import apiService from '../../services/apiService';
import CreateShipmentModal from '../../components/CreateShipmentModal';

const STATUS_STYLES = {
    CREATED:            { dot: 'bg-amber-500',   text: 'text-amber-700',   bg: 'bg-amber-50',   border: 'border-amber-100'  },
    PACKED:             { dot: 'bg-purple-500',  text: 'text-purple-700',  bg: 'bg-purple-50',  border: 'border-purple-100' },
    IN_TRANSIT:         { dot: 'bg-blue-500',    text: 'text-blue-700',    bg: 'bg-blue-50',    border: 'border-blue-100'   },
    ARRIVED:            { dot: 'bg-emerald-500', text: 'text-emerald-700', bg: 'bg-emerald-50', border: 'border-emerald-100'},
    PORT_CLEARED:       { dot: 'bg-indigo-500',  text: 'text-indigo-700',  bg: 'bg-indigo-50',  border: 'border-indigo-100' },
    DISPATCHED_TO_SITE: { dot: 'bg-cyan-500',    text: 'text-cyan-700',    bg: 'bg-cyan-50',    border: 'border-cyan-100'   },
    WAREHOUSE_STORED:   { dot: 'bg-slate-500',   text: 'text-slate-700',   bg: 'bg-slate-100',  border: 'border-slate-200'  },
};

function StatusBadge({ status }) {
    const s = STATUS_STYLES[status] || { dot: 'bg-slate-400', text: 'text-slate-600', bg: 'bg-slate-50', border: 'border-slate-100' };
    return (
        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-semibold border whitespace-nowrap ${s.bg} ${s.text} ${s.border}`}>
            <span className={`w-1.5 h-1.5 rounded-full ${s.dot} shrink-0`} />
            {status?.replace(/_/g, ' ') || 'Unknown'}
        </span>
    );
}

function ShipmentCard({ item, onClick, countryMap }) {
    const units = item.units?.length ?? item.expected_quantity ?? 0;
    const eta = item.expected_arrival_date
        ? new Date(item.expected_arrival_date).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })
        : null;
    const created = item.created_date
        ? new Date(item.created_date).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })
        : null;

    return (
        <div
            onClick={onClick}
            className="bg-white border border-slate-100 rounded-2xl p-5 shadow-sm hover:shadow-md hover:border-indigo-200 transition-all cursor-pointer group"
        >
            {/* Top row */}
            <div className="flex items-start justify-between gap-2 mb-3">
                <div className="w-9 h-9 bg-indigo-50 rounded-xl flex items-center justify-center shrink-0 group-hover:bg-indigo-600 transition-colors">
                    <Truck size={16} className="text-indigo-600 group-hover:text-white transition-colors" />
                </div>
                <StatusBadge status={item.status} />
            </div>
            {/* Code + date */}
            <div className="mb-4">
                <p className="text-sm font-bold text-slate-900 group-hover:text-indigo-600 transition-colors leading-tight">
                    {item.shipment_code}
                </p>
                {created && (
                    <p className="text-[10px] text-slate-400 font-medium mt-0.5">{created}</p>
                )}
            </div>

            {/* Route */}
            <div className="flex items-center gap-2 mb-4 bg-slate-50 rounded-xl px-3 py-2.5 border border-slate-100">
                <div className="flex items-center gap-1.5 min-w-0">
                    <Globe size={12} className="text-indigo-400 shrink-0" />
                    <span className="text-xs font-semibold text-slate-700 truncate">
                        {item.origin_country?.name || countryMap[item.origin_country_id] || countryMap[item.origin_country?.id] || '—'}
                    </span>
                </div>
                <ArrowRight size={12} className="text-slate-300 shrink-0 mx-1" />
                <div className="flex items-center gap-1.5 min-w-0">
                    <MapPin size={12} className="text-emerald-500 shrink-0" />
                    <span className="text-xs font-semibold text-slate-700 truncate">
                        {item.destination_country?.name || countryMap[item.destination_country_id] || countryMap[item.destination_country?.id] || '—'}
                    </span>
                </div>
            </div>

            {/* Footer stats */}
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <div className="flex items-center gap-1.5">
                        <Package size={12} className="text-slate-400" />
                        <span className="text-xs text-slate-500 font-medium">{units} units</span>
                    </div>
                    {eta && (
                        <div className="flex items-center gap-1.5">
                            <Clock size={12} className="text-slate-400" />
                            <span className="text-xs text-slate-500 font-medium">ETA {eta}</span>
                        </div>
                    )}
                </div>
                <div className="w-7 h-7 rounded-lg border border-slate-100 bg-white flex items-center justify-center group-hover:bg-indigo-50 group-hover:border-indigo-100 transition-colors">
                    <ArrowRight size={12} className="text-slate-400 group-hover:text-indigo-600 transition-colors" />
                </div>
            </div>
        </div>
    );
}

export default function ShipmentsPage() {
    const router = useRouter();
    const [data, setData] = useState([]);
    const [countryMap, setCountryMap] = useState({});
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');
    const [error, setError] = useState(null);
    const [isCreateModalVisible, setIsCreateModalVisible] = useState(false);

    const fetchData = async () => {
        try {
            setError(null);
            const [shipmentsRes, countriesRes] = await Promise.all([
                apiService.get('/shipments/?page=1&size=100'),
                apiService.get('/master/countries?page=1&size=100'),
            ]);
            setData(shipmentsRes.items || []);
            const map = {};
            (countriesRes.items || []).forEach(c => { map[c.id] = c.name; });
            setCountryMap(map);
        } catch {
            setError('Failed to load shipments');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => { fetchData(); }, []);

    const filteredData = data.filter(item =>
        item.shipment_code?.toLowerCase().includes(searchQuery.toLowerCase())
    );

    if (loading) return (
        <div className="flex flex-col items-center justify-center min-h-[400px]">
            <Loader2 className="w-7 h-7 text-indigo-600 animate-spin mb-3" />
            <p className="text-slate-400 text-[10px] font-semibold tracking-[2px] uppercase">Loading Shipments</p>
        </div>
    );

    return (
        <div className="animate-fade-in pb-10">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                <div>
                    <h1 className="text-xl font-bold text-slate-900 tracking-tight mb-0.5">Shipments</h1>
                    <p className="text-slate-400 text-xs">{data.length} total records</p>
                </div>
                <div className="flex items-center gap-2.5">
                    <div className="relative">
                        <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                        <input
                            className="h-9 w-52 bg-white border border-slate-200 rounded-xl pl-9 pr-3 text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-500/10 transition-all outline-none"
                            placeholder="Search shipment code..."
                            value={searchQuery}
                            onChange={e => setSearchQuery(e.target.value)}
                        />
                    </div>
                    <button
                        onClick={() => setIsCreateModalVisible(true)}
                        className="h-9 px-4 bg-indigo-600 hover:bg-indigo-700 active:scale-95 rounded-xl flex items-center gap-1.5 transition-all shadow-md shadow-indigo-600/20"
                    >
                        <Plus size={14} className="text-white" />
                        <span className="text-white text-xs font-semibold whitespace-nowrap">New Shipment</span>
                    </button>
                </div>
            </div>

            {error && (
                <div className="mb-5 px-4 py-3 bg-rose-50 border border-rose-100 rounded-xl text-xs text-rose-600 font-medium">{error}</div>
            )}

            {filteredData.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-20 bg-white border border-dashed border-slate-200 rounded-2xl">
                    <Box size={20} className="text-slate-300 mb-3" />
                    <p className="text-slate-700 font-semibold text-sm">No shipments found</p>
                    <p className="text-slate-400 text-xs mt-1">Create a shipment to get started</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                    {filteredData.map(item => (
                        <ShipmentCard
                            key={item.id}
                            item={item}
                            countryMap={countryMap}
                            onClick={() => router.push(`/shipments/${item.id}`)}
                        />
                    ))}
                </div>
            )}

            <CreateShipmentModal
                visible={isCreateModalVisible}
                onClose={() => setIsCreateModalVisible(false)}
                onSuccess={() => { setIsCreateModalVisible(false); fetchData(); }}
            />
        </div>
    );
}
