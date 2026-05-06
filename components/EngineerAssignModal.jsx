'use client';

import { useEffect, useState, useCallback } from 'react';
import { 
    X, 
    Search, 
    UserPlus, 
    CheckCircle2, 
    Zap,
    MapPin,
    AlertCircle,
    Loader2,
    Users,
    ChevronRight,
    SearchX,
    Activity,
    ShieldCheck,
    Box
} from 'lucide-react';
import apiService from '../services/apiService';

export default function EngineerAssignModal({ visible, onClose, engineer, bessUnitId, onSuccess }) {
    const [units, setUnits] = useState([]);
    const [loading, setLoading] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [error, setError] = useState(null);
    const [successMsg, setSuccessMsg] = useState(null);

    const fetchSingleUnit = useCallback(async () => {
        setLoading(true);
        try {
            const response = await apiService.get(`/bess/${bessUnitId}`);
            setUnits([response]);
        } catch (err) {
            console.error('Failed to fetch unit for assignment:', err);
            setError('Operational sync failed - asset data unarchived');
        } finally {
            setLoading(false);
        }
    }, [bessUnitId]);

    const fetchUnits = useCallback(async () => {
        setLoading(true);
        try {
            const response = await apiService.get('/bess/?page=1&size=50');
            setUnits(response.items || []);
        } catch (err) {
            console.error('Failed to fetch units for assignment:', err);
            setError('Registry uplink compromised - fleet data unretrievable');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        if (visible) {
            if (bessUnitId) {
                fetchSingleUnit();
            } else {
                fetchUnits();
            }
            setError(null);
            setSuccessMsg(null);
        }
    }, [visible, bessUnitId, fetchSingleUnit, fetchUnits]);

    const handleAssign = async (unitId) => {
        setSubmitting(true);
        setError(null);
        try {
            await apiService.post(`/bess/${unitId}/assign-engineer`, {
                engineer_id: engineer.id,
                stage: 'SITE_ARRIVED'
            });
            setSuccessMsg('Personnel link established - mission parameters synchronized');
            setTimeout(() => {
                if (onSuccess) onSuccess();
                onClose();
            }, 1200);
        } catch (err) {
            const detail = err.response?.data?.detail;
            const errorMsg = typeof detail === 'string' ? detail : (Array.isArray(detail) ? detail[0]?.msg : JSON.stringify(detail || err.message));
            setError(errorMsg);
        } finally {
            setSubmitting(false);
        }
    };

    if (!visible) return null;

    const filteredUnits = units.filter(u =>
        u.serial_number.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (u.site_address && u.site_address.toLowerCase().includes(searchQuery.toLowerCase()))
    );

    return (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4 lg:p-10 animate-fade-in" onClick={(e) => e.target === e.currentTarget && onClose()}>
            <div className="bg-white w-full max-w-lg rounded-[2.5rem] border border-slate-200 shadow-2xl flex flex-col overflow-hidden animate-scale-up">
                
                {/* Header */}
                <div className="px-8 py-6 border-b border-slate-50 flex justify-between items-center bg-slate-50/50">
                    <div className="flex items-center gap-4">
                        <div className="bg-indigo-600 w-12 h-12 rounded-2xl flex items-center justify-center shadow-lg shadow-indigo-600/20">
                            <UserPlus size={24} className="text-white" />
                        </div>
                        <div>
                            <h2 className="text-slate-900 font-black text-xl tracking-tight uppercase">Strategic Deployment</h2>
                            <p className="text-slate-400 text-[10px] font-black uppercase tracking-[2px] mt-0.5">Personnel Allocation Protocol</p>
                        </div>
                    </div>
                    <button onClick={onClose} className="w-10 h-10 bg-white border border-slate-200 flex items-center justify-center rounded-xl text-slate-300 hover:text-rose-500 hover:border-rose-500 transition-all shadow-sm">
                        <X size={20} />
                    </button>
                </div>

                {/* Technician Profile Card */}
                <div className="px-8 py-8">
                    <div className="bg-indigo-50 border border-indigo-100 p-6 rounded-3xl flex items-center gap-6 group relative overflow-hidden">
                        <div className="absolute top-0 right-0 p-6 opacity-5 group-hover:scale-110 transition-transform">
                            <Activity size={80} className="text-indigo-600" />
                        </div>
                        <div className="w-14 h-14 bg-white rounded-2xl flex items-center justify-center shadow-md relative z-10">
                            <Users size={28} className="text-indigo-600" />
                        </div>
                        <div className="relative z-10">
                            <p className="text-indigo-600/60 text-[10px] font-black uppercase tracking-widest leading-none mb-1.5">Technician Code</p>
                            <h3 className="text-slate-900 font-black text-2xl tracking-tighter leading-none">{engineer?.employee_code}</h3>
                            <div className="flex items-center gap-2 mt-2">
                                <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                                <p className="text-slate-400 text-[9px] font-black uppercase tracking-widest">Awaiting Assignment</p>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Alerts Area */}
                <div className="px-8">
                    {successMsg && (
                        <div className="bg-emerald-50 border border-emerald-100 p-4 rounded-2xl flex items-center gap-4 animate-fade-in shadow-sm">
                            <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
                            <p className="text-emerald-700 text-xs font-black uppercase tracking-wide">{successMsg}</p>
                        </div>
                    )}

                    {error && (
                        <div className="bg-rose-50 border border-rose-100 p-4 rounded-2xl flex items-center gap-4 animate-shake shadow-sm">
                            <AlertCircle className="w-5 h-5 text-rose-500 shrink-0" />
                            <p className="text-rose-700 text-[10px] font-black uppercase leading-tight tracking-wide">{error}</p>
                        </div>
                    )}
                </div>

                {/* Dynamic Content */}
                <div className="flex-1 overflow-y-auto p-8 min-h-[400px]">
                    {loading ? (
                        <div className="h-full flex flex-col items-center justify-center space-y-4">
                            <Loader2 className="w-10 h-10 text-indigo-600 animate-spin" />
                            <p className="text-slate-400 text-[10px] font-black uppercase tracking-[4px]">Accessing Fleet registries...</p>
                        </div>
                    ) : (
                        <div className="h-full">
                            {!bessUnitId && (
                                <div className="space-y-6">
                                    <div className="relative group">
                                        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-300 group-focus-within:text-indigo-500 transition-colors" />
                                        <input 
                                            type="text" 
                                            placeholder="Find unit by serial node..."
                                            value={searchQuery}
                                            onChange={(e) => setSearchQuery(e.target.value)}
                                            className="w-full bg-slate-50 border border-slate-200 rounded-2xl pl-12 pr-4 h-14 text-sm text-slate-900 outline-none focus:border-indigo-500/50 focus:bg-white focus:ring-4 focus:ring-indigo-500/5 transition-all font-bold placeholder:text-slate-300"
                                        />
                                    </div>

                                    {filteredUnits.length === 0 ? (
                                        <div className="py-20 text-center bg-slate-50/50 rounded-[2.5rem] border border-slate-100 border-dashed">
                                            <SearchX className="w-12 h-12 text-slate-200 mx-auto mb-4" />
                                            <p className="text-slate-400 text-[10px] font-black uppercase tracking-widest">No matching units identified</p>
                                        </div>
                                    ) : (
                                        <div className="space-y-3">
                                            {filteredUnits.map((item) => (
                                                <button
                                                    key={item.id}
                                                    onClick={() => handleAssign(item.id)}
                                                    disabled={submitting}
                                                    className="w-full group bg-white hover:bg-slate-50 border border-slate-100 p-5 rounded-3xl flex items-center justify-between transition-all hover:border-indigo-500/30 hover:shadow-lg hover:shadow-indigo-600/5"
                                                >
                                                    <div className="flex items-center gap-5">
                                                        <div className="w-12 h-12 rounded-2xl bg-slate-50 flex items-center justify-center group-hover:bg-indigo-600 group-hover:text-white transition-all shadow-sm">
                                                            <Box size={20} className="text-slate-400 group-hover:text-white" />
                                                        </div>
                                                        <div className="text-left">
                                                            <h4 className="text-slate-900 font-black text-sm tracking-tight">{item.serial_number}</h4>
                                                            <div className="flex items-center gap-1.5 mt-1">
                                                                <MapPin className="w-3 h-3 text-slate-300" />
                                                                <p className="text-slate-400 text-[10px] font-bold italic truncate max-w-[200px]">{item.site_address || 'Address Profile Unarchived'}</p>
                                                            </div>
                                                        </div>
                                                    </div>
                                                    <ChevronRight size={18} className="text-slate-200 group-hover:text-indigo-600 transition-all" />
                                                </button>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            )}

                            {bessUnitId && units.length > 0 && (
                                <div className="h-full flex flex-col items-center justify-center space-y-8 animate-fade-in">
                                    <div className="bg-slate-50 border-2 border-slate-100 p-10 rounded-[3.5rem] w-full text-center relative overflow-hidden group hover:border-indigo-100 transition-colors">
                                        <div className="absolute top-0 right-0 p-8 opacity-[0.03] rotate-12 group-hover:rotate-0 transition-transform duration-1000">
                                            <ShieldCheck size={160} className="text-indigo-600" />
                                        </div>
                                        
                                        <div className="w-20 h-20 bg-indigo-600 rounded-[2.5rem] flex items-center justify-center mx-auto mb-8 shadow-xl shadow-indigo-600/20 group-hover:scale-105 transition-transform">
                                            <Zap size={32} className="text-white" />
                                        </div>
                                        
                                        <p className="text-slate-400 text-[10px] font-black uppercase tracking-[4px] mb-3">Target Deployment Asset</p>
                                        <h3 className="text-slate-900 font-black text-3xl tracking-tighter mb-12">{units[0].serial_number}</h3>

                                        <button
                                            onClick={() => handleAssign(units[0].id)}
                                            disabled={submitting}
                                            className="w-full h-16 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-200 rounded-2xl flex items-center justify-center transition-all group shadow-2xl shadow-indigo-600/20 active:scale-95 text-white"
                                        >
                                            {submitting ? (
                                                <div className="flex items-center gap-3">
                                                    <Loader2 className="w-6 h-6 text-white animate-spin" />
                                                    <span className="text-white font-black uppercase tracking-widest text-xs">Syncing Link...</span>
                                                </div>
                                            ) : (
                                                <>
                                                    <span className="text-white font-black uppercase tracking-[3px] text-xs">Establish Linkage</span>
                                                    <ChevronRight className="w-5 h-5 text-white ml-2 group-hover:translate-x-1 transition-transform" />
                                                </>
                                            )}
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>
                    )}
                </div>

                {/* Footer Status */}
                <div className="bg-slate-50 px-8 py-5 border-t border-slate-100 flex justify-between items-center group">
                    <p className="text-slate-300 text-[10px] font-black uppercase tracking-[4px]">Link Stability: 100%</p>
                    <div className="flex items-center gap-2">
                        <span className="text-slate-400 text-[10px] font-black uppercase tracking-widest">Protocol Index:</span>
                        <span className="text-slate-900 text-[10px] font-black font-mono">#{bessUnitId?.toString().slice(0, 8) || 'GLOBAL'}</span>
                    </div>
                </div>
            </div>
        </div>
    );
}
