'use client';

import {
    AlertTriangle,
    Camera,
    Check,
    CheckCircle2,
    ChevronRight,
    Eye,
    FileText,
    Image as ImageIcon,
    Inbox,
    Loader2,
    Paperclip,
    Shield,
    Target,
    Trash2,
    Trophy,
    UploadCloud,
    X
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import apiService from '../services/apiService';
import { BESS_STAGES } from '../constants/status';
import { generateHandoverHtml } from '../utils/htmlTemplateGenerator';

const PRE_DELIVERY_FALLBACK_ITEMS = [
    {
        checklist_template_id: 50,
        stage: "PRE_DELIVERY",
        item_text: "Unit serial number and model verified against dispatch order",
        description: "Confirm BESS unit serial number, model (VC-125-261), and rated capacity match the dispatch order and customer purchase order before loading.",
        is_mandatory: true,
        requires_photo: false,
        order_index: 0
    },
    {
        checklist_template_id: 51,
        stage: "PRE_DELIVERY",
        item_text: "Physical exterior inspection completed — no damage, dents, or paint defects",
        description: "Inspect all four sides, top, and base of the cabinet. Check for dents, cracks, corrosion, loose panels, and paint damage. Any transit damage must be photographed and reported before dispatch.",
        is_mandatory: true,
        requires_photo: true,
        order_index: 1
    },
    {
        checklist_template_id: 52,
        stage: "PRE_DELIVERY",
        item_text: "Internal connections and components securement check",
        description: "Verify all internal cables, busbars, modules, and fasteners are securely tightened. Check for any loose parts or debris inside the cabinet.",
        safety_warning: "Ensure all power sources are isolated before touching internal components.",
        is_mandatory: true,
        requires_photo: false,
        order_index: 2
    },
    {
        checklist_template_id: 53,
        stage: "PRE_DELIVERY",
        item_text: "Door seals and locks functional",
        description: "Check all door gaskets for integrity. Ensure all locking mechanisms operate smoothly and provide a secure seal.",
        is_mandatory: true,
        requires_photo: false,
        order_index: 3
    },
    {
        checklist_template_id: 54,
        stage: "PRE_DELIVERY",
        item_text: "Lifting points and base frame inspection",
        description: "Inspect all lifting eyes and the base frame for structural integrity. Ensure there is no damage to points used for crane or forklift loading.",
        is_mandatory: true,
        requires_photo: true,
        order_index: 4
    },
    {
        checklist_template_id: 55,
        stage: "PRE_DELIVERY",
        item_text: "Touch-up paint kit and loose accessories included",
        description: "Verify that all required loose items (touch-up paint, keys, documentation pouch, extra fuses) are packed with the unit.",
        is_mandatory: true,
        requires_photo: false,
        order_index: 5
    }
];

const SITE_STAGES = [
    { key: BESS_STAGES.PRE_DELIVERY, label: 'Pre-Delivery', color: 'indigo' },
    { key: BESS_STAGES.SITE_ARRIVED, label: 'Site Arrived', color: 'blue' },
    { key: BESS_STAGES.PRE_INSTALLATION, label: 'Pre-Installation', color: 'sky' },
    { key: BESS_STAGES.CIVIL_INSTALLATION, label: 'Civil Installation', color: 'cyan' },
    { key: BESS_STAGES.DC_INSTALLATION, label: 'DC Installation', color: 'emerald' },
    { key: BESS_STAGES.AC_INSTALLATION, label: 'AC Installation', color: 'green' },
    { key: BESS_STAGES.POST_INSTALLATION, label: 'Post-Installation', color: 'teal' },
    { key: BESS_STAGES.PRE_COMMISSION, label: 'Pre-Commission', color: 'amber' },
    { key: BESS_STAGES.COLD_COMMISSION, label: 'Cold Commission', color: 'orange' },
    { key: BESS_STAGES.HOT_COMMISSION, label: 'Hot Commission', color: 'rose' },
    { key: BESS_STAGES.FINAL_ACCEPTANCE, label: 'Final Acceptance', color: 'purple' },
];

const ALL_BESS_STAGES = Object.values(BESS_STAGES);

export default function ChecklistModal({ visible, onClose, bessUnitId, assignmentId, currentStage, onStatusUpdate }) {
    const [activeStage, setActiveStage] = useState(null);
    const [items, setItems] = useState([]);
    const [loading, setLoading] = useState(false);
    const [submitting, setSubmitting] = useState(null);
    const [formData, setFormData] = useState({});
    const [error, setError] = useState(null);
    const [transitioning, setTransitioning] = useState(false);
    const [stageCerts, setStageCerts] = useState([]);

    const [stageCert, setStageCert] = useState({
        name: '',
        file: null,
        fileName: '',
        notes: '',
        loading: false
    });

    const fileInputRef = useRef(null);
    const photoInputRef = useRef(null);
    const currentPhotoId = useRef(null);

    useEffect(() => {
        if (visible && currentStage) {
            setError(null);
            const stageExists = SITE_STAGES.some(s => s.key === currentStage);
            setActiveStage(stageExists ? currentStage : BESS_STAGES.PRE_DELIVERY);
        }
    }, [visible, currentStage]);

    const fetchStageCerts = useCallback(async () => {
        if (!bessUnitId || !activeStage) return;
        try {
            const response = await apiService.get(`/bess/${bessUnitId}/certificates/`);
            const allCerts = response.items || (Array.isArray(response) ? response : []);
            setStageCerts(allCerts.filter(c => c.stage === activeStage));
        } catch (err) {
            console.error('Failed to fetch stage certificates:', err);
        }
    }, [bessUnitId, activeStage]);

    const fetchChecklist = useCallback(async () => {
        if (!bessUnitId || !activeStage) return;
        setLoading(true);
        try {
            setError(null);
            const response = await apiService.get(`/bess/${bessUnitId}/checklist/${activeStage}/`);
            let list = Array.isArray(response) ? response : [];

            if (activeStage === BESS_STAGES.PRE_DELIVERY && list.length === 0) {
                list = PRE_DELIVERY_FALLBACK_ITEMS;
            }

            setItems(list);
            const initial = {};
            list.forEach((item) => {
                initial[item.checklist_template_id] = {
                    notes: item.notes || '',
                    photo_url: item.photo_url || '',
                    is_checked: item.is_checked || false,
                };
            });
            setFormData(initial);
        } catch (err) {
            if (err.response?.status === 404 && activeStage === BESS_STAGES.PRE_DELIVERY) {
                setItems(PRE_DELIVERY_FALLBACK_ITEMS);
            } else {
                setError('Failed to load checklist');
            }
        } finally {
            setLoading(false);
        }
    }, [bessUnitId, activeStage]);

    useEffect(() => {
        if (visible && bessUnitId && activeStage) {
            fetchChecklist();
            fetchStageCerts();
        }
    }, [visible, bessUnitId, activeStage, fetchChecklist, fetchStageCerts]);

    const updateField = (templateId, field, value) => {
        setFormData(prev => ({
            ...prev,
            [templateId]: { ...prev[templateId], [field]: value },
        }));
    };

    const performSmartTransition = async (toStage, reason = 'checklist completion') => {
        if (!toStage || transitioning) return;
        setTransitioning(true);
        try {
            const bessRes = await apiService.get(`/bess/${bessUnitId}`);
            let stepStage = bessRes.current_stage || bessRes.status;

            if (stepStage === toStage) return;

            const startIndex = ALL_BESS_STAGES.indexOf(stepStage);
            const endIndex = ALL_BESS_STAGES.indexOf(toStage);

            if (startIndex === -1 || endIndex === -1 || startIndex >= endIndex) {
                await apiService.patch(`/bess/${bessUnitId}/transition`, {
                    to_stage: toStage,
                    notes: `Transitioned to ${toStage?.replace(/_/g, ' ')} via ${reason}.`
                });
            } else {
                for (let i = startIndex + 1; i <= endIndex; i++) {
                    const nextStep = ALL_BESS_STAGES[i];
                    await apiService.patch(`/bess/${bessUnitId}/transition`, {
                        to_stage: nextStep,
                        notes: `Sequential step to ${nextStep?.replace(/_/g, ' ')} reached via ${reason}.`
                    });
                }
            }

            if (onStatusUpdate) onStatusUpdate(toStage);
        } catch (err) {
            const detail = err.response?.data?.detail || err.message;
            console.warn(`Transition Note: ${detail}`);
        } finally {
            setTransitioning(false);
        }
    };

    const handleSubmitItem = async (item) => {
        const fd = formData[item.checklist_template_id] || {};
        const hasPhoto = fd.photo_url || item.photo_url;
        const hasNotes = fd.notes || item.notes;

        if (item.is_mandatory && item.requires_photo && !hasPhoto) {
            setError('Photographic evidence required for this task node.');
            return;
        }

        if (item.is_mandatory && !item.requires_photo && !hasNotes) {
            setError('Mandatory observation notes required for this segment.');
            return;
        }

        setSubmitting(item.checklist_template_id);
        setError(null);
        try {
            await apiService.patch(`/bess/${bessUnitId}/checklist/${item.checklist_template_id}`, {
                is_checked: true,
                notes: fd.notes || '',
                photo_url: fd.photo_url || '',
            });

            if (activeStage && activeStage !== currentStage) {
                await performSmartTransition(activeStage, 'first checklist item completion');
            } else {
                const updatedItemsRes = await apiService.get(`/bess/${bessUnitId}/checklist/${activeStage}/`);
                const updatedItems = Array.isArray(updatedItemsRes) ? updatedItemsRes : (updatedItemsRes?.items || []);
                const isNowDone = updatedItems.length > 0 && updatedItems.every(i => i.is_checked);

                if (isNowDone) {
                    const currentIdx = SITE_STAGES.findIndex(s => s.key === activeStage);
                    if (currentIdx !== -1 && currentIdx < SITE_STAGES.length - 1) {
                        const nextStage = SITE_STAGES[currentIdx + 1].key;
                        await performSmartTransition(nextStage, `completing all items in ${activeStage}`);
                    }
                }
            }
            fetchChecklist();
        } catch (err) {
            setError('Archive failure: Task synchronization compromised.');
        } finally {
            setSubmitting(null);
        }
    };

    const handleOpenFile = (url) => {
        if (!url) return;
        let absoluteUrl = url;
        if (!url.startsWith('http')) {
            const apiUrl = process.env.NEXT_PUBLIC_API_URL;
            const baseUrl = apiUrl.split('/api/v1')[0];
            absoluteUrl = `${baseUrl}${url.startsWith('/') ? '' : '/'}${url}`;
        }
        window.open(absoluteUrl, '_blank');
    };

    const handlePhotoCapture = async (e) => {
        const file = e.target.files?.[0];
        if (!file || !currentPhotoId.current) return;

        setLoading(true);
        try {
            const uploadFd = new FormData();
            uploadFd.append('file', file);
            uploadFd.append('folder', `bess/${bessUnitId}/checklist`);

            const res = await apiService.post('/uploads/checklist-photo', uploadFd, {
                'Content-Type': 'multipart/form-data',
            });
            updateField(currentPhotoId.current, 'photo_url', res.file_url);
        } catch (err) {
            setError('Optical data upload failed.');
        } finally {
            setLoading(false);
            currentPhotoId.current = null;
        }
    };

    const handleDocPick = (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        setStageCert(prev => ({
            ...prev,
            file,
            fileName: file.name,
            name: prev.name || file.name.split('.')[0]
        }));
    };

    const handleStageCertSubmit = async () => {
        if (!stageCert.file) return;
        setStageCert(prev => ({ ...prev, loading: true }));
        try {
            const uploadFd = new FormData();
            uploadFd.append('file', stageCert.file);
            uploadFd.append('folder', `bess/${bessUnitId}/certificates`);

            const uploadRes = await apiService.post('/uploads/document', uploadFd, {
                'Content-Type': 'multipart/form-data',
            });

            await apiService.post(`/bess/${bessUnitId}/certificates/`, {
                stage: activeStage,
                certificate_name: stageCert.name || `${activeStage} Document`,
                certificate_url: uploadRes.file_url,
                notes: stageCert.notes
            });

            if (activeStage && activeStage !== currentStage) {
                await performSmartTransition(activeStage, 'stage documentation upload');
            }

            setStageCert({ name: '', file: null, fileName: '', notes: '', loading: false });
            fetchStageCerts();
        } catch (err) {
            setError('Certification archive failed.');
            setStageCert(prev => ({ ...prev, loading: false }));
        }
    };

    const generateHandoverDoc = async () => {
        setStageCert(prev => ({ ...prev, loading: true }));
        try {
            const dataResponse = await apiService.get(`/bess/${bessUnitId}/handover-document/data`);
            const apiUrl = process.env.NEXT_PUBLIC_API_URL;
            const baseUrl = apiUrl.replace('/api/v1', '');
            const htmlContent = generateHandoverHtml(dataResponse, baseUrl);

            const printWindow = window.open('', '_blank');
            if (printWindow) {
                printWindow.document.write(htmlContent);
                printWindow.document.close();
                setTimeout(() => {
                    printWindow.print();
                }, 500);
            }
        } catch (err) {
            setError('Handover document generation failure.');
        } finally {
            setStageCert(prev => ({ ...prev, loading: false }));
        }
    };

    if (!visible) return null;

    const completedCount = items.filter(i => i.is_checked).length;
    const totalCount = items.length;
    const allDone = totalCount > 0 && completedCount === totalCount;
    const currentStageIndex = SITE_STAGES.findIndex(s => s.key === currentStage);

    return (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 animate-fade-in" onClick={(e) => e.target === e.currentTarget && onClose()}>
            <div className="bg-white w-full max-w-5xl max-h-[90vh] rounded-2xl border border-slate-100 shadow-2xl flex flex-col overflow-hidden">

                {/* Header */}
                <div className="px-5 py-4 border-b border-slate-100 flex justify-between items-center shrink-0">
                    <div className="flex items-center gap-3">
                        <div className="bg-indigo-600 w-9 h-9 rounded-xl flex items-center justify-center shadow-md shadow-indigo-600/25 shrink-0">
                            <CheckCircle2 size={16} className="text-white" />
                        </div>
                        <div>
                            <p className="text-sm font-bold text-slate-900">Operational Verification</p>
                            <p className="text-[10px] text-slate-400 font-medium">Deployment Protocol · Field Checklist</p>
                        </div>
                    </div>
                    <button onClick={onClose} className="h-8 w-8 rounded-xl border border-slate-200 flex items-center justify-center text-slate-400 hover:bg-rose-50 hover:text-rose-500 hover:border-rose-200 transition-colors">
                        <X size={15} />
                    </button>
                </div>

                {/* Stage Navigator */}
                <div className="border-b border-slate-100 px-5 py-3 shrink-0">
                    <div className="flex overflow-x-auto no-scrollbar gap-2">
                        {SITE_STAGES.map((stage, index) => {
                            const isActive = activeStage === stage.key;
                            const isPast = index < currentStageIndex;
                            const isCurrent = stage.key === currentStage;
                            return (
                                <button
                                    key={stage.key}
                                    onClick={() => setActiveStage(stage.key)}
                                    className={`shrink-0 px-3 py-2 rounded-xl border transition-all flex items-center gap-2 text-[10px] font-semibold uppercase tracking-wider active:scale-95 ${
                                        isActive ? 'bg-indigo-600 border-indigo-600 text-white shadow-md shadow-indigo-600/20' :
                                        isPast ? 'bg-emerald-50 border-emerald-100 text-emerald-700 hover:border-emerald-300' :
                                        isCurrent ? 'bg-indigo-50 border-indigo-100 text-indigo-700' :
                                        'bg-slate-50 border-slate-100 text-slate-400 hover:border-indigo-200'
                                    }`}
                                >
                                    <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                                        isActive ? 'bg-white' : isPast ? 'bg-emerald-500' : isCurrent ? 'bg-indigo-400' : 'bg-slate-300'
                                    }`} />
                                    {stage.label}
                                </button>
                            );
                        })}
                    </div>
                </div>

                <div className="flex-1 flex overflow-hidden">
                    {/* Left Panel: Tasks */}
                    <div className="flex-1 overflow-y-auto no-scrollbar p-5 space-y-4">
                        {/* Progress Card */}
                        <div className="bg-white border border-slate-100 rounded-2xl p-5 shadow-sm">
                            <div className="flex justify-between items-center mb-3">
                                <div>
                                    <p className="text-[9px] font-semibold text-slate-400 uppercase tracking-widest mb-0.5">Stage Registry Anchor</p>
                                    <h3 className="text-base font-bold text-slate-900">{activeStage?.replace(/_/g, ' ')}</h3>
                                </div>
                                <div className="text-right">
                                    <div className="flex items-baseline gap-1 justify-end">
                                        <span className={`text-2xl font-bold ${allDone ? 'text-emerald-500' : 'text-slate-900'}`}>{completedCount}</span>
                                        <span className="text-slate-400 font-semibold text-sm">/ {totalCount}</span>
                                    </div>
                                    <p className="text-[9px] text-slate-400 font-medium uppercase tracking-wider">Verification Nodes Closed</p>
                                </div>
                            </div>
                            <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                                <div
                                    className={`h-full transition-all duration-700 rounded-full ${allDone ? 'bg-emerald-500' : 'bg-indigo-600'}`}
                                    style={{ width: `${totalCount > 0 ? (completedCount / totalCount) * 100 : 0}%` }}
                                />
                            </div>
                        </div>

                        {error && (
                            <div className="bg-rose-50 border border-rose-100 px-4 py-3 rounded-xl flex items-center gap-3">
                                <AlertTriangle className="text-rose-500 shrink-0" size={15} />
                                <p className="text-rose-700 text-xs font-medium">{error}</p>
                            </div>
                        )}

                        {loading ? (
                            <div className="flex flex-col items-center justify-center py-16">
                                <Loader2 size={28} className="text-indigo-600 animate-spin mb-3" />
                                <p className="text-slate-400 text-[10px] font-semibold uppercase tracking-widest">Loading checklist...</p>
                            </div>
                        ) : items.length === 0 ? (
                            <div className="flex flex-col items-center justify-center py-16 border border-dashed border-slate-200 rounded-2xl">
                                <Inbox size={28} className="text-slate-300 mb-3" />
                                <p className="text-slate-700 font-semibold text-sm">No items for this stage</p>
                                <p className="text-slate-400 text-xs mt-1">No verification parameters defined.</p>
                            </div>
                        ) : (
                            <div className="space-y-3 pb-4">
                                {items.map((item, idx) => {
                                    const isChecked = item.is_checked;
                                    const fd = formData[item.checklist_template_id] || {};
                                    const isSubmittingThis = submitting === item.checklist_template_id;

                                    return (
                                        <div key={item.checklist_template_id} className={`bg-white rounded-2xl border transition-all ${
                                            isChecked ? 'border-emerald-100 bg-emerald-50/20' : 'border-slate-100 hover:border-indigo-100'
                                        }`}>
                                            <div className="p-4">
                                                {/* Item header */}
                                                <div className="flex items-start gap-3 mb-3">
                                                    <div className={`w-7 h-7 shrink-0 rounded-lg flex items-center justify-center transition-all ${
                                                        isChecked ? 'bg-emerald-500 text-white' : 'bg-slate-50 text-slate-400'
                                                    }`}>
                                                        {isChecked ? <Check size={13} strokeWidth={3} /> : <span className="text-xs font-bold">{idx + 1}</span>}
                                                    </div>
                                                    <div className="flex-1 min-w-0">
                                                        <p className={`text-sm font-semibold leading-snug ${isChecked ? 'text-slate-500 line-through' : 'text-slate-900'}`}>
                                                            {item.item_text}
                                                        </p>
                                                        <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                                                            {item.is_mandatory && (
                                                                <span className="bg-rose-50 text-rose-500 text-[9px] font-semibold px-2 py-0.5 rounded-full border border-rose-100">Mandatory</span>
                                                            )}
                                                            {item.requires_photo && (
                                                                <span className="bg-blue-50 text-blue-500 text-[9px] font-semibold px-2 py-0.5 rounded-full border border-blue-100">Photo Required</span>
                                                            )}
                                                        </div>
                                                    </div>
                                                </div>

                                                {item.description && (
                                                    <div className="bg-slate-50 px-3 py-2.5 rounded-xl border border-slate-100 mb-3">
                                                        <p className="text-slate-500 text-xs leading-relaxed">{item.description}</p>
                                                    </div>
                                                )}

                                                {item.safety_warning && (
                                                    <div className="bg-amber-50 border border-amber-100 px-3 py-2.5 rounded-xl flex items-start gap-2.5 mb-3">
                                                        <AlertTriangle size={13} className="text-amber-500 mt-0.5 shrink-0" />
                                                        <p className="text-amber-700 text-xs font-medium">{item.safety_warning}</p>
                                                    </div>
                                                )}

                                                {!isChecked ? (
                                                    <div className="space-y-3 pt-2">
                                                        <div>
                                                            <label className="text-[9px] font-semibold text-slate-400 uppercase tracking-wider block mb-1.5">Observation Notes</label>
                                                            <textarea
                                                                value={fd.notes}
                                                                onChange={(e) => updateField(item.checklist_template_id, 'notes', e.target.value)}
                                                                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-slate-900 text-xs font-medium focus:border-indigo-400 focus:bg-white focus:ring-2 focus:ring-indigo-500/10 outline-none transition-all resize-none min-h-[80px]"
                                                                placeholder="Enter observations for this item..."
                                                            />
                                                        </div>

                                                        {(item.requires_photo || fd.photo_url) && (
                                                            <div className="flex gap-3">
                                                                <div className="flex-1">
                                                                    {fd.photo_url ? (
                                                                        <div className="group/img relative rounded-xl overflow-hidden border border-slate-100 aspect-video bg-slate-50">
                                                                            <img src={fd.photo_url} className="w-full h-full object-cover" />
                                                                            <div className="absolute inset-0 flex items-center justify-center gap-2 opacity-0 group-hover/img:opacity-100 transition-all bg-slate-900/40">
                                                                                <button onClick={() => handleOpenFile(fd.photo_url)} className="bg-white text-slate-900 p-2 rounded-lg"><Eye size={14} /></button>
                                                                                <button onClick={() => updateField(item.checklist_template_id, 'photo_url', '')} className="bg-rose-500 text-white p-2 rounded-lg"><Trash2 size={14} /></button>
                                                                            </div>
                                                                        </div>
                                                                    ) : (
                                                                        <div className="h-full min-h-[80px] bg-slate-50 rounded-xl border border-dashed border-slate-200 flex flex-col items-center justify-center text-center">
                                                                            <ImageIcon size={18} className="text-slate-300 mb-1" />
                                                                            <p className="text-slate-300 text-[9px] font-semibold uppercase tracking-wider">No photo attached</p>
                                                                        </div>
                                                                    )}
                                                                </div>
                                                                <button
                                                                    onClick={() => { currentPhotoId.current = item.checklist_template_id; photoInputRef.current?.click(); }}
                                                                    className="w-20 h-20 bg-white border border-slate-200 rounded-xl flex flex-col items-center justify-center gap-1.5 hover:border-indigo-400 hover:bg-indigo-50 transition-all group shrink-0"
                                                                >
                                                                    <Camera size={16} className="text-indigo-500" />
                                                                    <span className="text-[9px] font-semibold text-slate-400 uppercase">Photo</span>
                                                                </button>
                                                            </div>
                                                        )}

                                                        <button
                                                            onClick={() => handleSubmitItem(item)}
                                                            disabled={isSubmittingThis}
                                                            className="w-full h-9 bg-white border border-slate-200 hover:border-indigo-500 hover:text-indigo-600 rounded-xl flex items-center justify-center gap-2 text-xs font-semibold text-slate-600 transition-all active:scale-[0.98] disabled:opacity-50"
                                                        >
                                                            {isSubmittingThis ? <Loader2 size={13} className="text-indigo-600 animate-spin" /> : (
                                                                <>Mark Verified <ChevronRight size={13} /></>
                                                            )}
                                                        </button>
                                                    </div>
                                                ) : (
                                                    <div className="flex items-center justify-between gap-4 pt-3 border-t border-slate-50 mt-1">
                                                        <div className="flex items-center gap-3">
                                                            {item.photo_url && (
                                                                <button onClick={() => handleOpenFile(item.photo_url)} className="w-12 h-12 rounded-xl overflow-hidden border border-slate-100 shrink-0 group relative">
                                                                    <img src={item.photo_url} className="w-full h-full object-cover" />
                                                                    <div className="absolute inset-0 bg-slate-900/20 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                                                        <Eye size={12} className="text-white" />
                                                                    </div>
                                                                </button>
                                                            )}
                                                            <div>
                                                                <div className="flex items-center gap-1.5 mb-0.5">
                                                                    <CheckCircle2 size={12} className="text-emerald-500" />
                                                                    <span className="text-emerald-600 font-semibold text-[10px] uppercase tracking-wider">Verified</span>
                                                                </div>
                                                                {item.notes && <p className="text-slate-400 text-xs italic">"{item.notes}"</p>}
                                                            </div>
                                                        </div>
                                                        <p className="text-slate-400 text-[10px] font-medium shrink-0">{item.checked_at ? new Date(item.checked_at).toLocaleDateString() : '—'}</p>
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </div>

                    {/* Right Panel: Artifacts */}
                    <div className="w-72 bg-slate-50/50 border-l border-slate-100 flex flex-col p-4 overflow-y-auto no-scrollbar shrink-0">
                        <div className="flex items-center gap-2.5 mb-4">
                            <div className="w-7 h-7 bg-indigo-50 rounded-lg flex items-center justify-center">
                                <Shield size={14} className="text-indigo-600" />
                            </div>
                            <p className="text-xs font-semibold text-slate-700 uppercase tracking-wider">Stage Artifacts</p>
                        </div>

                        <div className="space-y-2 mb-5">
                            {stageCerts.length === 0 ? (
                                <div className="py-8 border border-dashed border-slate-200 rounded-xl text-center">
                                    <FileText size={20} className="text-slate-300 mx-auto mb-2" />
                                    <p className="text-slate-400 text-[10px] font-medium">No documents archived</p>
                                </div>
                            ) : (
                                stageCerts.map((cert, i) => (
                                    <button
                                        key={i}
                                        onClick={() => handleOpenFile(cert.certificate_url)}
                                        className="w-full bg-white border border-slate-100 p-3 rounded-xl flex items-center gap-3 hover:border-indigo-200 group transition-all"
                                    >
                                        <div className="w-8 h-8 bg-slate-50 rounded-lg flex items-center justify-center group-hover:bg-indigo-600 transition-colors shrink-0">
                                            <FileText size={13} className="text-slate-400 group-hover:text-white" />
                                        </div>
                                        <div className="text-left flex-1 min-w-0">
                                            <p className="text-slate-800 font-semibold text-xs truncate">{cert.certificate_name}</p>
                                            <p className="text-slate-400 text-[9px] font-medium mt-0.5 uppercase">Stage: {cert.stage?.replace(/_/g, ' ')}</p>
                                        </div>
                                        <ChevronRight size={13} className="text-slate-300 group-hover:text-indigo-500 transition-colors shrink-0" />
                                    </button>
                                ))
                            )}
                        </div>

                        <div className="border-t border-slate-100 pt-4">
                            {activeStage === 'FINAL_ACCEPTANCE' && allDone ? (
                                <div className="bg-indigo-600 p-4 rounded-2xl text-center relative overflow-hidden">
                                    <div className="relative z-10">
                                        <div className="flex items-center justify-center gap-1.5 mb-1">
                                            <Trophy size={14} className="text-white/80" />
                                            <p className="text-white font-bold text-sm">Installation Process Complete!</p>
                                        </div>
                                        <p className="text-indigo-200 text-[10px] font-medium mb-4">Ready for final handover certificate</p>
                                        <button
                                            onClick={generateHandoverDoc}
                                            disabled={stageCert.loading}
                                            className="w-full h-9 bg-white hover:bg-slate-50 text-indigo-600 rounded-xl flex items-center justify-center gap-2 text-xs font-semibold transition-all active:scale-95"
                                        >
                                            {stageCert.loading ? <Loader2 size={13} className="animate-spin" /> : <><Target size={13} /> Generate Handover PDF</>}
                                        </button>
                                    </div>
                                </div>
                            ) : (
                                <div className="space-y-2.5">
                                    <label className="text-[9px] font-semibold text-slate-400 uppercase tracking-wider block">Upload Document</label>
                                    <input
                                        type="text"
                                        placeholder="Document name (e.g. SLD Map)"
                                        value={stageCert.name}
                                        onChange={(e) => setStageCert({...stageCert, name: e.target.value})}
                                        className="w-full bg-white border border-slate-200 rounded-xl px-3 h-9 text-slate-900 text-xs outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-500/10 transition-all"
                                    />
                                    <button
                                        onClick={() => fileInputRef.current?.click()}
                                        className="w-full bg-white border border-slate-200 rounded-xl h-9 flex items-center justify-center gap-2 hover:border-indigo-400 transition-all"
                                    >
                                        <Paperclip size={13} className="text-slate-400" />
                                        <span className="text-xs font-medium text-slate-500">
                                            {stageCert.fileName ? stageCert.fileName.slice(0, 18) + '…' : 'Attach file'}
                                        </span>
                                    </button>
                                    <button
                                        onClick={handleStageCertSubmit}
                                        disabled={!stageCert.file || stageCert.loading}
                                        className="w-full h-9 bg-indigo-600 disabled:bg-slate-200 disabled:text-slate-400 text-white rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition-all shadow-md shadow-indigo-600/20 active:scale-95"
                                    >
                                        {stageCert.loading ? <Loader2 size={13} className="animate-spin" /> : <><UploadCloud size={13} /> Upload</>}
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                <input type="file" ref={fileInputRef} onChange={handleDocPick} className="hidden" accept=".pdf,image/*" />
                <input type="file" ref={photoInputRef} onChange={handlePhotoCapture} className="hidden" accept="image/*" capture="environment" />
            </div>
        </div>
    );
}
