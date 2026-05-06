'use client';
import { useEffect, useRef, useState } from 'react';
import {
    X, Truck, CheckCircle2, AlertCircle, Loader2,
    Package, Building2, MapPin, Hash,
    Upload, ChevronDown, ArrowRight, Box
} from 'lucide-react';
import apiService from '../services/apiService';
import { BESS_STAGES } from '../constants/status';

const ALL_BESS_STAGES = Object.values(BESS_STAGES);

const MANDATORY_DOCS = [
    { key: 'shipment_certificate', label: 'Shipment Certificate', placeholder: 'e.g. Bill of Lading' },
    { key: 'shipping_insurance',   label: 'Shipping Insurance',   placeholder: 'e.g. Insurance Policy' },
];

const STATUSES = [
    { key: 'CREATED',            label: 'Created',             dot: 'bg-amber-500',   text: 'text-amber-700',   bg: 'bg-amber-50',   border: 'border-amber-200'  },
    { key: 'PACKED',             label: 'Packed',              dot: 'bg-purple-500',  text: 'text-purple-700',  bg: 'bg-purple-50',  border: 'border-purple-200' },
    { key: 'IN_TRANSIT',         label: 'In Transit',          dot: 'bg-blue-500',    text: 'text-blue-700',    bg: 'bg-blue-50',    border: 'border-blue-200'   },
    { key: 'ARRIVED',            label: 'Arrived (Port)',       dot: 'bg-emerald-500', text: 'text-emerald-700', bg: 'bg-emerald-50', border: 'border-emerald-200'},
    { key: 'PORT_CLEARED',       label: 'Port Cleared',         dot: 'bg-indigo-500',  text: 'text-indigo-700',  bg: 'bg-indigo-50',  border: 'border-indigo-200' },
    { key: 'WAREHOUSE_STORED',   label: 'Warehouse Stored',     dot: 'bg-slate-500',   text: 'text-slate-700',   bg: 'bg-slate-100',  border: 'border-slate-300'  },
    { key: 'DISPATCHED_TO_SITE', label: 'Dispatched to Site',   dot: 'bg-cyan-500',    text: 'text-cyan-700',    bg: 'bg-cyan-50',    border: 'border-cyan-200'   },
];

function SelectDropdown({ label, value, options, onSelect, placeholder, loading, icon: Icon }) {
    const [open, setOpen] = useState(false);
    const selected = options.find(o => o.id === value);
    return (
        <div className="relative">
            {label && <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-1.5 block">{label}</label>}
            <button
                type="button"
                disabled={loading}
                onClick={() => setOpen(v => !v)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl h-10 pl-10 pr-4 flex items-center justify-between text-left hover:border-indigo-300 transition-all outline-none disabled:opacity-50"
            >
                {Icon && <Icon size={14} className="absolute left-3.5 text-slate-300 pointer-events-none" />}
                <span className={`text-sm font-medium truncate ${selected ? 'text-slate-900' : 'text-slate-400'}`}>
                    {loading ? 'Loading...' : selected ? selected.name : placeholder}
                </span>
                <ChevronDown size={14} className={`text-slate-400 shrink-0 ml-2 transition-transform ${open ? 'rotate-180' : ''}`} />
            </button>
            {open && !loading && (
                <div className="absolute z-50 mt-1 w-full bg-white border border-slate-100 rounded-xl shadow-xl overflow-hidden">
                    <div className="max-h-44 overflow-y-auto no-scrollbar">
                        {options.length === 0
                            ? <p className="px-4 py-3 text-xs text-slate-400 italic">No options available</p>
                            : options.map(opt => (
                                <button
                                    key={opt.id}
                                    type="button"
                                    onClick={() => { onSelect(opt.id); setOpen(false); }}
                                    className={`w-full text-left px-4 py-2.5 text-sm border-b border-slate-50 last:border-0 flex items-center justify-between transition-colors ${value === opt.id ? 'bg-indigo-50 text-indigo-700 font-semibold' : 'text-slate-700 hover:bg-slate-50'}`}
                                >
                                    {opt.name}
                                    {value === opt.id && <CheckCircle2 size={13} className="text-indigo-500 shrink-0" />}
                                </button>
                            ))
                        }
                    </div>
                </div>
            )}
        </div>
    );
}

function FileUploadField({ label, file, onFile, placeholder }) {
    const ref = useRef();
    return (
        <div>
            {label && <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-1.5 block">{label}</label>}
            <button
                type="button"
                onClick={() => ref.current?.click()}
                className={`w-full border-2 border-dashed rounded-xl px-4 py-3 flex items-center gap-3 transition-all ${file ? 'border-emerald-200 bg-emerald-50' : 'border-slate-200 bg-slate-50 hover:border-indigo-300'}`}
            >
                <Upload size={14} className={file ? 'text-emerald-500' : 'text-slate-400'} />
                <span className={`text-xs font-medium truncate ${file ? 'text-emerald-700' : 'text-slate-400'}`}>
                    {file ? file.name : (placeholder || 'Click to upload file')}
                </span>
            </button>
            <input ref={ref} type="file" accept="image/*,application/pdf" className="hidden" onChange={e => onFile(e.target.files?.[0] || null)} />
        </div>
    );
}

export default function ShipmentStatusModal({ visible, shipment, onClose, onSuccess }) {
    const [selectedStatus, setSelectedStatus] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [success, setSuccess] = useState(null);

    // Assigned units
    const [assignedUnits, setAssignedUnits] = useState([]);

    // Assign new unit
    const [bessUnits, setBessUnits] = useState([]);
    const [bessLoading, setBessLoading] = useState(false);
    const [selectedBessId, setSelectedBessId] = useState(null);
    const [orderId, setOrderId] = useState('');
    const [assigning, setAssigning] = useState(false);

    // Warehouses & Sites
    const [warehouses, setWarehouses] = useState([]);
    const [warehousesLoading, setWarehousesLoading] = useState(false);
    const [selectedWarehouseId, setSelectedWarehouseId] = useState(null);
    const [sites, setSites] = useState([]);
    const [sitesLoading, setSitesLoading] = useState(false);
    const [selectedSiteId, setSelectedSiteId] = useState(null);

    // Documents
    const [mandatoryDocs, setMandatoryDocs] = useState({
        shipment_certificate: { file: null, name: '' },
        shipping_insurance:   { file: null, name: '' },
    });
    const [certificate, setCertificate] = useState({ file: null, name: '', notes: '' });

    const expectedQty = shipment?.expected_quantity || 1;
    const isAssignmentComplete = assignedUnits.length >= expectedQty;
    const isCompleted = shipment?.status === 'DISPATCHED_TO_SITE';
    const currentIdx = STATUSES.findIndex(s => s.key === shipment?.status);

    useEffect(() => {
        if (visible && shipment) {
            setSelectedStatus(shipment.status);
            setError(null);
            setSuccess(null);
            setSelectedBessId(null);
            setOrderId('');
            setSelectedWarehouseId(shipment.warehouse_id || null);
            setSelectedSiteId(shipment.site_id || null);
            setCertificate({ file: null, name: '', notes: '' });
            setMandatoryDocs({
                shipment_certificate: { file: null, name: '' },
                shipping_insurance:   { file: null, name: '' },
            });
            fetchAll();
        }
    }, [visible, shipment]);

    const fetchAll = async () => {
        await fetchAssignedUnits();
        fetchWarehouses();
        fetchSites();
    };

    const fetchAssignedUnits = async () => {
        if (!shipment?.id) return;
        try {
            const r = await apiService.get(`/shipments/${shipment.id}/units`);
            const units = r.items || [];
            const enriched = await Promise.all(units.map(async u => {
                if (u.bess_unit_id && !u.serial_number && !u.bess_unit_serial) {
                    try {
                        const b = await apiService.get(`/bess/${u.bess_unit_id}`);
                        return { ...u, serial_number: b.serial_number };
                    } catch { return u; }
                }
                return u;
            }));
            setAssignedUnits(enriched);
            if (enriched.length >= expectedQty && (shipment.status === 'CREATED' || !shipment.status)) {
                setSelectedStatus('PACKED');
            }
            if (enriched.length < expectedQty) fetchAvailableBess();
        } finally {}
    };

    const fetchAvailableBess = async () => {
        setBessLoading(true);
        try {
            const r = await apiService.get('/bess/?page=1&size=100');
            const all = r.items || [];
            const currentIds = new Set(assignedUnits.map(u => u.bess_unit_id));
            const available = all.filter(u => !currentIds.has(u.id));
            setBessUnits(available);
        } finally { setBessLoading(false); }
    };

    const fetchWarehouses = async () => {
        setWarehousesLoading(true);
        try {
            const r = await apiService.get('/master/warehouses?page=1&size=100');
            setWarehouses((r.items || []).map(w => ({ id: w.id, name: w.name })));
        } finally { setWarehousesLoading(false); }
    };

    const fetchSites = async () => {
        setSitesLoading(true);
        try {
            const r = await apiService.get('/master/sites?page=1&size=100');
            setSites((r.items || []).map(s => ({ id: s.id, name: s.name })));
        } finally { setSitesLoading(false); }
    };

    const handleAssign = async () => {
        if (!selectedBessId || !orderId) { setError('Select a BESS unit and enter Order ID.'); return; }
        setAssigning(true);
        setError(null);
        try {
            await apiService.post(`/shipments/${shipment.id}/units`, { bess_unit_id: selectedBessId, order_id: orderId });
            setSelectedBessId(null);
            setOrderId('');
            await fetchAssignedUnits();
        } catch (err) {
            setError(err.response?.data?.message || err.message || 'Failed to assign unit.');
        } finally { setAssigning(false); }
    };

    const performSmartTransition = async (unitId, toStage, reason) => {
        try {
            const bessRes = await apiService.get(`/bess/${unitId}`);
            let current = bessRes.current_stage || bessRes.status;
            if (current === toStage) return;
            const startIdx = ALL_BESS_STAGES.indexOf(current);
            const endIdx = ALL_BESS_STAGES.indexOf(toStage);
            if (startIdx === -1 || endIdx === -1 || startIdx >= endIdx) {
                await apiService.patch(`/bess/${unitId}/transition`, { to_stage: toStage, notes: `Via ${reason}` });
            } else {
                for (let i = startIdx + 1; i <= endIdx; i++) {
                    await apiService.patch(`/bess/${unitId}/transition`, { to_stage: ALL_BESS_STAGES[i], notes: `Step via ${reason}` });
                }
            }
        } catch (err) {
            const detail = err.response?.data?.detail || err.message;
            if (detail?.toLowerCase().includes('certificate is required')) throw new Error(detail);
        }
    };

    const uploadFile = async (file, payload) => {
        const formData = new FormData();
        formData.append('file', file);
        Object.entries(payload).forEach(([k, v]) => formData.append(k, v));
        await apiService.post(`/shipments/${shipment.id}/documents/upload`, formData, { 'Content-Type': 'multipart/form-data' });
    };

    const handleUpdate = async () => {
        if (selectedStatus === shipment?.status) { setError('Please select a different status.'); return; }

        const isInTransit = selectedStatus === 'IN_TRANSIT';
        const isDispatched = selectedStatus === 'DISPATCHED_TO_SITE';

        if (isInTransit) {
            const missing = MANDATORY_DOCS.filter(d => !mandatoryDocs[d.key].file);
            if (missing.length > 0) { setError(`Upload required: ${missing.map(m => m.label).join(', ')}`); return; }
        } else if (!isDispatched && !certificate.file) {
            setError('Document upload is required for status changes.'); return;
        }
        if (selectedStatus === 'WAREHOUSE_STORED' && !selectedWarehouseId) { setError('Please select a warehouse.'); return; }
        if (isDispatched && !selectedSiteId) { setError('Please select an installation site.'); return; }

        setLoading(true);
        setError(null);
        try {
            // Upload docs
            if (isInTransit) {
                for (const d of MANDATORY_DOCS) {
                    const doc = mandatoryDocs[d.key];
                    await uploadFile(doc.file, { document_type: d.key, document_name: doc.name || d.label, notes: '' });
                }
            } else if (certificate.file) {
                await uploadFile(certificate.file, { document_type: selectedStatus, document_name: certificate.name || 'Shipment Document', notes: certificate.notes || '' });
            }

            // Extra associations
            if (selectedStatus === 'WAREHOUSE_STORED') {
                try { await apiService.patch(`/shipments/${shipment.id}/warehouse`, { warehouse_id: selectedWarehouseId }); } catch {}
            }
            if (isDispatched) {
                try { await apiService.patch(`/shipments/${shipment.id}/site`, { site_id: selectedSiteId }); } catch {}
            }

            // Update status
            await apiService.patch(`/shipments/${shipment.id}/status`, {
                status: selectedStatus,
                notes: certificate.notes || '',
                ...(selectedStatus === 'WAREHOUSE_STORED' && { warehouse_id: selectedWarehouseId }),
                ...(isDispatched && { site_id: selectedSiteId }),
            });

            // Smart BESS transitions
            const stageMap = {
                PACKED: BESS_STAGES.PACKED, IN_TRANSIT: BESS_STAGES.IN_TRANSIT,
                ARRIVED: BESS_STAGES.PORT_ARRIVED, PORT_CLEARED: BESS_STAGES.PORT_CLEARED,
                WAREHOUSE_STORED: BESS_STAGES.WAREHOUSE_STORED, DISPATCHED_TO_SITE: BESS_STAGES.DISPATCHED_TO_SITE,
            };
            const targetStage = stageMap[selectedStatus];
            if (targetStage) {
                const unitsRes = await apiService.get(`/shipments/${shipment.id}/units`);
                await Promise.all((unitsRes.items || []).map(u =>
                    performSmartTransition(u.bess_unit_id || u.id, targetStage, `shipment ${shipment.shipment_code}`)
                ));
            }

            setSuccess(isDispatched ? 'Shipment dispatched to site!' : 'Shipment status updated.');
            setTimeout(() => onSuccess(), 1500);
        } catch (err) {
            setError(err.response?.data?.detail || err.response?.data?.message || err.message || 'Failed to update shipment.');
        } finally { setLoading(false); }
    };

    if (!visible || !shipment) return null;

    const statusChanged = selectedStatus !== shipment?.status;
    const isInTransit = selectedStatus === 'IN_TRANSIT';
    const isDispatched = selectedStatus === 'DISPATCHED_TO_SITE';
    const isWarehouse = selectedStatus === 'WAREHOUSE_STORED';

    return (
        <div className="fixed inset-0 z-[9999] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in" onClick={e => e.target === e.currentTarget && onClose()}>
            <div className="bg-white w-full max-w-lg rounded-2xl shadow-2xl border border-slate-100 flex flex-col max-h-[90vh] overflow-hidden" onClick={e => e.stopPropagation()}>

                {/* Header */}
                <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 shrink-0">
                    <div className="flex items-center gap-3">
                        <div className="w-9 h-9 bg-indigo-600 rounded-xl flex items-center justify-center shadow-md shadow-indigo-600/25 shrink-0">
                            <Truck size={16} className="text-white" />
                        </div>
                        <div>
                            <p className="text-sm font-bold text-slate-900">Shipment Details</p>
                            <p className="text-[10px] text-slate-400 font-medium">{shipment.shipment_code}</p>
                        </div>
                    </div>
                    <button onClick={onClose} className="h-8 w-8 rounded-xl border border-slate-200 flex items-center justify-center text-slate-400 hover:bg-rose-50 hover:text-rose-500 hover:border-rose-200 transition-colors">
                        <X size={15} />
                    </button>
                </div>

                {/* Body */}
                <div className="overflow-y-auto no-scrollbar p-5 space-y-5">

                    {/* Alerts */}
                    {error && (
                        <div className="flex items-start gap-2.5 bg-rose-50 border border-rose-100 rounded-xl px-4 py-3">
                            <AlertCircle size={14} className="text-rose-500 mt-0.5 shrink-0" />
                            <p className="text-rose-700 text-xs font-medium">{error}</p>
                        </div>
                    )}
                    {success && (
                        <div className="flex items-center gap-2.5 bg-emerald-50 border border-emerald-100 rounded-xl px-4 py-3">
                            <CheckCircle2 size={14} className="text-emerald-500 shrink-0" />
                            <p className="text-emerald-700 text-xs font-medium">{success}</p>
                        </div>
                    )}

                    {/* Shipment info */}
                    <div className="bg-slate-50 border border-slate-100 rounded-xl px-4 py-3 flex items-center justify-between">
                        <div>
                            <p className="text-[9px] font-semibold text-slate-400 uppercase tracking-wider mb-0.5">Reference</p>
                            <p className="text-sm font-bold text-slate-900">{shipment.shipment_code}</p>
                        </div>
                        <div className="text-right">
                            <p className="text-[9px] font-semibold text-slate-400 uppercase tracking-wider mb-0.5">Assigned</p>
                            <p className="text-sm font-bold text-slate-900">{assignedUnits.length} / {expectedQty}</p>
                        </div>
                    </div>

                    {/* Assigned units */}
                    {assignedUnits.length > 0 && (
                        <div>
                            <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-2">Assigned BESS Units</p>
                            <div className="flex flex-wrap gap-2">
                                {assignedUnits.map(u => (
                                    <span key={u.id} className="inline-flex items-center gap-1.5 bg-indigo-50 border border-indigo-100 text-indigo-700 text-xs font-semibold px-3 py-1.5 rounded-xl">
                                        <Box size={11} />
                                        {u.serial_number || u.bess_unit_serial || u.bess_unit?.serial_number || `ID:${u.bess_unit_id}`}
                                    </span>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Assign new unit */}
                    {!isAssignmentComplete && (
                        <div className="bg-slate-50 border border-slate-100 rounded-xl p-4 space-y-3">
                            <p className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider">Assign Next Unit</p>
                            <SelectDropdown
                                placeholder={bessLoading ? 'Loading...' : bessUnits.length === 0 ? 'No available units' : 'Select BESS unit...'}
                                value={selectedBessId}
                                options={bessUnits.map(u => ({ id: u.id, name: u.serial_number || `ID:${u.id}` }))}
                                onSelect={setSelectedBessId}
                                loading={bessLoading}
                                icon={Box}
                            />
                            <div className="relative">
                                <Hash size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-300 pointer-events-none" />
                                <input
                                    type="text"
                                    className="w-full bg-white border border-slate-200 rounded-xl h-10 pl-10 pr-4 text-sm text-slate-900 font-medium placeholder:text-slate-400 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-500/10 transition-all outline-none"
                                    placeholder="Order ID"
                                    value={orderId}
                                    onChange={e => setOrderId(e.target.value)}
                                />
                            </div>
                            <button
                                type="button"
                                onClick={handleAssign}
                                disabled={assigning || !selectedBessId || !orderId}
                                className="w-full h-9 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
                            >
                                {assigning ? <Loader2 size={13} className="animate-spin" /> : <><Package size={13} /> Assign Unit</>}
                            </button>
                        </div>
                    )}

                    {/* Status selection */}
                    <div>
                        <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-2">Shipment Status</p>
                        <div className="space-y-2">
                            {STATUSES.map((s, idx) => {
                                const isCurrent = shipment.status === s.key;
                                const isPast = idx < currentIdx;
                                const isSelected = selectedStatus === s.key;
                                const disabled = isCurrent || isPast;
                                return (
                                    <button
                                        key={s.key}
                                        type="button"
                                        disabled={disabled}
                                        onClick={() => !disabled && setSelectedStatus(s.key)}
                                        className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl border text-left transition-all ${disabled ? 'opacity-40 cursor-default' : 'hover:border-slate-300 cursor-pointer'} ${isSelected ? `${s.bg} ${s.border}` : 'bg-white border-slate-100'}`}
                                    >
                                        <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 ${isSelected ? `border-current` : 'border-slate-300'} ${s.text}`}>
                                            {isSelected && <div className="w-2 h-2 rounded-full bg-current" />}
                                            {isPast && !isSelected && <CheckCircle2 size={12} className="text-slate-400" />}
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <span className={`text-xs font-semibold ${isSelected ? s.text : 'text-slate-700'}`}>
                                                {s.label} {isCurrent && <span className="font-normal opacity-60">(Current)</span>}
                                            </span>
                                        </div>
                                        <span className={`w-2 h-2 rounded-full ${s.dot} shrink-0`} />
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {/* Warehouse selection */}
                    {statusChanged && isWarehouse && (
                        <div>
                            <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-2">Select Warehouse <span className="text-rose-400">*</span></p>
                            <SelectDropdown
                                placeholder="Select warehouse..."
                                value={selectedWarehouseId}
                                options={warehouses}
                                onSelect={setSelectedWarehouseId}
                                loading={warehousesLoading}
                                icon={Building2}
                            />
                        </div>
                    )}

                    {/* Site selection */}
                    {statusChanged && isDispatched && (
                        <div>
                            <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-2">Select Installation Site <span className="text-rose-400">*</span></p>
                            <SelectDropdown
                                placeholder="Select site..."
                                value={selectedSiteId}
                                options={sites}
                                onSelect={setSelectedSiteId}
                                loading={sitesLoading}
                                icon={MapPin}
                            />
                        </div>
                    )}

                    {/* Document upload */}
                    {statusChanged && !isDispatched && (
                        <div className="bg-slate-50 border border-slate-100 rounded-xl p-4 space-y-3">
                            <p className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider">
                                {isInTransit ? 'Mandatory Documents' : 'Document Upload'} <span className="text-rose-400">*</span>
                            </p>
                            {isInTransit ? (
                                MANDATORY_DOCS.map(d => (
                                    <div key={d.key} className="space-y-2">
                                        <FileUploadField
                                            label={d.label}
                                            file={mandatoryDocs[d.key].file}
                                            onFile={f => setMandatoryDocs(p => ({ ...p, [d.key]: { ...p[d.key], file: f } }))}
                                            placeholder={`Upload ${d.label}`}
                                        />
                                        <input
                                            type="text"
                                            className="w-full bg-white border border-slate-200 rounded-xl h-9 px-3 text-xs text-slate-900 font-medium placeholder:text-slate-400 focus:border-indigo-400 outline-none transition-all"
                                            placeholder={d.placeholder}
                                            value={mandatoryDocs[d.key].name}
                                            onChange={e => setMandatoryDocs(p => ({ ...p, [d.key]: { ...p[d.key], name: e.target.value } }))}
                                        />
                                    </div>
                                ))
                            ) : (
                                <div className="space-y-2">
                                    <FileUploadField
                                        file={certificate.file}
                                        onFile={f => setCertificate(p => ({ ...p, file: f, name: p.name || f?.name || '' }))}
                                        placeholder="Upload image or PDF"
                                    />
                                    <input
                                        type="text"
                                        className="w-full bg-white border border-slate-200 rounded-xl h-9 px-3 text-xs text-slate-900 font-medium placeholder:text-slate-400 focus:border-indigo-400 outline-none transition-all"
                                        placeholder="Document name (e.g. Port Clearance)"
                                        value={certificate.name}
                                        onChange={e => setCertificate(p => ({ ...p, name: e.target.value }))}
                                    />
                                    <textarea
                                        className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 font-medium placeholder:text-slate-400 focus:border-indigo-400 outline-none transition-all resize-none min-h-[60px]"
                                        placeholder="Optional notes..."
                                        value={certificate.notes}
                                        onChange={e => setCertificate(p => ({ ...p, notes: e.target.value }))}
                                    />
                                </div>
                            )}
                        </div>
                    )}
                </div>

                {/* Footer */}
                <div className="flex gap-3 px-5 py-4 border-t border-slate-100 shrink-0">
                    <button type="button" onClick={onClose} className="flex-1 h-10 rounded-xl border border-slate-200 bg-white text-slate-600 text-xs font-semibold hover:bg-slate-50 transition-colors">
                        Cancel
                    </button>
                    <button
                        type="button"
                        onClick={handleUpdate}
                        disabled={loading || !!success || isCompleted || !statusChanged}
                        className="flex-[2] h-10 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold flex items-center justify-center gap-2 transition-colors disabled:opacity-50 shadow-md shadow-indigo-600/20"
                    >
                        {loading
                            ? <><Loader2 size={13} className="animate-spin" /> Updating...</>
                            : isCompleted
                                ? 'Shipment Completed'
                                : <><ArrowRight size={13} /> Update Status</>
                        }
                    </button>
                </div>
            </div>
        </div>
    );
}
