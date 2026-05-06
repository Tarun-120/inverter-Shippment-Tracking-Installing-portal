'use client';

import {
    Activity,
    Barcode,
    BatteryCharging,
    Building2,
    CheckCircle2,
    ChevronLeft,
    ClipboardCheck,
    Cpu,
    FileText,
    Flag,
    Loader2,
    MapPin,
    Ship,
    UserCheck,
    UserX,
    Users,
    Zap,
} from 'lucide-react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import apiService from '../../../services/apiService';
import CertificatesModal from '../../../components/CertificatesModal';
import ChecklistModal from '../../../components/ChecklistModal';
import { ASSIGNMENT_STATUSES, BESS_STAGES, SHIPMENT_STATUSES, SITE_STAGES, STAGE_DISPLAY_LABELS } from '../../../constants/status';
import useAuth from '../../../hooks/useAuth';

const SHIPMENT_STEPS = [
    { key: 'CREATED',           label: 'Created'          },
    { key: 'PACKED',            label: 'Packed'           },
    { key: 'IN_TRANSIT',        label: 'In Transit'       },
    { key: 'ARRIVED',           label: 'Port Arrived'     },
    { key: 'PORT_CLEARED',      label: 'Port Cleared'     },
    { key: 'WAREHOUSE_STORED',  label: 'Warehouse'        },
    { key: 'DISPATCHED_TO_SITE',label: 'Dispatched'       },
];

const STAGE_STYLES = {
    [BESS_STAGES.ACTIVE]:             { dot: 'bg-emerald-500', text: 'text-emerald-700', bg: 'bg-emerald-50' },
    [BESS_STAGES.FINAL_ACCEPTANCE]:   { dot: 'bg-emerald-500', text: 'text-emerald-700', bg: 'bg-emerald-50' },
    [BESS_STAGES.DISPATCHED_TO_SITE]: { dot: 'bg-blue-500',    text: 'text-blue-700',   bg: 'bg-blue-50'    },
    [BESS_STAGES.IN_TRANSIT]:         { dot: 'bg-blue-500',    text: 'text-blue-700',   bg: 'bg-blue-50'    },
    [BESS_STAGES.SHIPMENT_ASSIGNED]:  { dot: 'bg-violet-500',  text: 'text-violet-700', bg: 'bg-violet-50'  },
    [BESS_STAGES.WAREHOUSE_STORED]:   { dot: 'bg-indigo-500',  text: 'text-indigo-700', bg: 'bg-indigo-50'  },
    [BESS_STAGES.PORT_ARRIVED]:       { dot: 'bg-cyan-500',    text: 'text-cyan-700',   bg: 'bg-cyan-50'    },
    [BESS_STAGES.PRE_DELIVERY]:       { dot: 'bg-sky-500',     text: 'text-sky-700',    bg: 'bg-sky-50'     },
    [BESS_STAGES.FACTORY_REGISTERED]: { dot: 'bg-amber-500',   text: 'text-amber-700',  bg: 'bg-amber-50'   },
    default:                           { dot: 'bg-slate-400',   text: 'text-slate-600',  bg: 'bg-slate-50'   },
};

function getStageStyle(stage) {
    return STAGE_STYLES[stage] || STAGE_STYLES.default;
}

function StatusBadge({ stage }) {
    const s = getStageStyle(stage);
    return (
        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-semibold ${s.bg} ${s.text}`}>
            <span className={`w-1.5 h-1.5 rounded-full ${s.dot} shrink-0`} />
            {STAGE_DISPLAY_LABELS[stage] || stage?.replace(/_/g, ' ')}
        </span>
    );
}

function SectionCard({ children, className = '' }) {
    return (
        <div className={`bg-white rounded-2xl border border-slate-100 shadow-sm ${className}`}>
            {children}
        </div>
    );
}

function SectionHeader({ label, action }) {
    return (
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-100">
            <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-widest">{label}</p>
            {action}
        </div>
    );
}

export default function BessDetailsPage() {
    const { id } = useParams();
    const router = useRouter();
    const searchParams = useSearchParams();
    const assignmentId = searchParams.get('assignmentId');
    const initialAssignmentStatus = searchParams.get('assignmentStatus');

    const { hasRole, loading: authLoading } = useAuth();
    const isSiteEngineer = hasRole('SITE_ENGINEER');
    const isSuperAdmin = hasRole('SUPER_ADMIN');

    const [data, setData] = useState(null);
    const [localAssignmentStatus, setLocalAssignmentStatus] = useState(initialAssignmentStatus);
    const [loading, setLoading] = useState(true);
    const [actionLoading, setActionLoading] = useState(null);
    const [error, setError] = useState(null);
    const [checklistVisible, setChecklistVisible] = useState(false);
    const [certsVisible, setCertsVisible] = useState(false);
    const [shipmentData, setShipmentData] = useState(null);
    const [activeAssignment, setActiveAssignment] = useState(null);

    const fetchData = useCallback(async () => {
        try {
            setError(null);
            const response = await apiService.get(`/bess/${id}/`);
            setData(response);
        } catch (err) {
            setError('Unit parameters could not be retrieved');
        } finally {
            setLoading(false);
        }
    }, [id]);

    const fetchShipment = useCallback(async () => {
        try {
            const response = await apiService.get(`/bess/${id}/shipments?page=1&size=1`);
            if (response.items?.length > 0) {
                const assignment = response.items[0];
                setShipmentData(assignment);
                const sId = assignment.shipment_id || assignment.shipment?.id;
                if (sId) {
                    try {
                        const detail = await apiService.get(`/shipments/${sId}`);
                        setShipmentData(prev => ({ ...prev, shipment: detail.shipment || detail }));
                    } catch (e) {}
                }
            }
        } catch (err) {}
    }, [id]);

    const fetchAssignment = useCallback(async () => {
        try {
            let res;
            try {
                res = await apiService.get(`/bess/${id}/assignments/`);
            } catch {
                res = await apiService.get(`/assignments/?bess_unit_id=${id}&page=1&size=10`);
            }
            const list = Array.isArray(res) ? res : (res.items || []);
            if (list.length > 0) {
                setActiveAssignment(list[list.length - 1]);
            }
        } catch {}
    }, [id]);

    useEffect(() => {
        if (!authLoading) {
            fetchData();
            fetchShipment();
            fetchAssignment();
        }
    }, [authLoading, fetchData, fetchShipment, fetchAssignment]);

    const handleAssignmentAction = async (action) => {
        const targetId = assignmentId || activeAssignment?.id;
        if (!targetId) return;
        setActionLoading(action);
        try {
            await apiService.patch(`/assignments/${targetId}/${action}`);
            if (action === 'accept') {
                setLocalAssignmentStatus(ASSIGNMENT_STATUSES.ACCEPTED);
            } else if (action === 'decline') {
                setLocalAssignmentStatus(ASSIGNMENT_STATUSES.DECLINED);
            } else if (action === 'complete') {
                setLocalAssignmentStatus(ASSIGNMENT_STATUSES.COMPLETED);
            }
            fetchData();
            fetchShipment();
            fetchAssignment();
        } catch (err) {
            alert(`Failed to ${action} assignment.`);
        } finally {
            setActionLoading(null);
        }
    };

    if (loading || authLoading) {
        return (
            <div className="flex flex-col items-center justify-center min-h-[400px]">
                <Loader2 className="w-7 h-7 text-indigo-600 animate-spin mb-3" />
                <p className="text-slate-400 text-[10px] font-semibold tracking-[2px] uppercase">Loading Unit</p>
            </div>
        );
    }

    if (error || !data) {
        return (
            <div className="flex flex-col items-center justify-center min-h-[400px]">
                <p className="text-rose-500 font-semibold text-sm mb-4">{error || 'Unit not found'}</p>
                <button onClick={() => router.back()} className="btn-indigo text-sm">Go Back</button>
            </div>
        );
    }

    const linkedShipment = shipmentData?.shipment || data.shipment;
    const shipmentStatus = linkedShipment?.status || shipmentData?.shipment_status;
    const currentAssignmentStatus = localAssignmentStatus || activeAssignment?.status;
    const isAssignedAndAccepted = [ASSIGNMENT_STATUSES.ACCEPTED, ASSIGNMENT_STATUSES.IN_PROGRESS, ASSIGNMENT_STATUSES.COMPLETED].includes(currentAssignmentStatus);
    const isSitePhase = shipmentStatus === SHIPMENT_STATUSES.DISPATCHED_TO_SITE || SITE_STAGES.includes(data.current_stage);
    const assignedEngineerName = activeAssignment?.engineer?.user?.full_name || activeAssignment?.engineer?.full_name;
    const currentStepIndex = shipmentStatus ? SHIPMENT_STEPS.findIndex(s => s.key === shipmentStatus) : -1;

    return (
        <div className="animate-fade-in pb-16">
            {/* Page Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                <div className="flex items-center gap-3">
                    <button
                        onClick={() => router.back()}
                        className="h-8 w-8 flex items-center justify-center rounded-xl border border-slate-200 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors shrink-0"
                    >
                        <ChevronLeft size={16} />
                    </button>
                    <div>
                        <div className="flex items-center gap-2.5 flex-wrap">
                            <h1 className="text-xl font-bold text-slate-900 tracking-tight">{data.serial_number}</h1>
                            <StatusBadge stage={data.current_stage} />
                        </div>
                        <p className="text-[10px] text-slate-400 font-medium uppercase tracking-wider mt-0.5">
                            Asset Registry · Unit Dossier
                        </p>
                    </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                    <button
                        onClick={() => setCertsVisible(true)}
                        className="h-9 px-4 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 font-medium text-xs flex items-center gap-2 transition-colors shadow-sm"
                    >
                        <FileText size={14} className="text-indigo-500" />
                        Compliance Docs
                    </button>
                </div>
            </div>

            {/* Main Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">

                {/* Left column — 2/3 width */}
                <div className="lg:col-span-2 space-y-5">

                    {/* Logistics / Shipment */}
                    {linkedShipment && (
                        <SectionCard>
                            <SectionHeader
                                label="Logistics Module"
                                action={
                                    <span className="text-[10px] font-semibold text-slate-500 bg-slate-50 border border-slate-200 px-2.5 py-1 rounded-full">
                                        {shipmentStatus?.replace(/_/g, ' ') || 'Registered'}
                                    </span>
                                }
                            />
                            <div className="p-5">
                                <div className="flex items-center gap-2 mb-5">
                                    <Ship size={15} className="text-indigo-500 shrink-0" />
                                    <span className="text-sm font-bold text-slate-900">
                                        {linkedShipment.shipment_code || 'MSTR-PENDING'}
                                    </span>
                                </div>

                                {/* Stepper */}
                                <div className="relative">
                                    {/* Track line */}
                                    <div className="absolute top-4 left-0 right-0 h-[2px] bg-slate-100 mx-4" />
                                    <div
                                        className="absolute top-4 left-0 h-[2px] bg-indigo-500 mx-4 transition-all duration-500"
                                        style={{ width: currentStepIndex >= 0 ? `${(currentStepIndex / (SHIPMENT_STEPS.length - 1)) * 92}%` : '0%' }}
                                    />
                                    <div className="relative flex justify-between">
                                        {SHIPMENT_STEPS.map((step, index) => {
                                            const isCompleted = index < currentStepIndex;
                                            const isCurrent = index === currentStepIndex;
                                            return (
                                                <div key={step.key} className="flex flex-col items-center gap-2 flex-1">
                                                    <div className={`w-8 h-8 rounded-full flex items-center justify-center border-2 bg-white z-10 transition-all duration-300 ${
                                                        isCurrent  ? 'border-indigo-600 bg-indigo-600 shadow-md shadow-indigo-600/30' :
                                                        isCompleted ? 'border-indigo-400 bg-white' :
                                                        'border-slate-200 bg-white'
                                                    }`}>
                                                        {isCurrent   ? <Activity size={14} className="text-white" /> :
                                                         isCompleted ? <CheckCircle2 size={14} className="text-indigo-500" /> :
                                                         <div className="w-1.5 h-1.5 rounded-full bg-slate-300" />}
                                                    </div>
                                                    <p className={`text-[9px] font-semibold text-center leading-tight ${
                                                        isCurrent   ? 'text-indigo-600' :
                                                        isCompleted ? 'text-slate-600' :
                                                        'text-slate-300'
                                                    }`}>
                                                        {step.label}
                                                    </p>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            </div>
                        </SectionCard>
                    )}

                    {/* Localization Module */}
                    <SectionCard>
                        <SectionHeader
                            label="Localization Module"
                            action={<MapPin size={14} className="text-slate-300" />}
                        />
                        <div className="p-5 grid grid-cols-1 md:grid-cols-2 gap-5">
                            {/* Left: address */}
                            <div className="space-y-3">
                                <div>
                                    <p className="text-[9px] font-semibold text-slate-400 uppercase tracking-widest mb-2">
                                        Field Address
                                    </p>
                                    <div className="bg-slate-50 rounded-xl border border-slate-100 p-4 min-h-[72px] flex items-center">
                                        <p className="text-slate-700 text-sm font-medium leading-relaxed">
                                            {data.site_address || 'No address assigned'}
                                        </p>
                                    </div>
                                </div>
                                <div className="grid grid-cols-2 gap-2.5">
                                    <div className="bg-slate-50 rounded-xl border border-slate-100 p-3 text-center">
                                        <p className="text-[9px] font-semibold text-slate-400 uppercase tracking-widest mb-1">City</p>
                                        <p className="text-xs font-bold text-slate-800">{data.city?.name || '—'}</p>
                                    </div>
                                    <div className="bg-slate-50 rounded-xl border border-slate-100 p-3 text-center">
                                        <p className="text-[9px] font-semibold text-slate-400 uppercase tracking-widest mb-1">Country</p>
                                        <p className="text-xs font-bold text-slate-800">{data.country?.name || '—'}</p>
                                    </div>
                                </div>
                            </div>

                            {/* Right: warehouse + barcode */}
                            <div className="space-y-3">
                                <div>
                                    <p className="text-[9px] font-semibold text-slate-400 uppercase tracking-widest mb-2">
                                        Storage Facility
                                    </p>
                                    <div className="bg-white rounded-xl border border-slate-100 p-3 flex items-center gap-3 shadow-sm">
                                        <div className="w-9 h-9 bg-amber-50 rounded-xl flex items-center justify-center border border-amber-100 shrink-0">
                                            <Building2 size={16} className="text-amber-500" />
                                        </div>
                                        <div className="min-w-0">
                                            <p className="text-xs font-bold text-slate-800 truncate">
                                                {data.warehouse?.name || 'In-Transit'}
                                            </p>
                                            <p className="text-[9px] text-slate-400 font-medium">Storage node</p>
                                        </div>
                                    </div>
                                </div>

                                {/* Serial barcode card */}
                                <div className="bg-indigo-600 rounded-xl p-4 relative overflow-hidden">
                                    <p className="text-indigo-200 text-[9px] font-semibold uppercase tracking-widest mb-2">
                                        Technical Registry
                                    </p>
                                    <div className="flex items-center gap-2.5">
                                        <Barcode size={18} className="text-white/70 shrink-0" />
                                        <span className="text-white text-sm font-bold tracking-tight">{data.serial_number}</span>
                                    </div>
                                    {/* Decorative */}
                                    <div className="absolute -right-3 -bottom-3 w-16 h-16 rounded-full bg-white/5" />
                                    <div className="absolute -right-1 -bottom-6 w-10 h-10 rounded-full bg-white/5" />
                                </div>
                            </div>
                        </div>
                    </SectionCard>
                </div>

                {/* Right column — 1/3 width */}
                <div className="space-y-5">

                    {/* Site Engineer Assignment Actions */}
                    {isSiteEngineer && (assignmentId || activeAssignment) && (
                        <SectionCard>
                            <SectionHeader label="Site Assignment" />
                            <div className="p-4 space-y-3">
                                {currentAssignmentStatus === ASSIGNMENT_STATUSES.PENDING ? (
                                    <>
                                        <div className="bg-indigo-50 border border-indigo-100 rounded-xl px-4 py-3 text-xs text-indigo-700 font-medium text-center">
                                            Admin has assigned this site to you. Please confirm your acceptance.
                                        </div>
                                        <div className="flex gap-2">
                                            <button
                                                onClick={() => handleAssignmentAction('accept')}
                                                disabled={!!actionLoading}
                                                className="flex-1 h-10 bg-emerald-500 hover:bg-emerald-600 rounded-xl flex items-center justify-center gap-1.5 text-white text-xs font-semibold transition-all disabled:opacity-60"
                                            >
                                                {actionLoading === 'accept' ? <Loader2 size={13} className="animate-spin" /> : <UserCheck size={13} />}
                                                Accept
                                            </button>
                                            <button
                                                onClick={() => handleAssignmentAction('decline')}
                                                disabled={!!actionLoading}
                                                className="flex-1 h-10 bg-rose-50 border border-rose-200 hover:bg-rose-100 rounded-xl flex items-center justify-center gap-1.5 text-rose-600 text-xs font-semibold transition-all disabled:opacity-60"
                                            >
                                                {actionLoading === 'decline' ? <Loader2 size={13} className="animate-spin" /> : <UserX size={13} />}
                                                Decline
                                            </button>
                                        </div>
                                    </>
                                ) : currentAssignmentStatus === ASSIGNMENT_STATUSES.COMPLETED ? (
                                    <div className="bg-emerald-50 border border-emerald-100 rounded-xl px-4 py-3 flex items-center justify-center gap-2">
                                        <CheckCircle2 size={14} className="text-emerald-500" />
                                        <span className="text-xs font-semibold text-emerald-700">Installation Completed</span>
                                    </div>
                                ) : currentAssignmentStatus === ASSIGNMENT_STATUSES.DECLINED ? (
                                    <div className="bg-rose-50 border border-rose-100 rounded-xl px-4 py-3 flex items-center justify-center gap-2">
                                        <UserX size={14} className="text-rose-500" />
                                        <span className="text-xs font-semibold text-rose-700">Assignment Declined</span>
                                    </div>
                                ) : isAssignedAndAccepted ? (
                                    <button
                                        onClick={() => handleAssignmentAction('complete')}
                                        disabled={!!actionLoading}
                                        className="w-full h-10 bg-indigo-600 hover:bg-indigo-700 rounded-xl flex items-center justify-center gap-2 text-white text-xs font-semibold transition-all shadow-md shadow-indigo-600/20 disabled:opacity-60"
                                    >
                                        {actionLoading === 'complete' ? <Loader2 size={13} className="animate-spin" /> : <Flag size={13} />}
                                        Complete Installation
                                    </button>
                                ) : null}
                            </div>
                        </SectionCard>
                    )}

                    {/* Super Admin — Assign to Site Engineer */}
                    {isSuperAdmin && isSitePhase && (
                        <SectionCard>
                            <SectionHeader label="Team Management" />
                            <div className="p-4">
                                {!currentAssignmentStatus ? (
                                    <button
                                        onClick={() => router.push(`/engineers?bessUnitId=${id}`)}
                                        className="w-full h-10 bg-indigo-600 hover:bg-indigo-700 rounded-xl flex items-center justify-center gap-2 text-white text-xs font-semibold transition-all shadow-md shadow-indigo-600/20"
                                    >
                                        <Users size={13} />
                                        Assign to Site Engineer
                                    </button>
                                ) : currentAssignmentStatus === ASSIGNMENT_STATUSES.PENDING ? (
                                    <div className="bg-indigo-50 border border-indigo-100 rounded-xl px-4 py-3 text-center space-y-1">
                                        <p className="text-xs font-bold text-indigo-700">Acceptance Pending</p>
                                        <p className="text-[10px] text-slate-400">Awaiting engineer confirmation</p>
                                    </div>
                                ) : currentAssignmentStatus === ASSIGNMENT_STATUSES.DECLINED ? (
                                    <div className="space-y-2.5">
                                        <div className="bg-rose-50 border border-rose-100 rounded-xl px-4 py-3 text-center">
                                            <p className="text-xs font-bold text-rose-700">Engineer Declined</p>
                                        </div>
                                        <button
                                            onClick={() => router.push(`/engineers?bessUnitId=${id}`)}
                                            className="w-full h-10 bg-slate-900 hover:bg-slate-800 rounded-xl flex items-center justify-center gap-2 text-white text-xs font-semibold transition-all"
                                        >
                                            <Users size={13} />
                                            Re-assign Engineer
                                        </button>
                                    </div>
                                ) : currentAssignmentStatus === ASSIGNMENT_STATUSES.COMPLETED ? (
                                    <div className="bg-emerald-50 border border-emerald-100 rounded-xl px-4 py-3 flex items-center justify-center gap-2">
                                        <CheckCircle2 size={14} className="text-emerald-500" />
                                        <span className="text-xs font-semibold text-emerald-700">Installation Completed</span>
                                    </div>
                                ) : isAssignedAndAccepted ? (
                                    <div className="bg-emerald-50 border border-emerald-100 rounded-xl px-4 py-3 text-center space-y-1">
                                        <div className="flex items-center justify-center gap-1.5 mb-1">
                                            <UserCheck size={13} className="text-emerald-500" />
                                            <p className="text-xs font-bold text-emerald-700">Accepted</p>
                                        </div>
                                        {assignedEngineerName && (
                                            <p className="text-[10px] text-slate-500 font-medium">{assignedEngineerName}</p>
                                        )}
                                    </div>
                                ) : null}
                            </div>
                        </SectionCard>
                    )}

                    {/* Asset Parameters */}
                    <SectionCard>
                        <SectionHeader label="Asset Parameters" />
                        <div className="p-4 space-y-3">
                            {/* Model header */}
                            <div className="flex items-center gap-3 pb-3 border-b border-slate-50">
                                <div className="w-9 h-9 bg-emerald-50 rounded-xl flex items-center justify-center border border-emerald-100 shrink-0">
                                    <Zap size={16} className="text-emerald-500" />
                                </div>
                                <div className="min-w-0">
                                    <p className="text-[9px] font-semibold text-slate-400 uppercase tracking-widest">Model</p>
                                    <p className="text-xs font-bold text-slate-900 truncate">
                                        {data.product_model?.model_number || 'STND-BESS-V1'}
                                    </p>
                                </div>
                            </div>

                            {/* Specs */}
                            <div className="flex items-center justify-between py-2.5 px-3 bg-slate-50 rounded-xl border border-slate-100">
                                <div className="flex items-center gap-2">
                                    <BatteryCharging size={14} className="text-indigo-500" />
                                    <span className="text-xs text-slate-500 font-medium">Capacity</span>
                                </div>
                                <span className="text-xs font-bold text-slate-900">
                                    {data.product_model?.capacity_kwh ?? '—'} kWh
                                </span>
                            </div>

                            <div className="flex items-center justify-between py-2.5 px-3 bg-slate-50 rounded-xl border border-slate-100">
                                <div className="flex items-center gap-2">
                                    <Cpu size={14} className="text-blue-500" />
                                    <span className="text-xs text-slate-500 font-medium">Processor</span>
                                </div>
                                <span className="text-xs font-bold text-slate-900">Nexus-4X</span>
                            </div>

                            {data.product_model?.description && (
                                <p className="text-[11px] text-slate-400 italic leading-relaxed pt-1 border-t border-slate-50">
                                    "{data.product_model.description}"
                                </p>
                            )}
                        </div>
                    </SectionCard>

                    {/* Verification Protocol */}
                    {isAssignedAndAccepted && (
                        <SectionCard className="border-amber-100">
                            <SectionHeader label="Verification Protocol" />
                            <div className="p-4">
                                <button
                                    onClick={() => setChecklistVisible(true)}
                                    className="w-full bg-amber-500 hover:bg-amber-600 h-11 rounded-xl flex items-center justify-center gap-2 text-white text-xs font-semibold transition-all shadow-md shadow-amber-500/20 active:scale-[0.98]"
                                >
                                    <ClipboardCheck size={15} />
                                     Checklist For Installation
                                </button>
                                <p className="text-[9px] text-slate-400 text-center mt-2.5 font-medium">
                                    Required for phase progression
                                </p>
                            </div>
                        </SectionCard>
                    )}
                </div>
            </div>

            <ChecklistModal
                visible={checklistVisible}
                onClose={() => setChecklistVisible(false)}
                bessUnitId={data.id}
                assignmentId={assignmentId || activeAssignment?.id}
                currentStage={data.current_stage}
                onStatusUpdate={() => { fetchData(); fetchShipment(); }}
            />
            <CertificatesModal
                visible={certsVisible}
                onClose={() => setCertsVisible(false)}
                bessUnitId={data.id}
                shipmentId={linkedShipment?.id}
                serialNumber={data.serial_number}
            />
        </div>
    );
}
