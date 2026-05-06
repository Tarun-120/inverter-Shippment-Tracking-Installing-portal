'use client';
import { ArrowRight, Search, ChevronLeft, Package, Clock, Shield, Loader2, List } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import apiService from '../../../services/apiService';

const STATUS_META = {
    CREATED: { color: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-200', active: 'bg-amber-500' },
    PACKED: { color: 'bg-purple-50', text: 'text-purple-700', border: 'border-purple-200', active: 'bg-purple-500' },
    IN_TRANSIT: { color: 'bg-blue-50', text: 'text-blue-700', border: 'border-blue-200', active: 'bg-blue-500' },
    ARRIVED: { color: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-200', active: 'bg-emerald-500' },
    PORT_CLEARED: { color: 'bg-indigo-50', text: 'text-indigo-700', border: 'border-indigo-200', active: 'bg-indigo-500' },
};

export default function AllShipmentsPage() {
    const router = useRouter();
    const [data, setData] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [searchQuery, setSearchQuery] = useState('');

    const fetchData = async () => {
        setError(null);
        try {
            const response = await apiService.get('/shipments/?page=1&size=100');
            const items = response.items || [];
            items.sort((a, b) => {
                if (a.created_at && b.created_at) return new Date(b.created_at) - new Date(a.created_at);
                return b.id - a.id;
            });
            setData(items);
        } catch (err) {
            setError('Operational sync failed - could not connect to logistics node');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => { fetchData(); }, []);

    const filtered = data.filter(item =>
        (item.shipment_code || '').toLowerCase().includes(searchQuery.toLowerCase())
    );

    if (loading) return (
        <div className="flex flex-col items-center justify-center min-h-[400px] animate-fade-in">
            <Loader2 className="w-8 h-8 text-indigo-600 animate-spin mb-4" />
            <p className="text-slate-400 font-bold tracking-[2px] text-[10px] uppercase">Retrieving Full Manifest Registry</p>
        </div>
    );

    return (
        <div className="animate-fade-in space-y-6">
            {/* Header / Sub-Nav */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-center">
                    <button 
                        onClick={() => router.back()} 
                        className="mr-3 p-2 -ml-2 hover:bg-slate-100 rounded-lg transition-colors"
                    >
                        <ChevronLeft className="w-5 h-5 text-slate-400" />
                    </button>
                    <div>
                        <h1 className="text-xl font-black tracking-tight text-slate-900 flex items-center gap-3">
                           Full Logistics Archive
                        </h1>
                        <p className="text-slate-500 text-[10px] font-black uppercase tracking-[2px]">Master Registry • {data.length} Shipments Synchronized</p>
                    </div>
                </div>
                
                <div className="bg-indigo-50 px-4 py-1.5 rounded-lg border border-indigo-100 flex items-center gap-2">
                    <List size={14} className="text-indigo-600" />
                    <span className="text-indigo-700 text-[10px] font-black uppercase tracking-widest leading-none">Complete Audit Ready</span>
                </div>
            </div>

            {/* List Control Toolbar */}
            <div className="bg-white border border-slate-200 rounded-xl p-4 flex items-center shadow-sm">
                <div className="relative group flex-1 max-w-sm">
                    <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-indigo-500 transition-colors" />
                    <input
                        className="h-9 w-full bg-slate-50 border border-slate-200 rounded-lg pl-10 pr-4 text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:border-indigo-500/50 focus:bg-white focus:ring-4 focus:ring-indigo-500/5 transition-all outline-none"
                        placeholder="Filter by shipment reference..."
                        value={searchQuery}
                        onChange={e => setSearchQuery(e.target.value)}
                    />
                </div>
                <div className="flex-1"></div>
                <p className="text-[10px] font-black uppercase tracking-[2px] text-slate-300">Proprietary VoltCore Bess Logistics</p>
            </div>

            {/* Grid Layout */}
            {filtered.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-32 bg-white border border-slate-200 border-dashed rounded-[3rem]">
                    <Package size={48} className="text-slate-100 mb-6" />
                    <p className="text-slate-400 font-bold text-sm">No matching manifest found</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 pb-10">
                    {filtered.map(item => {
                        const meta = STATUS_META[item.status] || STATUS_META.CREATED;
                        const dateStr = item.created_at
                            ? new Date(item.created_at).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })
                            : `IDX-${item.id}`;
                        
                        return (
                            <div
                                key={item.id}
                                onClick={() => router.push(`/shipments/${item.id}`)}
                                className="card-surface card-surface-hover p-5 group flex flex-col justify-between"
                            >
                                <div className="space-y-4">
                                    <div className="flex items-start justify-between">
                                        <div className="min-w-0 flex-1 mr-4">
                                            <p className="text-slate-400 text-[8px] font-black uppercase tracking-widest mb-1">Manifest Reference</p>
                                            <p className="text-slate-900 font-black text-sm truncate uppercase tracking-tight">{item.shipment_code}</p>
                                        </div>
                                        <div className={`${meta.color} ${meta.border} border px-2 py-0.5 rounded flex items-center gap-1.5 shrink-0`}>
                                            <div className={`w-1 h-1 rounded-full ${meta.active}`} />
                                            <p className={`${meta.text} text-[7px] font-black uppercase tracking-widest`}>{item.status?.replace('_', ' ')}</p>
                                        </div>
                                    </div>
                                    
                                    <div className="bg-slate-50 border border-slate-100 rounded-xl p-3 flex items-center justify-between">
                                        <div className="flex items-center gap-2">
                                            <Clock size={12} className="text-slate-300" />
                                            <span className="text-slate-500 text-[10px] font-bold uppercase tracking-tight">{dateStr}</span>
                                        </div>
                                        <div className="flex items-center gap-3">
                                            <span className="text-[9px] font-black text-slate-400 uppercase tracking-tighter">Qty: {item.expected_quantity ?? '0'}</span>
                                            <Shield size={12} className="text-slate-200" />
                                        </div>
                                    </div>
                                </div>

                                <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between text-slate-400 group-hover:text-indigo-600 transition-colors">
                                    <span className="text-[9px] font-black uppercase tracking-widest">Open Details Registry</span>
                                    <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
