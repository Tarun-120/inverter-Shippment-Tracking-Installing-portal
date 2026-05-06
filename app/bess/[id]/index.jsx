import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    Platform,
    RefreshControl,
    ScrollView,
    Text,
    TouchableOpacity,
    View
} from 'react-native';
import apiService from '../../../services/apiService';
import CertificatesModal from '../../../components/CertificatesModal';
import ChecklistModal from '../../../components/ChecklistModal';
import SafeScreen from '../../../components/SafeScreen';
import { BESS_STAGES, SHIPMENT_STATUSES, SITE_STAGES } from '../../../constants/status';
import useAuth from '../../../hooks/useAuth';

const SHIPMENT_STEPS = [
    { key: 'CREATED', label: 'Created' },
    { key: 'PACKED', label: 'Packed' },
    { key: 'IN_TRANSIT', label: 'In Transit' },
    { key: 'ARRIVED', label: 'Arrived (Port)' },
    { key: 'PORT_CLEARED', label: 'Port Cleared' },
    { key: 'WAREHOUSE_STORED', label: 'Warehouse Stored' },
    { key: 'DISPATCHED_TO_SITE', label: 'Dispatched' },
];

const getStageColor = (stage) => {
    switch (stage) {
        case BESS_STAGES.ACTIVE: return 'text-emerald-500';
        case BESS_STAGES.FINAL_ACCEPTANCE:
        case BESS_STAGES.PRE_COMMISSION:
        case BESS_STAGES.COLD_COMMISSION:
        case BESS_STAGES.HOT_COMMISSION:
        case BESS_STAGES.SITE_ARRIVED:
        case BESS_STAGES.PRE_INSTALLATION:
        case BESS_STAGES.CIVIL_INSTALLATION:
        case BESS_STAGES.DC_INSTALLATION:
        case BESS_STAGES.AC_INSTALLATION:
        case BESS_STAGES.POST_INSTALLATION: return 'text-emerald-500';
        case BESS_STAGES.PORT_CLEARED:
        case BESS_STAGES.WAREHOUSE_STORED:
        case BESS_STAGES.PRE_DELIVERY:
        case BESS_STAGES.DISPATCHED_TO_SITE: return 'text-indigo-400';
        case BESS_STAGES.PORT_ARRIVED: return 'text-indigo-500';
        case BESS_STAGES.IN_TRANSIT: return 'text-blue-400';
        case BESS_STAGES.PACKED: return 'text-purple-400';
        case BESS_STAGES.SHIPMENT_ASSIGNED: return 'text-purple-500';
        case BESS_STAGES.FACTORY_REGISTERED: return 'text-amber-500';
        default: return 'text-zinc-400';
    }
};


export default function BessDetailsScreen() {
    const { id, assignmentId, assignmentStatus: initialAssignmentStatus } = useLocalSearchParams();
    const router = useRouter();
    const { roles, hasRole, loading: authLoading } = useAuth();
    const isWeb = Platform.OS === 'web';
    const isSiteEngineer = hasRole('SITE_ENGINEER');
    const isSuperAdmin = hasRole('SUPER_ADMIN');

    const [data, setData] = useState(null);
    const [localAssignmentStatus, setLocalAssignmentStatus] = useState(initialAssignmentStatus);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [transitioning, setTransitioning] = useState(false);
    const [actionLoading, setActionLoading] = useState(null); // Tracks which assignment action is loading
    const [error, setError] = useState(null);
    const [checklistVisible, setChecklistVisible] = useState(false);
    const [certsVisible, setCertsVisible] = useState(false);
    const [shipmentData, setShipmentData] = useState(null);
    const [activeAssignment, setActiveAssignment] = useState(null);
    const [countries, setCountries] = useState({});
    const [assignmentPendingAlertShown, setAssignmentPendingAlertShown] = useState(false);

    const fetchData = async () => {
        try {
            setError(null);
            const response = await apiService.get(`/bess/${id}/`);
            setData(response);
        } catch (err) {
            setError('Failed to fetch BESS details');
            console.error(err);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    const fetchShipment = async () => {
        if (isSiteEngineer) return;

        try {
            // Fetch countries for name mapping
            const countriesRes = await apiService.get('/master/countries?page=1&size=100');
            const countryMap = {};
            (countriesRes.items || []).forEach(c => {
                countryMap[c.id] = c.name;
            });
            setCountries(countryMap);

            const response = await apiService.get(`/bess/${id}/shipments?page=1&size=1`);
            if (response.items && response.items.length > 0) {
                const assignment = response.items[0];
                setShipmentData(assignment);

                // Fetch full shipment details to get countries and dates
                const shipmentId = assignment.shipment_id || assignment.shipment?.id;
                if (shipmentId) {
                    try {
                        const response = await apiService.get(`/shipments/${shipmentId}`);
                        // The API returns { shipment: {...}, units: [...], documents: [...] }
                        // We need the inner shipment object
                        const shipmentDetail = response.shipment || response;
                        setShipmentData(prev => ({ ...prev, shipment: shipmentDetail }));
                    } catch (shipErr) {
                        console.error('Failed to fetch full shipment detail for BESS:', id, shipErr);
                    }
                }

                // If we don't have an assignmentId from params, or if we want the freshest status,
                // we should check if there's a site engineer assignment for this unit.
                // We'll check the BESS unit data or try a filtered search if possible.
                // For now, if we are a site engineer, we rely on the passed assignmentId or list.
                // If we are an admin, we might need to know who is assigned.
                if (isSuperAdmin || (isSiteEngineer && !assignmentId)) {
                    try {
                        // First try the bess unit specific endpoint which is more standard
                        let assignRes;
                        try {
                            assignRes = await apiService.get(`/bess/${id}/assignments/`);
                        } catch (e) {
                            // Fallback to global assignments query if the above fails
                            assignRes = await apiService.get(`/assignments/?bess_unit_id=${id}&page=1&size=10`);
                        }

                        // Use the latest assignment if there are multiple
                        if (assignRes && (Array.isArray(assignRes) || assignRes.items)) {
                            const list = Array.isArray(assignRes) ? assignRes : assignRes.items;
                            if (list && list.length > 0) {
                                // Assume the last item in array is the most recent, or use sort
                                const latestAssign = list[list.length - 1];
                                setActiveAssignment(latestAssign);
                                if (isSiteEngineer) {
                                    setLocalAssignmentStatus(latestAssign.status);
                                }
                            }
                        }
                    } catch (assignErr) {
                        const detail = assignErr.response?.data?.detail;
                        console.log(`Assignment fetch failed (non-critical) for unit ${id}:`, assignErr.message, detail ? JSON.stringify(detail) : '');
                    }
                }
            }
        } catch (err) {
            console.error('Failed to fetch shipment list/countries for BESS:', id, err);
        }
    };

    useFocusEffect(
        useCallback(() => {
            if (authLoading) return;
            fetchData();
            fetchShipment();
        }, [id, authLoading, isSiteEngineer, isSuperAdmin])
    );

    // Alert for Site Engineer when they have a pending assignment
    useEffect(() => {
        if (isSiteEngineer && localAssignmentStatus === 'PENDING' && !assignmentPendingAlertShown) {
            Alert.alert(
                "New Site Assignment",
                "A Super Admin has assigned this BESS Unit to you for installation. Please review the details and Accept or Decline below.",
                [{ text: "OK", onPress: () => setAssignmentPendingAlertShown(true) }]
            );
        }
    }, [isSiteEngineer, localAssignmentStatus, assignmentPendingAlertShown]);

    const onRefresh = () => {
        setRefreshing(true);
        fetchData();
        fetchShipment();
    };

    const handleTransition = async (toStage) => {
        setTransitioning(true);
        try {
            await apiService.patch(`/bess/${id}/transition`, {
                to_stage: toStage,
                notes: `Transitioned to ${toStage} from Mobile App`,
            });
            fetchData();
        } catch (err) {
            console.error('Transition failed:', err);
            Alert.alert('Error', 'Status transition failed. Please check permissions.');
        } finally {
            setTransitioning(false);
        }
    };

    const handleAssignmentAction = async (action) => {
        if (!assignmentId) return;

        setActionLoading(action);
        try {
            await apiService.patch(`/assignments/${assignmentId}/${action}`);

            if (action === 'decline' || action === 'complete') {
                router.replace('/assignments');
            } else if (action === 'accept') {
                setLocalAssignmentStatus('ACCEPTED');
                fetchData();
                fetchShipment();
            } else {
                fetchData();
                fetchShipment();
            }
        } catch (err) {
            console.error(`Assignment ${action} failed:`, err);
            Alert.alert('Error', `Failed to ${action} assignment. Please try again.`);
        } finally {
            setActionLoading(null);
        }
    };

    if (loading) {
        return (
            <SafeScreen className="flex-1 bg-black justify-center items-center">
                <ActivityIndicator size="large" color="#fff" />
                <Text className="text-zinc-500 mt-6 font-bold tracking-widest text-xs uppercase">Loading Details</Text>
            </SafeScreen>
        );
    }

    if (error || !data) {
        return (
            <SafeScreen className="bg-black justify-center items-center px-10">
                <Text className="text-rose-500 text-center mb-10 font-bold text-lg">{error || 'Unit not found'}</Text>
                <TouchableOpacity onPress={() => router.back()} className="bg-white px-10 py-4 rounded-full">
                    <Text className="text-black font-black uppercase tracking-widest text-sm">Go Back</Text>
                </TouchableOpacity>
            </SafeScreen>
        );
    }

    console.log('[DEBUG-RENDER] embeddedAssignments data.assignments:', data.assignments);
    console.log('[DEBUG-RENDER] embeddedAssignments data.site_assignments:', data.site_assignments);
    console.log('[DEBUG-RENDER] embeddedAssignments data.engineer_assignments:', data.engineer_assignments);

    const shipmentAssignment = shipmentData || data.shipment_assignments?.[0];
    const linkedShipment = shipmentAssignment?.shipment || data.shipment;
    const shipmentStatus = linkedShipment?.status || shipmentAssignment?.shipment_status;
    const isShipmentArrived = shipmentStatus === SHIPMENT_STATUSES.ARRIVED;

    // Assignment info might come from the API call or be embedded in the BESS unit data
    const embeddedAssignments = data.site_assignments || data.assignments || data.engineer_assignments || data.site_engineer_assignments || [];
    const embeddedAssignment = embeddedAssignments.length > 0 ? embeddedAssignments[0] : null; // Usually relationship arrays are returned newest-first, if oldest first, use [length - 1]
    const currentAssignmentStatus = localAssignmentStatus || activeAssignment?.status || embeddedAssignment?.status;


    // Checklist visibility logic — Refined for the new assignment flow
    const isAssignedAndAccepted = currentAssignmentStatus === 'ACCEPTED' || currentAssignmentStatus === 'IN_PROGRESS' || currentAssignmentStatus === 'COMPLETED';

    // Site phase starts after shipment completion or when in site stages
    const isSitePhase = shipmentStatus === SHIPMENT_STATUSES.DISPATCHED_TO_SITE || SITE_STAGES.includes(data.current_stage);

    let isChecklistVisible = false;
    if (isSiteEngineer) {
        // Engineer sees it ONLY if they have accepted
        isChecklistVisible = isAssignedAndAccepted;
    } else if (isSuperAdmin) {
        // Admin sees it ONLY if the assignment is accepted (so they don't fill it before the engineer)
        isChecklistVisible = isSitePhase && isAssignedAndAccepted;
    } else {
        isChecklistVisible = isSitePhase && isAssignedAndAccepted;
    }

    const currentStepIndex = shipmentStatus ? SHIPMENT_STEPS.findIndex(s => s.key === shipmentStatus) : -1;

    return (
        <SafeScreen className={`flex-1 ${isWeb ? 'bg-black' : 'bg-black'}`}>
            {/* Header - Hidden on web as sidebar handle navigation */}
            {!isWeb && (
                <View className="px-6 py-4 flex-row justify-between items-center mt-11 border-b border-zinc-900">
                    <TouchableOpacity onPress={() => router.back()}>
                        <Text className="text-zinc-400 font-bold uppercase tracking-widest text-[10px]">Back</Text>
                    </TouchableOpacity>
                    <Text className="text-white font-black uppercase tracking-widest text-sm">Unit Details</Text>
                    {isSiteEngineer ? (
                        <View style={{ width: 62 }} /> // Placeholder for alignment
                    ) : (
                        <TouchableOpacity onPress={() => router.push('/shipments')}>
                            <Text className="text-zinc-400 font-bold uppercase tracking-widest text-[10px]">Shipments</Text>
                        </TouchableOpacity>
                    )}
                </View>
            )}

            <ScrollView
                className="flex-1"
                contentContainerStyle={{
                    paddingHorizontal: isWeb ? 40 : 24,
                    paddingTop: isWeb ? 40 : 32,
                    maxWidth: isWeb ? 1200 : '100%',
                    alignSelf: isWeb ? 'center' : 'auto',
                    width: '100%'
                }}
                refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#fff" />}
            >
                <View className={`${isWeb ? 'flex-row gap-x-10 items-start' : ''}`}>
                    {/* Left Column (Hero, Actions, Progress) */}
                    <View className={`${isWeb ? 'flex-[1.5]' : ''}`}>
                        {/* Hero Info */}
                        <View className="mb-8">
                            <Text className="text-zinc-500 text-[10px] font-black uppercase tracking-[3px] mb-2">Serial Number</Text>
                            <View className="flex-row flex-wrap justify-between items-center mb-4 gap-y-3">
                                <View className="flex-1 mr-2">
                                    <Text className={`text-white font-black ${isWeb ? 'text-2xl' : (data.serial_number?.length > 20 ? 'text-lg' : 'text-xl')}`} style={{ lineHeight: isWeb ? 32 : 28 }}>
                                        {data.serial_number}
                                    </Text>
                                </View>
                                {(!isSiteEngineer || isSuperAdmin) && (
                                    <TouchableOpacity
                                        className="bg-blue-500/10 border border-blue-500/50 px-4 py-2.5 rounded-xl flex-row items-center"
                                        onPress={() => setCertsVisible(true)}
                                    >
                                        <Ionicons name="document-text" size={14} color="#3b82f6" style={{ marginRight: 6 }} />
                                        <Text className="text-blue-400 font-black uppercase tracking-widest text-[10px]">Documents</Text>
                                    </TouchableOpacity>
                                )}
                            </View>
                            <View className="flex-row items-center">
                                <View className={`w-2 h-2 rounded-full mr-3 ${getStageColor(data.current_stage).replace('text-', 'bg-')}`} />
                                <Text className={`font-black uppercase tracking-widest text-xs ${getStageColor(data.current_stage)}`}>
                                    {data.current_stage?.replaceAll('_', ' ')}
                                </Text>
                            </View>
                        </View>

                        {/* Mobile-only Engineer Actions (keeping them here for mobile, but will hide on web or move) */}
                        {!isWeb && isSiteEngineer && (assignmentId || activeAssignment) && (
                            <View className="bg-zinc-900 border border-emerald-900/50 rounded-3xl p-6 mb-8">
                                <Text className="text-emerald-500 text-[10px] font-black uppercase tracking-widest mb-4">Site Assignment Actions</Text>
                                {localAssignmentStatus === 'PENDING' ? (
                                    <View>
                                        <View className="bg-emerald-500/10 border border-emerald-500/20 p-4 rounded-2xl mb-4">
                                            <Text className="text-emerald-400 text-xs font-bold text-center">
                                                Admin has assigned this site to you. Please confirm your acceptance.
                                            </Text>
                                        </View>
                                        <View className="flex-row items-center gap-x-3">
                                            <TouchableOpacity
                                                className="flex-1 bg-emerald-500 py-3.5 rounded-xl items-center justify-center flex-row"
                                                onPress={() => handleAssignmentAction('accept')}
                                                disabled={actionLoading !== null}
                                            >
                                                {actionLoading === 'accept' ? (
                                                    <ActivityIndicator color="black" size="small" />
                                                ) : (
                                                    <>
                                                        <Ionicons name="checkmark-circle-outline" size={18} color="black" style={{ marginRight: 6 }} />
                                                        <Text className="text-black font-black uppercase tracking-widest text-xs">Accept Site</Text>
                                                    </>
                                                )}
                                            </TouchableOpacity>
                                            <TouchableOpacity
                                                className="flex-1 bg-rose-500/10 border border-rose-500/30 py-3.5 rounded-xl items-center justify-center flex-row"
                                                onPress={() => handleAssignmentAction('decline')}
                                                disabled={actionLoading !== null}
                                            >
                                                {actionLoading === 'decline' ? (
                                                    <ActivityIndicator color="#f43f5e" size="small" />
                                                ) : (
                                                    <>
                                                        <Ionicons name="close-circle-outline" size={18} color="#f43f5e" style={{ marginRight: 6 }} />
                                                        <Text className="text-rose-500 font-black uppercase tracking-widest text-xs">Decline</Text>
                                                    </>
                                                )}
                                            </TouchableOpacity>
                                        </View>
                                    </View>
                                ) : currentAssignmentStatus === 'COMPLETED' ? (
                                    <View className="bg-emerald-500/10 py-3 rounded-xl border border-emerald-500/20 items-center">
                                        <Text className="text-emerald-500 font-bold text-xs uppercase tracking-widest">Installation Completed</Text>
                                    </View>
                                ) : isAssignedAndAccepted ? (
                                    <TouchableOpacity
                                        className="w-full bg-blue-500 py-4 rounded-xl items-center justify-center flex-row"
                                        onPress={() => handleAssignmentAction('complete')}
                                        disabled={actionLoading !== null}
                                    >
                                        {actionLoading === 'complete' ? (
                                            <ActivityIndicator color="white" size="small" />
                                        ) : (
                                            <>
                                                <Ionicons name="flag-outline" size={18} color="white" style={{ marginRight: 6 }} />
                                                <Text className="text-white font-black uppercase tracking-widest text-xs">Complete Installation</Text>
                                            </>
                                        )}
                                    </TouchableOpacity>
                                ) : localAssignmentStatus === 'DECLINED' ? (
                                    <View className="bg-rose-500/10 py-3 rounded-xl border border-rose-500/20 items-center">
                                        <Text className="text-rose-500 font-bold text-xs uppercase tracking-widest">Assignment Declined</Text>
                                    </View>
                                ) : (
                                    <View className="bg-zinc-950/50 py-3 rounded-xl border border-zinc-800/50 items-center">
                                        <Text className="text-zinc-500 font-bold text-xs uppercase tracking-widest">Status: {localAssignmentStatus || 'ASSIGNED'}</Text>
                                    </View>
                                )}
                            </View>
                        )}

                        {/* Mobile Checklist Button - Grouped with actions, visible for all relevant roles */}
                        {!isWeb && isChecklistVisible && (
                            <TouchableOpacity
                                className="bg-amber-500 py-4 rounded-2xl flex-row justify-center items-center shadow-lg shadow-amber-500/20 mb-8"
                                onPress={() => setChecklistVisible(true)}
                            >
                                <Ionicons name="clipboard-outline" size={18} color="black" style={{ marginRight: 8 }} />
                                <Text className="text-black text-sm font-black uppercase tracking-[2px]">Installation Checklist</Text>
                            </TouchableOpacity>
                        )}

                        {linkedShipment && (
                            <View className="bg-zinc-900/40 border border-zinc-900 rounded-3xl p-6 mb-8">
                                <View className="flex-row justify-between items-center mb-6">
                                    <View>
                                        <Text className="text-zinc-500 text-[10px] font-black uppercase tracking-widest mb-1">Shipment Progress</Text>
                                        <Text className="text-white font-bold">{linkedShipment.shipment_code || shipmentAssignment?.shipment_code || 'Pending'}</Text>
                                    </View>
                                    <View className="bg-zinc-800 px-3 py-1 rounded-full shrink-0">
                                        <Text className="text-zinc-400 text-[9px] font-black uppercase whitespace-nowrap">{shipmentStatus?.replaceAll('_', ' ') || 'Registered'}</Text>
                                    </View>
                                </View>
                                <ScrollView horizontal showsHorizontalScrollIndicator={false} className="pt-2 no-scrollbar" contentContainerStyle={{ paddingHorizontal: 4, minWidth: '100%' }}>
                                    <View className="flex-row items-start" style={{ minWidth: 600 }}>
                                        {SHIPMENT_STEPS.map((step, index) => {
                                            const isCompleted = index <= currentStepIndex;
                                            const isCurrent = index === currentStepIndex && shipmentStatus !== 'DISPATCHED_TO_SITE';
                                            const isLast = index === SHIPMENT_STEPS.length - 1;
                                            return (
                                                <View key={step.key} className="items-center" style={{ width: 85 }}>
                                                    <View className="flex-row items-center w-full justify-center">
                                                        <View className={`w-7 h-7 rounded-full items-center justify-center border-2 ${isCurrent ? 'bg-white border-white shadow-lg shadow-white/20' : isCompleted ? 'bg-emerald-500/20 border-emerald-500' : 'border-zinc-800'}`}>
                                                            {isCompleted && !isCurrent ? <Ionicons name="checkmark" size={14} color="#10b981" /> : <View className={`w-2 h-2 rounded-full ${isCurrent ? 'bg-black' : isCompleted ? 'bg-emerald-500' : 'bg-zinc-800'}`} />}
                                                        </View>
                                                        {!isLast && <View className={`absolute left-[52px] w-[33px] h-[1.5px] top-[14px] ${isCompleted ? 'bg-emerald-500/40' : 'bg-zinc-800'}`} />}
                                                    </View>
                                                    <View className="mt-3 px-1">
                                                        <Text className={`text-[8px] font-black uppercase text-center leading-tight ${isCurrent ? 'text-white' : isCompleted ? 'text-emerald-400' : 'text-zinc-600'}`} numberOfLines={2}>{step.label}</Text>
                                                    </View>
                                                </View>
                                            );
                                        })}
                                    </View>
                                </ScrollView>
                            </View>
                        )}

                        {/* Layout Rebalance: Move Operational Site here on Web */}
                        {isWeb && (
                            <View className="bg-zinc-900/40 border border-zinc-900 rounded-3xl p-6 mb-8">
                                <Text className="text-zinc-500 text-[10px] font-black uppercase tracking-widest mb-6 px-1">Operational Site</Text>
                                <View className="mb-8 px-1">
                                    <Text className="text-zinc-400 text-[9px] font-bold uppercase mb-2">Address</Text>
                                    <View className="bg-zinc-950/30 p-4 rounded-xl border border-zinc-800/30">
                                        <Text className="text-white font-medium leading-5 text-sm">{data.site_address || 'Address not assigned yet'}</Text>
                                    </View>
                                </View>
                                <View className="flex-row justify-between gap-x-4 px-1">
                                    <View className="flex-1">
                                        <Text className="text-zinc-400 text-[9px] font-bold uppercase mb-2">City</Text>
                                        <View className="bg-zinc-950/30 px-3 py-2.5 rounded-xl border border-zinc-800/30">
                                            <Text className="text-white font-bold text-[10px] text-center">{data.city?.name || '---'}</Text>
                                        </View>
                                    </View>
                                    <View className="flex-1">
                                        <Text className="text-zinc-400 text-[9px] font-bold uppercase mb-2 text-center">Country</Text>
                                        <View className="bg-zinc-950/30 px-3 py-2.5 rounded-xl border border-zinc-800/30">
                                            <Text className="text-white font-bold text-[10px] text-center">{data.country?.name || '---'}</Text>
                                        </View>
                                    </View>
                                </View>
                                <View className="mt-8 px-1 border-t border-zinc-900 pt-6">
                                    <Text className="text-zinc-400 text-[9px] font-bold uppercase mb-2">Warehouse</Text>
                                    <View className="bg-zinc-950/50 p-4 rounded-2xl border border-zinc-800/50 flex-row items-center">
                                        <View className="w-10 h-10 bg-amber-500/10 rounded-xl items-center justify-center mr-4">
                                            <Ionicons name="business-outline" size={18} color="#f59e0b" />
                                        </View>
                                        <View className="flex-1">
                                            <Text className="text-white font-black text-xs" numberOfLines={2}>{data.warehouse?.name || 'In Transit'}</Text>
                                        </View>
                                    </View>
                                </View>
                            </View>
                        )}

                    </View>

                    <View className={`${isWeb ? 'flex-1 max-w-sm' : ''}`}>
                        {/* Shipment Details */}
                        {(shipmentAssignment || linkedShipment) && (
                            <View className="bg-zinc-900/40 border border-zinc-900 rounded-3xl p-6 mb-6">
                                <View className="flex-row items-center mb-6">
                                    <View className="w-6 h-6 bg-blue-500/10 rounded-lg items-center justify-center mr-3">
                                        <Ionicons name="information-circle-outline" size={14} color="#3b82f6" />
                                    </View>
                                    <Text className="text-zinc-500 text-[10px] font-black uppercase tracking-widest">Shipment Information</Text>
                                </View>
                                <View className="gap-y-6">
                                    <View>
                                        <Text className="text-zinc-500 text-[8px] font-black uppercase tracking-widest mb-2 ml-1">Order Number</Text>
                                        <View className="bg-zinc-950/50 px-4 py-3 rounded-xl border border-zinc-800/50 flex-row items-center justify-between">
                                            <Text className="text-white font-bold text-sm">{shipmentAssignment?.order_id || linkedShipment?.order_id || 'N/A'}</Text>
                                            <Ionicons name="barcode-outline" size={14} color="#3f3f46" />
                                        </View>
                                    </View>
                                    <View>
                                        <Text className="text-zinc-500 text-[8px] font-black uppercase tracking-widest mb-2 ml-1">Route</Text>
                                        <View className="bg-zinc-950/50 px-4 py-3 rounded-xl border border-zinc-800/50">
                                            <View className="flex-row items-center justify-between">
                                                <View className="flex-1">
                                                    <Text className="text-zinc-500 text-[7px] font-black uppercase mb-1">Origin</Text>
                                                    <Text className="text-white font-black text-[10px]" numberOfLines={1}>{countries[linkedShipment?.origin_country_id] || linkedShipment?.origin_country?.name || '---'}</Text>
                                                </View>
                                                <View className="px-4"><Ionicons name="arrow-forward" size={12} color="#6366f1" /></View>
                                                <View className="flex-1 items-end">
                                                    <Text className="text-zinc-500 text-[7px] font-black uppercase mb-1 text-right">Destination</Text>
                                                    <Text className="text-white font-black text-[10px] text-right" numberOfLines={1}>{countries[linkedShipment?.destination_country_id] || linkedShipment?.destination_country?.name || '---'}</Text>
                                                </View>
                                            </View>
                                        </View>
                                    </View>
                                </View>
                                <View className="flex-row justify-between mt-8 gap-x-4 border-t border-zinc-900 pt-6">
                                    <View className="flex-1">
                                        <Text className="text-zinc-500 text-[8px] font-black uppercase tracking-widest mb-1.5 ml-1">Dispatch</Text>
                                        <Text className="text-white font-bold text-xs ml-1">{linkedShipment?.created_date ? new Date(linkedShipment.created_date).toLocaleDateString() : (shipmentAssignment?.linked_at ? new Date(shipmentAssignment.linked_at).toLocaleDateString() : 'N/A')}</Text>
                                    </View>
                                    <View className="flex-1 items-end">
                                        <Text className="text-zinc-500 text-[8px] font-black uppercase tracking-widest mb-1.5 mr-1 text-right">Expected</Text>
                                        <Text className="text-white font-bold text-xs mr-1 text-right">{linkedShipment?.expected_arrival_date ? new Date(linkedShipment.expected_arrival_date).toLocaleDateString() : 'N/A'}</Text>
                                    </View>
                                </View>
                            </View>
                        )}

                        {/* Product Info */}
                        <View className="bg-zinc-900/40 border border-zinc-900 rounded-3xl p-6 mb-6">
                            <Text className="text-zinc-500 text-[10px] font-black uppercase tracking-widest mb-6 px-1">Product Information</Text>
                            <View className="gap-y-6 px-1">
                                <View>
                                    <Text className="text-zinc-400 text-[9px] font-bold uppercase mb-2">Model</Text>
                                    <View className="bg-zinc-950/50 px-4 py-3 rounded-xl border border-zinc-800/50"><Text className="text-white font-bold text-sm">{data.product_model?.model_number}</Text></View>
                                </View>
                                <View>
                                    <Text className="text-zinc-400 text-[9px] font-bold uppercase mb-2">Capacity</Text>
                                    <View className="bg-zinc-950/50 px-4 py-3 rounded-xl border border-zinc-800/50 flex-row justify-between items-center">
                                        <Text className="text-white font-bold text-sm">{data.product_model?.capacity_kwh} kWh</Text>
                                        <Ionicons name="battery-charging-outline" size={14} color="#10b981" />
                                    </View>
                                </View>
                            </View>
                            <View className="mt-6 px-1 border-t border-zinc-900 pt-6">
                                <Text className="text-zinc-400 text-xs leading-5 italic">{data.product_model?.description}</Text>
                            </View>
                        </View>

                        {/* Location Info (Mobile Only here, Web is moved to left) */}
                        {!isWeb && (
                            <View className="bg-zinc-900/50 border border-zinc-900 rounded-3xl p-6 mb-6">
                                <Text className="text-zinc-500 text-[10px] font-black uppercase tracking-widest mb-6 px-1">Operational Site</Text>
                                <View className="mb-8 px-1">
                                    <Text className="text-zinc-400 text-[9px] font-bold uppercase mb-2">Address</Text>
                                    <View className="bg-zinc-950/30 p-4 rounded-xl border border-zinc-800/30">
                                        <Text className="text-white font-medium leading-5 text-sm">{data.site_address || 'Address not assigned yet'}</Text>
                                    </View>
                                </View>
                                <View className="flex-row justify-between gap-x-4 px-1">
                                    <View className="flex-1">
                                        <Text className="text-zinc-400 text-[9px] font-bold uppercase mb-2">City</Text>
                                        <View className="bg-zinc-950/30 px-3 py-2.5 rounded-xl border border-zinc-800/30"><Text className="text-white font-bold text-[10px] text-center">{data.city?.name || '---'}</Text></View>
                                    </View>
                                    <View className="flex-1">
                                        <Text className="text-zinc-400 text-[9px] font-bold uppercase mb-2 text-center">Country</Text>
                                        <View className="bg-zinc-950/30 px-3 py-2.5 rounded-xl border border-zinc-800/30"><Text className="text-white font-bold text-[10px] text-center">{data.country?.name || '---'}</Text></View>
                                    </View>
                                </View>
                                <View className="mt-8 px-1 border-t border-zinc-900 pt-6">
                                    <Text className="text-zinc-400 text-[9px] font-bold uppercase mb-2">Warehouse</Text>
                                    <View className="bg-zinc-950/50 p-4 rounded-2xl border border-zinc-800/50 flex-row items-center">
                                        <View className="w-10 h-10 bg-amber-500/10 rounded-xl items-center justify-center mr-4"><Ionicons name="business-outline" size={18} color="#f59e0b" /></View>
                                        <View className="flex-1"><Text className="text-white font-black text-xs" numberOfLines={2}>{data.warehouse?.name || 'In Transit'}</Text></View>
                                    </View>
                                </View>
                            </View>
                        )}

                        {/* Web-only Consolidated Actions (Engineer & Admin) */}
                        {isWeb && (
                            <View className="gap-y-6">
                                {/* Engineer Actions (Web) */}
                                {isSiteEngineer && (assignmentId || activeAssignment) && (
                                    <View className="bg-zinc-900/40 border border-emerald-900/40 rounded-3xl p-6">
                                        <Text className="text-emerald-500 text-[10px] font-black uppercase tracking-widest mb-4">Site Assignment Actions</Text>
                                        {localAssignmentStatus === 'PENDING' ? (
                                            <View className="flex-row items-center gap-x-3">
                                                <TouchableOpacity
                                                    className="flex-1 bg-emerald-500 py-3 rounded-lg items-center justify-center flex-row"
                                                    onPress={() => handleAssignmentAction('accept')}
                                                    disabled={actionLoading !== null}
                                                >
                                                    {actionLoading === 'accept' ? <ActivityIndicator color="black" size="small" /> : <Text className="text-black font-black uppercase tracking-widest text-[9px]">Accept</Text>}
                                                </TouchableOpacity>
                                                <TouchableOpacity
                                                    className="flex-1 bg-rose-500/10 border border-rose-500/30 py-3 rounded-lg items-center justify-center"
                                                    onPress={() => handleAssignmentAction('decline')}
                                                    disabled={actionLoading !== null}
                                                >
                                                    {actionLoading === 'decline' ? <ActivityIndicator color="#f43f5e" size="small" /> : <Text className="text-rose-500 font-black uppercase tracking-widest text-[9px]">Decline</Text>}
                                                </TouchableOpacity>
                                            </View>
                                        ) : currentAssignmentStatus === 'COMPLETED' ? (
                                            <View className="bg-emerald-500/10 py-3 rounded-lg border border-emerald-500/30 items-center">
                                                <Text className="text-emerald-500 font-black uppercase tracking-widest text-[9px]">Installation Completed</Text>
                                            </View>
                                        ) : isAssignedAndAccepted ? (
                                            <TouchableOpacity
                                                className="w-full bg-blue-500 py-3 rounded-lg items-center justify-center flex-row"
                                                onPress={() => handleAssignmentAction('complete')}
                                                disabled={actionLoading !== null}
                                            >
                                                {actionLoading === 'complete' ? <ActivityIndicator color="white" size="small" /> : <Text className="text-white font-black uppercase tracking-widest text-[9px]">Complete Installation</Text>}
                                            </TouchableOpacity>
                                        ) : (
                                            <View className="bg-zinc-950/50 py-2.5 rounded-lg border border-zinc-800/50 items-center">
                                                <Text className="text-zinc-500 font-bold text-[9px] uppercase tracking-widest">{localAssignmentStatus || 'ASSIGNED'}</Text>
                                            </View>
                                        )}
                                    </View>
                                )}

                                {/* Web Checklist Button - Grouped with actions, visible for all relevant roles */}
                                {isWeb && isChecklistVisible && (
                                    <View className="bg-zinc-900/40 border border-amber-900/40 rounded-3xl p-6">
                                        <Text className="text-amber-500 text-[10px] font-black uppercase tracking-widest mb-4">Site Verification</Text>
                                        <TouchableOpacity
                                            className="bg-amber-500 py-3 rounded-lg flex-row justify-center items-center"
                                            onPress={() => setChecklistVisible(true)}
                                        >
                                            <Ionicons name="clipboard-outline" size={14} color="black" style={{ marginRight: 6 }} />
                                            <Text className="text-black text-[9px] font-black uppercase tracking-widest">Installation Checklist</Text>
                                        </TouchableOpacity>
                                    </View>
                                )}


                                {/* Admin Site Assignment Actions (Web) */}
                                {isSuperAdmin && isSitePhase && (
                                    <View className="bg-zinc-900/40 border border-zinc-800/50 rounded-3xl p-6">
                                        <Text className="text-zinc-400 text-[10px] font-black uppercase tracking-widest mb-4">Team Management</Text>
                                        {currentAssignmentStatus === 'PENDING' ? (
                                            <View className="bg-blue-500/10 border border-blue-500/30 p-4 rounded-xl items-center">
                                                <Text className="text-white font-black uppercase tracking-widest text-[9px] mb-1">Acceptance Pending</Text>
                                                <Text className="text-zinc-500 text-[8px] text-center">Awaiting engineer confirmation</Text>
                                            </View>
                                        ) : currentAssignmentStatus === 'DECLINED' ? (
                                            <TouchableOpacity className="bg-white py-3 rounded-lg flex-row justify-center items-center" onPress={() => router.push({ pathname: '/engineers', params: { bessUnitId: id } })}>
                                                <Text className="text-black text-[9px] font-black uppercase tracking-widest">Re-assign Engineer</Text>
                                            </TouchableOpacity>
                                        ) : isAssignedAndAccepted ? (
                                            <View className="bg-emerald-500/10 border border-emerald-500/30 p-4 rounded-xl items-center">
                                                <Text className="text-emerald-500 font-black uppercase tracking-widest text-[9px] mb-1">Assigned</Text>
                                                <Text className="text-zinc-400 text-[8px] text-center" numberOfLines={1}>{activeAssignment?.engineer?.user?.full_name || embeddedAssignment?.engineer?.user?.full_name || 'Accepted'}</Text>
                                            </View>
                                        ) : (
                                            <TouchableOpacity className="bg-white py-3 rounded-lg flex-row justify-center items-center" onPress={() => router.push({ pathname: '/engineers', params: { bessUnitId: id } })}>
                                                <Text className="text-black text-[9px] font-black uppercase tracking-widest">Assign Engineer</Text>
                                            </TouchableOpacity>
                                        )}
                                    </View>
                                )}
                            </View>
                        )}

                        {/* Mobile-only Admin actions (keeping original block structure for non-web) */}
                        {!isWeb && isSuperAdmin && isSitePhase && (
                            <View className="mb-10">
                                <Text className="text-zinc-500 text-[10px] font-black uppercase tracking-widest mb-4 ml-1">Team Assignment</Text>
                                {currentAssignmentStatus === 'PENDING' ? (
                                    <View className="bg-blue-500/10 border border-blue-500/30 p-5 rounded-3xl items-center">
                                        <Ionicons name="time-outline" size={24} color="#3b82f6" style={{ marginBottom: 12 }} />
                                        <Text className="text-white font-black uppercase tracking-widest text-[10px] mb-1">Acceptance Pending</Text>
                                        <Text className="text-zinc-500 text-[9px] text-center">Awaiting engineer confirmation.</Text>
                                    </View>
                                ) : currentAssignmentStatus === 'DECLINED' ? (
                                    <View>
                                        <View className="bg-rose-500/10 border border-rose-500/30 p-5 rounded-3xl items-center mb-4">
                                            <Ionicons name="close-circle-outline" size={24} color="#f43f5e" style={{ marginBottom: 12 }} />
                                            <Text className="text-rose-500 font-black uppercase tracking-widest text-[10px] mb-1">Engineer Rejected</Text>
                                        </View>
                                        <TouchableOpacity className="bg-white py-4 rounded-2xl flex-row justify-center items-center" onPress={() => router.push({ pathname: '/engineers', params: { bessUnitId: id } })}>
                                            <Ionicons name="person-add" size={18} color="black" style={{ marginRight: 8 }} />
                                            <Text className="text-black text-[10px] font-black uppercase tracking-[2px]">Re-assign Engineer</Text>
                                        </TouchableOpacity>
                                    </View>
                                ) : isAssignedAndAccepted ? (
                                    <View className="bg-emerald-500/10 border border-emerald-500/30 p-5 rounded-3xl items-center">
                                        <Ionicons name="checkmark-circle-outline" size={24} color="#10b981" style={{ marginBottom: 12 }} />
                                        <Text className="text-emerald-500 font-black uppercase tracking-widest text-[10px] mb-1">Assigned & Accepted</Text>
                                        <Text className="text-zinc-400 text-[9px] text-center">Engineer: <Text className="text-white font-bold">{activeAssignment?.engineer?.user?.full_name || embeddedAssignment?.engineer?.user?.full_name || 'Assigned'}</Text></Text>
                                    </View>
                                ) : (
                                    <TouchableOpacity className="bg-white py-4 rounded-2xl flex-row justify-center items-center" onPress={() => router.push({ pathname: '/engineers', params: { bessUnitId: id } })}>
                                        <Ionicons name="person-add" size={18} color="black" style={{ marginRight: 8 }} />
                                        <Text className="text-black text-[10px] font-black uppercase tracking-[2px]">Assign Site Engineer</Text>
                                    </TouchableOpacity>
                                )}
                            </View>
                        )}
                    </View>
                </View>
            </ScrollView >

            <ChecklistModal
                visible={checklistVisible}
                onClose={() => setChecklistVisible(false)}
                bessUnitId={data.id}
                assignmentId={assignmentId || activeAssignment?.id}
                currentStage={data.current_stage}
                onStatusUpdate={() => {
                    fetchData();
                    fetchShipment();
                }}
            />

            <CertificatesModal
                visible={certsVisible}
                onClose={() => setCertsVisible(false)}
                bessUnitId={data.id}
                shipmentId={linkedShipment?.id}
                serialNumber={data.serial_number}
            />
        </SafeScreen>
    );
}
