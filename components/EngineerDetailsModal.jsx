'use client';
import { X, Mail, Shield, Briefcase, Hash, Target, CheckCircle2, AlertCircle, MapPin, Globe } from 'lucide-react';

export default function EngineerDetailsModal({ visible, engineer, onClose }) {
    if (!visible || !engineer) return null;

    const isAvailable = engineer.is_available;
    const initials = (engineer.user?.full_name || '?').split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();

    const SPEC_LABELS = {
        GENERAL: 'General Support',
        DC_ELECTRICAL: 'DC Electrical',
        AC_ELECTRICAL: 'AC Electrical',
        CIVIL: 'Civil Engineering',
        COMMISSIONING: 'System Commissioning',
    };

    return (
        <div
            className="fixed inset-0 z-[9999] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in"
            onClick={onClose}
        >
            <div
                className="bg-white w-full max-w-sm rounded-2xl shadow-2xl border border-slate-100 flex flex-col overflow-hidden"
                onClick={e => e.stopPropagation()}
            >
                {/* Header */}
                <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 shrink-0">
                    <div className="flex items-center gap-2">
                        <Shield size={13} className="text-indigo-500" />
                        <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Engineer Profile</p>
                    </div>
                    <button
                        onClick={onClose}
                        className="h-8 w-8 rounded-xl border border-slate-200 flex items-center justify-center text-slate-400 hover:bg-rose-50 hover:text-rose-500 hover:border-rose-200 transition-colors"
                    >
                        <X size={15} />
                    </button>
                </div>

                {/* Profile hero */}
                <div className="flex flex-col items-center text-center px-6 pt-7 pb-6 border-b border-slate-100">
                    <div className="relative mb-4">
                        <div className={`w-20 h-20 rounded-2xl flex items-center justify-center shadow-lg text-white font-bold text-2xl ${isAvailable ? 'bg-indigo-600 shadow-indigo-600/20' : 'bg-slate-700 shadow-slate-700/20'}`}>
                            {initials}
                        </div>
                        <div className={`absolute -bottom-1.5 -right-1.5 w-7 h-7 rounded-xl border-2 border-white flex items-center justify-center ${isAvailable ? 'bg-emerald-500' : 'bg-rose-500'}`}>
                            {isAvailable
                                ? <CheckCircle2 size={13} className="text-white" />
                                : <AlertCircle size={13} className="text-white" />
                            }
                        </div>
                    </div>

                    <h3 className="text-slate-900 font-bold text-base leading-tight">
                        {engineer.user?.full_name || 'Unknown'}
                    </h3>

                    {engineer.user?.email && (
                        <div className="flex items-center gap-1.5 mt-1">
                            <Mail size={11} className="text-slate-400" />
                            <p className="text-xs text-slate-400 font-medium">{engineer.user.email}</p>
                        </div>
                    )}

                    <span className={`mt-4 inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-semibold border ${isAvailable ? 'bg-emerald-50 border-emerald-100 text-emerald-700' : 'bg-rose-50 border-rose-100 text-rose-700'}`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${isAvailable ? 'bg-emerald-500' : 'bg-rose-500'}`} />
                        {isAvailable ? 'Available' : 'On Assignment'}
                    </span>
                </div>

                {/* Details */}
                <div className="p-5 space-y-2.5">
                    <DetailRow icon={Hash} label="Employee ID" value={engineer.employee_code || '—'} />
                    <DetailRow icon={Briefcase} label="Specialization" value={SPEC_LABELS[engineer.specialization] || engineer.specialization || 'General Support'} />
                    <DetailRow icon={Target} label="Max Concurrent Tasks" value={`${engineer.max_concurrent_assignments ?? 0} assignments`} />
                    {engineer.city?.name && (
                        <DetailRow icon={MapPin} label="City" value={engineer.city.name} />
                    )}
                    {engineer.country?.name && (
                        <DetailRow icon={Globe} label="Country" value={engineer.country.name} />
                    )}
                </div>

                {/* Footer */}
                <div className="px-5 pb-5">
                    <button
                        onClick={onClose}
                        className="w-full h-10 rounded-xl border border-slate-200 bg-white text-slate-600 text-xs font-semibold hover:bg-slate-50 transition-colors"
                    >
                        Close
                    </button>
                </div>
            </div>
        </div>
    );
}

function DetailRow({ icon: Icon, label, value }) {
    return (
        <div className="flex items-center gap-3 bg-slate-50 border border-slate-100 rounded-xl px-4 py-3">
            <div className="w-7 h-7 bg-white border border-slate-100 rounded-lg flex items-center justify-center shrink-0">
                <Icon size={13} className="text-indigo-500" />
            </div>
            <div className="min-w-0">
                <p className="text-[9px] font-semibold text-slate-400 uppercase tracking-wider leading-none mb-0.5">{label}</p>
                <p className="text-xs font-semibold text-slate-900 truncate">{value}</p>
            </div>
        </div>
    );
}
