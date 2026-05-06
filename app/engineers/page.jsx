'use client';
import { Plus, Search, UserCheck, Users, MapPin, BadgeCheck, Briefcase, Activity, Loader2, ChevronRight, LayoutDashboard, Filter } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import apiService from '../../services/apiService';
import EngineerCreateModal from '../../components/EngineerCreateModal';
import EngineerDetailsModal from '../../components/EngineerDetailsModal';
import useAuth from '../../hooks/useAuth';

export default function EngineersPage() {
    const router = useRouter();
    const { user, roles, hasRole, hasPermission, loading: authLoading } = useAuth();
    const [data, setData] = useState([]);
    const [stats, setStats] = useState({ total_engineers: 0, busy_count: 0, free_count: 0 });
    const [dashboardData, setDashboardData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');
    const [error, setError] = useState(null);
    const [isCreateModalVisible, setIsCreateModalVisible] = useState(false);
    const [selectedEngineer, setSelectedEngineer] = useState(null);
    const [isDetailsVisible, setIsDetailsVisible] = useState(false);
    const [cityMap, setCityMap] = useState({});

    const fetchData = async () => {
        try {
            setError(null);
            const isAdmin = hasRole('SUPER_ADMIN');
            if (isAdmin) {
                try {
                    const response = await apiService.get('/engineers/overview');
                    const engineers = response.engineers || [];
                    setStats({
                        total_engineers: response.total_engineers ?? engineers.length,
                        busy_count: response.busy_count ?? engineers.filter(e => e.is_busy).length,
                        free_count: response.free_count ?? engineers.filter(e => !e.is_busy).length,
                    });
                    setData(engineers);
                    setDashboardData(null);
                    return;
                } catch (err) {}
            }
            try {
                const dashboardResponse = await apiService.get('/engineers/my-dashboard');
                const isDashboard = dashboardResponse && (dashboardResponse.engineer || dashboardResponse.active_assignments || dashboardResponse.id);
                if (isDashboard) { setDashboardData(dashboardResponse); return; }
            } catch (e) {}
            if (!isAdmin) {
                try {
                    const response = await apiService.get('/engineers/overview');
                    const engineers = response.engineers || [];
                    setStats({
                        total_engineers: response.total_engineers ?? engineers.length,
                        busy_count: response.busy_count ?? engineers.filter(e => e.is_busy).length,
                        free_count: response.free_count ?? engineers.filter(e => !e.is_busy).length,
                    });
                    setData(engineers);
                    setDashboardData(null);
                } catch (err) { setError('Failed to load engineers'); }
            }
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (!authLoading) fetchData();
    }, [authLoading, roles]);

    useEffect(() => {
        const fetchCities = async () => {
            try {
                const allResp = await apiService.get('/master/cities?page=1&size=500');
                const map = {};
                (allResp.items || []).forEach(c => { map[c.id] = c.name; });
                setCityMap(map);
            } catch (err) {}
        };
        fetchCities();
    }, []);

    const filteredData = data.filter(item => {
        const eng = item.engineer || item;
        return (
            eng.user?.full_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
            eng.employee_code?.toLowerCase().includes(searchQuery.toLowerCase()) ||
            eng.specialization?.toLowerCase().includes(searchQuery.toLowerCase())
        );
    });

    if (loading || authLoading) return (
        <div className="flex flex-col items-center justify-center min-h-[400px]">
            <Loader2 className="w-7 h-7 text-indigo-600 animate-spin mb-3" />
            <p className="text-slate-400 text-[10px] font-semibold tracking-[2px] uppercase">Loading Engineers</p>
        </div>
    );

    if (error) return (
        <div className="flex flex-col items-center justify-center min-h-[400px]">
            <p className="text-rose-500 text-sm font-semibold mb-4">{error}</p>
            <button onClick={fetchData} className="btn-indigo text-sm">Retry</button>
        </div>
    );

    if (dashboardData) return <DashboardView data={dashboardData} user={user} router={router} />;

    return (
        <div className="animate-fade-in pb-10">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                <div>
                    <h1 className="text-xl font-bold text-slate-900 tracking-tight mb-0.5">Engineers</h1>
                    <p className="text-slate-400 text-xs">{stats.total_engineers} personnel registered</p>
                </div>
                <div className="flex items-center gap-2.5">
                    <div className="relative">
                        <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                        <input
                            className="h-9 w-52 bg-white border border-slate-200 rounded-xl pl-9 pr-3 text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-500/10 transition-all outline-none"
                            placeholder="Search name or specialization..."
                            value={searchQuery}
                            onChange={e => setSearchQuery(e.target.value)}
                        />
                    </div>
                    {hasPermission('engineer:create') && (
                        <button
                            onClick={() => setIsCreateModalVisible(true)}
                            className="h-9 px-4 bg-indigo-600 hover:bg-indigo-700 active:scale-95 rounded-xl flex items-center gap-1.5 transition-all shadow-md shadow-indigo-600/20"
                        >
                            <Plus size={14} className="text-white" />
                            <span className="text-white text-xs font-semibold whitespace-nowrap">Add Engineer</span>
                        </button>
                    )}
                </div>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-3 gap-3 mb-6">
                {[
                    { label: 'Total',     value: stats.total_engineers, color: 'text-indigo-600', bg: 'bg-indigo-50', icon: Users       },
                    { label: 'On Task',   value: stats.busy_count,      color: 'text-amber-600',  bg: 'bg-amber-50',  icon: Activity    },
                    { label: 'Available', value: stats.free_count,      color: 'text-emerald-600',bg: 'bg-emerald-50',icon: UserCheck   },
                ].map(s => (
                    <div key={s.label} className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 flex items-center gap-3">
                        <div className={`w-9 h-9 ${s.bg} rounded-xl flex items-center justify-center shrink-0`}>
                            <s.icon size={16} className={s.color} />
                        </div>
                        <div>
                            <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">{s.label}</p>
                            <p className="text-xl font-bold text-slate-900">{s.value}</p>
                        </div>
                    </div>
                ))}
            </div>

            {/* Table */}
            {filteredData.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-20 bg-white border border-dashed border-slate-200 rounded-2xl">
                    <Users size={20} className="text-slate-300 mb-3" />
                    <p className="text-slate-700 font-semibold text-sm">No engineers found</p>
                    <p className="text-slate-400 text-xs mt-1">Add an engineer to get started</p>
                </div>
            ) : (
                <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
                    <table className="w-full">
                        <thead>
                            <tr className="bg-slate-50 border-b border-slate-100">
                                <th className="px-5 py-3 text-left text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Name</th>
                                <th className="px-5 py-3 text-left text-[10px] font-semibold text-slate-400 uppercase tracking-wider hidden sm:table-cell">Employee ID</th>
                                <th className="px-5 py-3 text-left text-[10px] font-semibold text-slate-400 uppercase tracking-wider hidden md:table-cell">Specialization</th>
                                <th className="px-5 py-3 text-left text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Status</th>
                                <th className="px-5 py-3 text-left text-[10px] font-semibold text-slate-400 uppercase tracking-wider hidden lg:table-cell">Location</th>
                                <th className="px-5 py-3 text-left text-[10px] font-semibold text-slate-400 uppercase tracking-wider hidden sm:table-cell">Tasks</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredData.map(item => {
                                const eng = item.engineer || item;
                                const isBusy = item.is_busy || !eng.is_available;
                                return (
                                    <tr
                                        key={eng.id || item.id}
                                        onClick={() => { setSelectedEngineer(eng); setIsDetailsVisible(true); }}
                                        className="border-b border-slate-50 last:border-0 hover:bg-slate-50/70 transition-colors cursor-pointer group"
                                    >
                                        <td className="px-5 py-3.5">
                                            <div className="flex items-center gap-2.5">
                                                <div className="w-7 h-7 bg-gradient-to-br from-indigo-500 to-violet-600 rounded-full flex items-center justify-center shrink-0">
                                                    <span className="text-white text-[9px] font-bold">
                                                        {eng.user?.full_name?.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase() || 'E'}
                                                    </span>
                                                </div>
                                                <span className="text-sm font-semibold text-slate-800 group-hover:text-indigo-600 transition-colors">
                                                    {eng.user?.full_name || 'Unknown'}
                                                </span>
                                            </div>
                                        </td>
                                        <td className="px-5 py-3.5 hidden sm:table-cell">
                                            <span className="text-xs font-mono text-slate-500">{eng.employee_code || '—'}</span>
                                        </td>
                                        <td className="px-5 py-3.5 hidden md:table-cell">
                                            <span className="text-xs text-slate-600">{eng.specialization?.replace(/_/g, ' ') || '—'}</span>
                                        </td>
                                        <td className="px-5 py-3.5">
                                            <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-semibold ${!isBusy ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>
                                                <span className={`w-1.5 h-1.5 rounded-full ${!isBusy ? 'bg-emerald-500' : 'bg-amber-500'}`} />
                                                {!isBusy ? 'Available' : 'On Task'}
                                            </span>
                                        </td>
                                        <td className="px-5 py-3.5 hidden lg:table-cell">
                                            <span className="text-xs text-slate-500">{cityMap[eng.city_id] || eng.city?.name || '—'}</span>
                                        </td>
                                        <td className="px-5 py-3.5 hidden sm:table-cell">
                                            <span className="text-xs font-semibold text-slate-700">{item.active_assignments_count || 0}</span>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            )}

            <EngineerCreateModal
                visible={isCreateModalVisible}
                onClose={() => setIsCreateModalVisible(false)}
                onSuccess={() => { setIsCreateModalVisible(false); fetchData(); }}
            />
            <EngineerDetailsModal
                visible={isDetailsVisible}
                engineer={selectedEngineer}
                onClose={() => setIsDetailsVisible(false)}
            />
        </div>
    );
}

function DashboardView({ data, user, router }) {
    const { engineer, active_assignments } = data;
    return (
        <div className="animate-fade-in pb-10 space-y-6">
            {/* Profile card */}
            <div className="bg-white rounded-2xl border border-indigo-100 shadow-sm p-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
                    <div className="flex items-center gap-3">
                        <div className="w-12 h-12 bg-gradient-to-br from-indigo-500 to-violet-600 rounded-2xl flex items-center justify-center shrink-0">
                            <span className="text-white text-base font-bold">
                                {(engineer.user?.full_name || user?.full_name || 'E').split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()}
                            </span>
                        </div>
                        <div>
                            <p className="text-[10px] font-semibold text-indigo-600 uppercase tracking-wider">Team Member</p>
                            <h1 className="text-lg font-bold text-slate-900">{engineer.user?.full_name || user?.full_name}</h1>
                            <p className="text-xs text-slate-400">{engineer.user?.email || user?.email}</p>
                        </div>
                    </div>
                    <span className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold ${engineer.is_available ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' : 'bg-amber-50 text-amber-700 border border-amber-100'}`}>
                        <span className={`w-2 h-2 rounded-full animate-pulse ${engineer.is_available ? 'bg-emerald-500' : 'bg-amber-500'}`} />
                        {engineer.is_available ? 'Available' : 'On Task'}
                    </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {[
                        { icon: BadgeCheck, label: 'Employee ID',   value: engineer.employee_code,                          bg: 'bg-indigo-50', color: 'text-indigo-500' },
                        { icon: Briefcase,  label: 'Specialization',value: engineer.specialization || 'General',             bg: 'bg-blue-50',   color: 'text-blue-500'   },
                        { icon: Activity,   label: 'Max Capacity',  value: `${engineer.max_concurrent_assignments} units`,   bg: 'bg-emerald-50',color: 'text-emerald-500'},
                    ].map((item, i) => (
                        <div key={i} className="flex items-center gap-3 bg-slate-50 rounded-xl p-3 border border-slate-100">
                            <div className={`w-8 h-8 ${item.bg} rounded-lg flex items-center justify-center shrink-0`}>
                                <item.icon size={15} className={item.color} />
                            </div>
                            <div>
                                <p className="text-[9px] font-semibold text-slate-400 uppercase tracking-wider">{item.label}</p>
                                <p className="text-xs font-bold text-slate-800">{item.value}</p>
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            {/* Active assignments */}
            <div>
                <div className="flex items-center justify-between mb-3">
                    <h2 className="text-sm font-bold text-slate-900">Active Assignments</h2>
                    <span className="text-[10px] font-semibold text-slate-400 bg-slate-100 px-2.5 py-1 rounded-full">
                        {active_assignments?.length || 0} tasks
                    </span>
                </div>
                {!active_assignments?.length ? (
                    <div className="flex flex-col items-center justify-center py-16 bg-white border border-dashed border-slate-200 rounded-2xl">
                        <UserCheck size={20} className="text-slate-300 mb-3" />
                        <p className="text-slate-600 font-semibold text-sm">No active assignments</p>
                        <p className="text-slate-400 text-xs mt-1">Assignments will appear here once linked by an admin.</p>
                    </div>
                ) : (
                    <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
                        <table className="w-full">
                            <thead>
                                <tr className="bg-slate-50 border-b border-slate-100">
                                    <th className="px-5 py-3 text-left text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Unit ID</th>
                                    <th className="px-5 py-3 text-left text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Status</th>
                                </tr>
                            </thead>
                            <tbody>
                                {active_assignments.map(a => (
                                    <tr
                                        key={a.id}
                                        onClick={() => router.push(`/bess/${a.bess_unit_id}`)}
                                        className="border-b border-slate-50 last:border-0 hover:bg-slate-50/70 transition-colors cursor-pointer group"
                                    >
                                        <td className="px-5 py-3.5">
                                            <span className="text-sm font-semibold text-slate-800 group-hover:text-indigo-600 transition-colors">Unit #{a.bess_unit_id}</span>
                                        </td>
                                        <td className="px-5 py-3.5">
                                            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-indigo-50 text-indigo-700">
                                                <span className="w-1.5 h-1.5 rounded-full bg-indigo-500" />
                                                {a.status?.replace(/_/g, ' ')}
                                            </span>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    );
}
