'use client';
import { Layers, Loader2, Plus, Search, Zap } from 'lucide-react';
import { useEffect, useState } from 'react';
import apiService from '../../services/apiService';
import MasterNavDropdown from '../../components/MasterNavDropdown';
import ProductCreateModal from '../../components/ProductCreateModal';

export default function ProductsPage() {
    const [data, setData] = useState([]);
    const [total, setTotal] = useState(0);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [searchQuery, setSearchQuery] = useState('');
    const [createModalVisible, setCreateModalVisible] = useState(false);

    const fetchData = async () => {
        try {
            setError(null);
            const response = await apiService.get('/master/product-models?page=1&size=100');
            setData(response.items || []);
            setTotal(response.total || 0);
        } catch (err) {
            setError('Failed to load product models');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => { fetchData(); }, []);

    const filteredData = data.filter(item =>
        item.model_number?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.manufacturer?.toLowerCase().includes(searchQuery.toLowerCase())
    );

    if (loading) return (
        <div className="flex flex-col items-center justify-center min-h-[400px]">
            <Loader2 className="w-7 h-7 text-indigo-600 animate-spin mb-3" />
            <p className="text-slate-400 text-[10px] font-semibold tracking-[2px] uppercase">Loading Products</p>
        </div>
    );

    return (
        <div className="animate-fade-in pb-10">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                <div>
                    <div className="flex items-center gap-3 mb-1">
                        <h1 className="text-xl font-bold text-slate-900 tracking-tight">Master Data</h1>
                        <MasterNavDropdown currentActiveId="products" />
                    </div>
                    <p className="text-slate-400 text-xs">{total} product model records</p>
                </div>
                <div className="flex items-center gap-2.5">
                    <div className="relative">
                        <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                        <input
                            className="h-9 w-52 bg-white border border-slate-200 rounded-xl pl-9 pr-3 text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-500/10 transition-all outline-none"
                            placeholder="Search model..."
                            value={searchQuery}
                            onChange={e => setSearchQuery(e.target.value)}
                        />
                    </div>
                    <button
                        onClick={() => setCreateModalVisible(true)}
                        className="h-9 px-4 bg-indigo-600 hover:bg-indigo-700 active:scale-95 rounded-xl flex items-center gap-1.5 transition-all shadow-md shadow-indigo-600/20"
                    >
                        <Plus size={14} className="text-white" />
                        <span className="text-white text-xs font-semibold whitespace-nowrap">Add Model</span>
                    </button>
                </div>
            </div>

            {error && (
                <div className="mb-5 px-4 py-3 bg-rose-50 border border-rose-100 rounded-xl text-xs text-rose-600 font-medium">{error}</div>
            )}

            {filteredData.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-20 bg-white border border-dashed border-slate-200 rounded-2xl">
                    <Layers size={20} className="text-slate-300 mb-3" />
                    <p className="text-slate-700 font-semibold text-sm">No product models found</p>
                    <p className="text-slate-400 text-xs mt-1">Add a model to get started</p>
                </div>
            ) : (
                <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden flex flex-col" style={{ maxHeight: 'calc(100vh - 180px)' }}>
                    {/* Fixed header */}
                    <div className="shrink-0">
                        <table className="w-full table-fixed">
                            <colgroup>
                                <col className="w-[220px]" />
                                <col className="w-[130px]" />
                                <col className="w-[160px]" />
                                <col />
                            </colgroup>
                            <thead>
                                <tr className="bg-slate-50 border-b border-slate-100">
                                    <th className="px-5 py-3 text-left text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Model Number</th>
                                    <th className="px-5 py-3 text-left text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Capacity</th>
                                    {/* <th className="px-5 py-3 text-left text-[10px] font-semibold text-slate-400 uppercase tracking-wider hidden sm:table-cell">Description</th> */}
                                    <th className="px-5 py-3 text-left text-[10px] font-semibold text-slate-400 uppercase tracking-wider hidden lg:table-cell">Description</th>
                                </tr>
                            </thead>
                        </table>
                    </div>
                    {/* Scrollable rows */}
                    <div className="overflow-y-auto no-scrollbar flex-1">
                        <table className="w-full table-fixed">
                            <colgroup>
                                <col className="w-[220px]" />
                                <col className="w-[130px]" />
                                <col className="w-[160px]" />
                                <col />
                            </colgroup>
                            <tbody>
                                {filteredData.map(item => (
                                    <tr key={item.id} className="border-b border-slate-50 last:border-0 hover:bg-slate-50/70 transition-colors">
                                        <td className="px-5 py-3.5">
                                            <div className="flex items-center gap-2.5">
                                                <div className="w-7 h-7 bg-indigo-50 rounded-lg flex items-center justify-center shrink-0">
                                                    <Layers size={12} className="text-indigo-500" />
                                                </div>
                                                <span className="text-sm font-semibold text-slate-800 truncate">{item.model_number}</span>
                                            </div>
                                        </td>
                                        <td className="px-5 py-3.5">
                                            <div className="flex items-center gap-1.5">
                                                <Zap size={11} className="text-amber-500" />
                                                <span className="text-xs font-semibold text-slate-700">{item.capacity_kwh} kWh</span>
                                            </div>
                                        </td>
                                        <td className="px-5 py-3.5 hidden sm:table-cell">
                                            <span className="text-xs text-slate-500">{item.manufacturer || '—'}</span>
                                        </td>
                                        <td className="px-5 py-3.5 hidden lg:table-cell">
                                            <span className="text-xs text-slate-400 line-clamp-1">{item.description || '—'}</span>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            <ProductCreateModal
                visible={createModalVisible}
                onClose={() => setCreateModalVisible(false)}
                onSuccess={() => { setCreateModalVisible(false); fetchData(); }}
            />
        </div>
    );
}
