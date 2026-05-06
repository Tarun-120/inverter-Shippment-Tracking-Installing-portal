'use client';
import { ArrowRight, LogOut, Search, Box, Calendar, User, ShieldCheck, ChevronRight, Loader2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import apiService from '../../services/apiService';
import authStorage from '../../services/authStorage';
import { BESS_STAGES } from '../../constants/status';
import useAuth from '../../hooks/useAuth';

const getStageColor = (stage) => {
    switch (stage) {
        case BESS_STAGES.FINAL_ACCEPTANCE: case BESS_STAGES.ACTIVE: case BESS_STAGES.PRE_COMMISSION:
        case BESS_STAGES.COLD_COMMISSION: case BESS_STAGES.HOT_COMMISSION: case BESS_STAGES.SITE_ARRIVED:
        case BESS_STAGES.PRE_INSTALLATION: case BESS_STAGES.CIVIL_INSTALLATION: case BESS_STAGES.DC_INSTALLATION:
        case BESS_STAGES.AC_INSTALLATION: case BESS_STAGES.POST_INSTALLATION: return { bg: 'bg-emerald-50', border: 'border-emerald-200', text: 'text-emerald-700', active: 'bg-emerald-500', card: 'border-emerald-100' };
        case BESS_STAGES.PORT_CLEARED: case BESS_STAGES.WAREHOUSE_STORED: case BESS_STAGES.PRE_DELIVERY:
        case BESS_STAGES.DISPATCHED_TO_SITE: return { bg: 'bg-indigo-50', border: 'border-indigo-200', text: 'text-indigo-700', active: 'bg-indigo-500', card: 'border-indigo-100' };
        case BESS_STAGES.PORT_ARRIVED: return { bg: 'bg-indigo-100', border: 'border-indigo-300', text: 'text-indigo-800', active: 'bg-indigo-600', card: 'border-indigo-200' };
        case BESS_STAGES.IN_TRANSIT: return { bg: 'bg-blue-50', border: 'border-blue-200', text: 'text-blue-700', active: 'bg-blue-500', card: 'border-blue-100' };
        case BESS_STAGES.FACTORY_REGISTERED: return { bg: 'bg-amber-50', border: 'border-amber-200', text: 'text-amber-700', active: 'bg-amber-500', card: 'border-amber-100' };
        case BESS_STAGES.SHIPMENT_ASSIGNED: case BESS_STAGES.PACKED: return { bg: 'bg-purple-50', border: 'border-purple-200', text: 'text-purple-700', active: 'bg-purple-500', card: 'border-purple-100' };
        default: return { bg: 'bg-slate-50', border: 'border-slate-200', text: 'text-slate-700', active: 'bg-slate-500', card: 'border-slate-100' };
    }
};

export default function AssignmentsPage() {
    const router = useRouter();
    const { user } = useAuth();
    const [data, setData] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');
    const [error, setError] = useState(null);
    const [profileVisible, setProfileVisible] = useState(false);

    const handleLogout = () => {
        authStorage.removeToken();
        router.push('/login');
    };

    const fetchData = async () => {
        try {
            setError(null);
            const response = await apiService.get('/engineers/my-assignments?page=1&size=20');
            const fetchedItems = response.items || (Array.isArray(response) ? response : []);
            const itemsWithDetails = await Promise.all(
                fetchedItems.map(async (item) => {
                    try {
                        if (item.bess_unit_id) {
                            const bessDetails = await apiService.get(`/bess/${item.bess_unit_id}`);
                            return { ...item, bess_unit: bessDetails };
                        }
                    } catch (e) { }
                    return item;
                })
            );
            setData(itemsWithDetails);
        } catch (err) {
            setError('Operational sync failed - mission parameters unretrievable');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => { fetchData(); }, []);

    const filteredData = data.filter(item => {
        if (!searchQuery) return true;
        const serial = item.bess_unit?.serial_number || '';
        const idString = `BESS ID: ${item.bess_unit_id}`;
        const address = item.bess_unit?.site_address || '';
        const s = searchQuery.toLowerCase();
        return serial.toLowerCase().includes(s) || idString.toLowerCase().includes(s) || address.toLowerCase().includes(s);
    });

    if (loading) return (
        <div className="flex flex-col items-center justify-center min-h-[400px] animate-fade-in">
            <Loader2 className="w-8 h-8 text-emerald-600 animate-spin mb-4" />
            <p className="text-slate-400 font-bold tracking-[2px] text-[10px] uppercase">Compiling Active Assignments</p>
        </div>
    );

    if (error) return (
        <div className="flex flex-col items-center justify-center min-h-[400px]">
            <p className="text-rose-500 font-bold mb-4">{error}</p>
            <button onClick={fetchData} className="btn-indigo">Retry Secure Uplink</button>
        </div>
    );

    return (
        <div className="animate-fade-in space-y-8 pb-10">
            {/* Page Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 px-2">
                <div>
                     <h1 className="text-3xl font-black tracking-tight text-slate-900 mb-1">Active Assignments</h1>
                     <p className="text-slate-500 text-xs font-medium ml-1">Manage and execute your field mission parameters</p>
                </div>
                {user && (
                    <button
                        onClick={() => setProfileVisible(true)}
                        className="group flex items-center gap-4 bg-white border border-slate-200 p-1.5 pr-6 rounded-2xl shadow-sm hover:shadow-lg hover:border-emerald-500/30 transition-all"
                    >
                        <div className="bg-emerald-600 w-10 h-10 rounded-xl flex items-center justify-center shadow-lg shadow-emerald-600/20 group-hover:scale-105 transition-transform">
                            <span className="text-white font-black text-sm">
                                {user.full_name?.charAt(0) || user.email?.charAt(0) || '?'}
                            </span>
                        </div>
                        <div className="text-left hidden sm:block">
                            <p className="text-slate-900 font-black text-xs leading-none mb-1">{user.full_name || 'Site Engineer'}</p>
                            <p className="text-slate-400 text-[9px] font-bold uppercase tracking-widest">{user.roles?.[0]?.replace('_', ' ') || 'Specialist'}</p>
                        </div>
                    </button>
                )}
            </div>

            {/* Toolbar */}
            <div className="flex items-center gap-4 bg-white p-4 border border-slate-200 rounded-2xl shadow-sm">
                <div className="relative group flex-1 max-w-md">
                    <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-emerald-600 transition-colors" />
                    <input
                        className="h-11 w-full bg-slate-50 border border-slate-200 rounded-xl pl-12 pr-4 text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:border-emerald-600/50 focus:bg-white focus:ring-4 focus:ring-emerald-600/5 transition-all outline-none"
                        placeholder="Search mission serial or site..."
                        value={searchQuery}
                        onChange={e => setSearchQuery(e.target.value)}
                    />
                </div>
                <div className="h-8 w-[1px] bg-slate-100"></div>
                <div className="hidden lg:flex items-center gap-2">
                    <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 px-3 py-1 bg-slate-50 border border-slate-200 rounded-lg">
                        {filteredData.length} active project links
                    </span>
                </div>
            </div>

            {/* Assignments Grid */}
            {filteredData.length === 0 ? (
                <div className="py-24 flex flex-col items-center justify-center bg-white border border-slate-200 border-dashed rounded-[3rem]">
                    <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mb-6">
                        <ShieldCheck size={32} className="text-slate-200" />
                    </div>
                    <p className="text-slate-900 font-bold">No active assignments discovered</p>
                    <p className="text-slate-400 text-xs mt-1 italic">Contact system admin for technical task linking.</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                    {filteredData.map(item => {
                        const serialNumber = item.bess_unit?.serial_number || `Unit #${item.bess_unit_id}`;
                        const stage = item.assigned_stage || 'PENDING';
                        const capacity = item.bess_unit?.product_model?.capacity_kwh || 'N/A';
                        const address = item.bess_unit?.site_address || 'Address pending';
                        const color = getStageColor(stage);

                        return (
                             <div
                                key={item.id}
                                onClick={() => router.push(`/bess/${item.bess_unit_id}`)}
                                className={`ledger-card ledger-card-hover p-5 group flex flex-col relative overflow-hidden h-full shadow-slate-200/50 ${color.card}`}
                            >
                                <div className="flex justify-between items-center mb-4">
                                    <div className="w-8 h-8 rounded-full bg-slate-50 flex items-center justify-center border border-slate-100">
                                        <Box size={12} className="text-slate-400" />
                                    </div>
                                    <div className={`flex items-center gap-1.5 px-2 py-0.5 rounded-full border ${color.bg} ${color.border} ${color.text}`}>
                                        <div className={`w-1 h-1 rounded-full ${color.active}`} />
                                        <span className="text-[9px] font-bold uppercase tracking-wider">
                                            {stage.replace('_', ' ')}
                                        </span>
                                    </div>
                                </div>

                                <div className="mb-4">
                                    <p className="text-slate-400 text-[8px] font-semibold uppercase tracking-wider mb-1">Mission Asset</p>
                                    <h3 className="text-[16px] font-bold tracking-tight text-slate-900 group-hover:text-indigo-600 transition-colors leading-tight truncate">
                                        {serialNumber}
                                    </h3>
                                </div>

                                <div className="bg-slate-50/50 rounded-xl p-4 mb-4 border border-slate-100 italic">
                                    <p className="text-slate-400 text-[8px] font-semibold uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                                        <MapPin size={10} className="text-indigo-500" /> Registry
                                    </p>
                                    <p className="text-slate-500 text-[10px] font-medium leading-relaxed line-clamp-2">
                                        {address}
                                    </p>
                                </div>

                                <div className="mt-auto grid grid-cols-2 gap-3 pt-3 border-t border-slate-50/50">
                                    <div className="space-y-0.5">
                                        <p className="text-slate-400 text-[8px] font-semibold uppercase tracking-wider">Loadout</p>
                                        <p className="text-[10px] font-bold text-slate-700">{capacity} kWh</p>
                                    </div>
                                    <div className="space-y-0.5 text-right">
                                        <p className="text-slate-400 text-[8px] font-semibold uppercase tracking-wider">Type</p>
                                        <p className="text-[10px] font-bold text-slate-700 uppercase">Core</p>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}

            {/* Profile Modal */}
            {profileVisible && (
                <div
                    className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center px-6 z-50 animate-fade-in"
                    onClick={() => setProfileVisible(false)}
                >
                    <div
                        className="bg-white w-full max-w-sm rounded-[2.5rem] p-8 border border-slate-200 flex flex-col items-center shadow-2xl animate-scale-up"
                        onClick={e => e.stopPropagation()}
                    >
                        <div className="bg-emerald-600 w-24 h-24 rounded-3xl flex items-center justify-center mb-6 shadow-xl shadow-emerald-600/30">
                            <span className="text-white text-4xl font-black">
                                {user?.full_name?.charAt(0) || user?.email?.charAt(0) || '?'}
                            </span>
                        </div>
                        <h2 className="text-slate-900 text-2xl font-black mb-1 text-center truncate w-full">{user?.full_name || 'Site Engineer'}</h2>
                        <p className="text-slate-400 text-sm mb-6 text-center">{user?.email || 'No email archived'}</p>
                        
                        <div className="bg-emerald-50 px-5 py-2 rounded-full border border-emerald-100 mb-10">
                            <p className="text-emerald-700 text-[10px] font-black tracking-widest uppercase">
                                {user?.roles?.[0]?.replace('_', ' ') || 'FIELD OPERATIONS'}
                            </p>
                        </div>
                        
                        <div className="w-full space-y-3">
                             <button
                                onClick={() => setProfileVisible(false)}
                                className="w-full h-14 bg-slate-50 rounded-2xl flex items-center justify-center border border-slate-200 hover:bg-white hover:border-indigo-600/30 transition-all"
                            >
                                <span className="text-slate-600 font-bold text-sm">Return to Roster</span>
                            </button>
                            <button
                                onClick={handleLogout}
                                className="w-full h-14 bg-rose-50 rounded-2xl flex items-center justify-center gap-3 border border-rose-100 hover:bg-rose-500 hover:border-rose-600 group transition-all"
                            >
                                <LogOut size={20} className="text-rose-500 group-hover:text-white" />
                                <span className="text-rose-600 font-black text-sm uppercase tracking-widest group-hover:text-white">Secure Logout</span>
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
