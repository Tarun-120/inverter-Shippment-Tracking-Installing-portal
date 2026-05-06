'use client';
import { Battery, Box, Cpu, MapPin, Plus, Search, Zap } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import apiService from '../../services/apiService';
import BessCreateModal from '../../components/BessCreateModal';
import { BESS_STAGES, STAGE_DISPLAY_LABELS } from '../../constants/status';
import useAuth from '../../hooks/useAuth';

const STAGE_STYLES = {
    [BESS_STAGES.ACTIVE]:            { dot: 'bg-emerald-500', text: 'text-emerald-700', bg: 'bg-emerald-50',  border: 'border-emerald-100' },
    [BESS_STAGES.FINAL_ACCEPTANCE]:  { dot: 'bg-emerald-500', text: 'text-emerald-700', bg: 'bg-emerald-50',  border: 'border-emerald-100' },
    [BESS_STAGES.DISPATCHED_TO_SITE]:{ dot: 'bg-blue-500',    text: 'text-blue-700',   bg: 'bg-blue-50',     border: 'border-blue-100'    },
    [BESS_STAGES.IN_TRANSIT]:        { dot: 'bg-blue-500',    text: 'text-blue-700',   bg: 'bg-blue-50',     border: 'border-blue-100'    },
    [BESS_STAGES.SHIPMENT_ASSIGNED]: { dot: 'bg-violet-500',  text: 'text-violet-700', bg: 'bg-violet-50',   border: 'border-violet-100'  },
    [BESS_STAGES.WAREHOUSE_STORED]:  { dot: 'bg-indigo-500',  text: 'text-indigo-700', bg: 'bg-indigo-50',   border: 'border-indigo-100'  },
    [BESS_STAGES.PORT_ARRIVED]:      { dot: 'bg-cyan-500',    text: 'text-cyan-700',   bg: 'bg-cyan-50',     border: 'border-cyan-100'    },
    [BESS_STAGES.PRE_DELIVERY]:      { dot: 'bg-sky-500',     text: 'text-sky-700',    bg: 'bg-sky-50',      border: 'border-sky-100'     },
    [BESS_STAGES.FACTORY_REGISTERED]:{ dot: 'bg-amber-500',   text: 'text-amber-700',  bg: 'bg-amber-50',    border: 'border-amber-100'   },
    default:                          { dot: 'bg-slate-400',   text: 'text-slate-600',  bg: 'bg-slate-50',    border: 'border-slate-100'   },
};

function getStageStyle(stage) {
    return STAGE_STYLES[stage] || STAGE_STYLES.default;
}

function StatusBadge({ stage }) {
    const s = getStageStyle(stage);
    const label = STAGE_DISPLAY_LABELS[stage] || stage?.replace(/_/g, ' ') || 'Unknown';
    return (
        <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-semibold ${s.bg} ${s.text}`}>
            <span className={`w-1.5 h-1.5 rounded-full ${s.dot} shrink-0`} />
            {label}
        </span>
    );
}

function BessCard({ item, onClick }) {
    const s = getStageStyle(item.current_stage);
    const capacity = item.product_model?.capacity_kwh;
    const model = item.product_model?.model_number || 'STD';
    const location = item.site_address || 'No site assigned';

    return (
        <div
            onClick={onClick}
            className={`group relative bg-white rounded-2xl border ${s.border} hover:border-indigo-200 hover:shadow-lg hover:shadow-indigo-500/8 transition-all duration-200 cursor-pointer overflow-hidden`}
        >
            {/* Top accent line */}
            <div className={`h-0.5 w-full ${s.dot} opacity-60`} />

            <div className="p-5">
                {/* Header row */}
                <div className="flex items-start justify-between gap-2 mb-3">
                    <div className="w-8 h-8 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-center shrink-0">
                        <Cpu size={14} className="text-slate-400 group-hover:text-indigo-500 transition-colors" />
                    </div>
                    <StatusBadge stage={item.current_stage} />
                </div>

                {/* Serial number */}
                <div className="mb-3">
                    <p className="text-[9px] font-semibold text-slate-400  tracking-widest mb-0.5">Serial Number</p>
                    <h3 className="text-sm font-bold text-slate-900 group-hover:text-indigo-600 transition-colors leading-tight break-all">
                        {item.serial_number}
                    </h3>
                </div>

                {/* Specs row */}
                <div className="flex items-center gap-3 mb-3">
                    {capacity && (
                        <div className="flex items-center gap-1 bg-slate-50 rounded-lg px-2 py-1">
                            <Zap size={10} className="text-amber-500 shrink-0" />
                            <span className="text-[10px] font-bold text-slate-700">{capacity} kWh</span>
                        </div>
                    )}
                    <div className="flex items-center gap-1 bg-slate-50 rounded-lg px-2 py-1 min-w-0">
                        <Battery size={10} className="text-indigo-400 shrink-0" />
                        <span className="text-[10px] font-bold text-slate-700 break-all">{model}</span>
                    </div>
                </div>

                {/* Location */}
                <div className="flex items-center gap-1.5 pt-2.5 border-t border-slate-50">
                    <MapPin size={10} className="text-slate-300 shrink-0" />
                    <p className="text-[10px] text-slate-400 font-medium truncate">{location}</p>
                </div>
            </div>
        </div>
    );
}

export default function HomePage() {
    const router = useRouter();
    const { hasPermission } = useAuth();
    const [data, setData] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');
    const [error, setError] = useState(null);
    const [createModalVisible, setCreateModalVisible] = useState(false);

    const fetchData = useCallback(async () => {
        try {
            setError(null);
            const response = await apiService.get('/bess/?page=1&size=100');
            setData(response.items || []);
        } catch (err) {
            setError('Failed to synchronize fleet records');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => { fetchData(); }, [fetchData]);

    const filteredData = data.filter(item =>
        item.serial_number?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.site_address?.toLowerCase().includes(searchQuery.toLowerCase())
    );

    if (loading) {
        return (
            <div className="flex flex-col items-center justify-center min-h-[400px]">
                <Loader2 className="w-7 h-7 text-indigo-600 animate-spin mb-3" />
                <p className="text-slate-400 text-[10px] font-bold tracking-[2px] uppercase">Retrieving Assets</p>
            </div>
        );
    }

    return (
        <div className="animate-fade-in">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-7">
                <div>
                    <h1 className="text-xl font-bold tracking-tight text-slate-900 mb-0.5">Fleet Overview</h1>
                    <p className="text-slate-400 text-xs">
                        {filteredData.length} of {data.length} energy storage units
                    </p>
                </div>

                <div className="flex items-center gap-2.5">
                    <div className="relative">
                        <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                        <input
                            className="h-9 w-56 bg-white border border-slate-200 rounded-xl pl-9 pr-3 text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-500/10 transition-all outline-none"
                            placeholder="Search serial or site..."
                            value={searchQuery}
                            onChange={e => setSearchQuery(e.target.value)}
                        />
                    </div>
                    {hasPermission('bess:create') && (
                        <button
                            onClick={() => setCreateModalVisible(true)}
                            className="h-9 px-4 bg-indigo-600 hover:bg-indigo-700 active:scale-95 rounded-xl flex items-center gap-1.5 transition-all shadow-md shadow-indigo-600/20"
                        >
                            <Plus size={14} className="text-white" />
                            <span className="text-white text-xs font-semibold whitespace-nowrap">Add Unit</span>
                        </button>
                    )}
                </div>
            </div>

            {/* Error */}
            {error && (
                <div className="mb-5 px-4 py-3 bg-red-50 border border-red-100 rounded-xl text-xs text-red-600 font-medium">
                    {error}
                </div>
            )}

            {/* Grid */}
            {filteredData.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-20 bg-white border border-dashed border-slate-200 rounded-2xl">
                    <div className="w-12 h-12 bg-slate-50 rounded-full flex items-center justify-center mb-3">
                        <Box size={20} className="text-slate-300" />
                    </div>
                    <p className="text-slate-700 font-semibold text-sm">No units found</p>
                    <p className="text-slate-400 text-xs mt-1">Try a different search term</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-4">
                    {filteredData.map(item => (
                        <BessCard
                            key={item.id}
                            item={item}
                            onClick={() => router.push(`/bess/${item.id}`)}
                        />
                    ))}
                </div>
            )}

            <BessCreateModal
                visible={createModalVisible}
                onClose={() => setCreateModalVisible(false)}
                onSuccess={() => { setCreateModalVisible(false); fetchData(); }}
            />
        </div>
    );
}

function Loader2({ className, ...props }) {
    return (
        <svg
            {...props}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className={`lucide lucide-loader-2 ${className}`}
        >
            <path d="M21 12a9 9 0 1 1-6.219-8.56" />
        </svg>
    );
}
