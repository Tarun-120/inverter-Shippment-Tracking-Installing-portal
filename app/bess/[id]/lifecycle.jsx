import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    RefreshControl,
    ScrollView,
    Text,
    TextInput,
    TouchableOpacity,
    View
} from 'react-native';
import apiService from '../../../services/apiService';
import SafeScreen from '../../../components/SafeScreen';
import { BESS_STAGES, STAGE_DISPLAY_LABELS } from '../../../constants/status';
import useAuth from '../../../hooks/useAuth';

const getStageColor = (stage) => {
    switch (stage) {
        case BESS_STAGES.FINAL_ACCEPTANCE:
        case BESS_STAGES.ACTIVE:
        case BESS_STAGES.PRE_COMMISSION:
        case BESS_STAGES.COLD_COMMISSION:
        case BESS_STAGES.HOT_COMMISSION:
        case BESS_STAGES.SITE_ARRIVED:
        case BESS_STAGES.PRE_INSTALLATION:
        case BESS_STAGES.CIVIL_INSTALLATION:
        case BESS_STAGES.DC_INSTALLATION:
        case BESS_STAGES.AC_INSTALLATION:
        case BESS_STAGES.POST_INSTALLATION: return 'bg-emerald-500';
        case BESS_STAGES.PORT_CLEARED:
        case BESS_STAGES.WAREHOUSE_STORED:
        case BESS_STAGES.PRE_DELIVERY:
        case BESS_STAGES.DISPATCHED_TO_SITE: return 'bg-indigo-400';
        case BESS_STAGES.PORT_ARRIVED: return 'bg-indigo-500';
        case BESS_STAGES.IN_TRANSIT: return 'bg-blue-400';
        case BESS_STAGES.FACTORY_REGISTERED: return 'bg-amber-500';
        case BESS_STAGES.SHIPMENT_ASSIGNED:
        case BESS_STAGES.PACKED: return 'bg-purple-500';
        default: return 'bg-zinc-700';
    }
};

export default function BessLifecycleScreen() {
    const { id } = useLocalSearchParams();
    const router = useRouter();
    const { hasPermission, loading: authLoading } = useAuth();

    const [bess, setBess] = useState(null);
    const [history, setHistory] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [transitioning, setTransitioning] = useState(false);

    const [notes, setNotes] = useState('');
    const [selectedStage, setSelectedStage] = useState('');

    const fetchData = async () => {
        try {
            const [bessRes, historyRes] = await Promise.all([
                apiService.get(`/bess/${id}`),
                apiService.get(`/bess/${id}/history`)
            ]);
            setBess(bessRes);
            setHistory(historyRes.items || []);
            setSelectedStage(bessRes.current_stage);
        } catch (err) {
            console.error('Failed to fetch lifecycle data:', err);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, [id]);

    const handleTransition = async () => {
        if (!selectedStage || selectedStage === bess.current_stage) return;

        setTransitioning(true);
        try {
            await apiService.patch(`/bess/${id}/transition`, {
                to_stage: selectedStage,
                notes: notes || `Transitioned to ${selectedStage} from Mobile App`
            });
            setNotes('');
            fetchData();
            Alert.alert('Success', 'Asset stage updated');
        } catch (err) {
            Alert.alert('Error', err.response?.data?.message || 'Transition failed');
        } finally {
            setTransitioning(false);
        }
    };

    if (loading || authLoading) {
        return (
            <SafeScreen className="flex-1 bg-black justify-center items-center">
                <ActivityIndicator size="large" color="#fff" />
            </SafeScreen>
        );
    }

    return (
        <SafeScreen className="flex-1 bg-black">
            <View className="px-6 py-4 flex-row justify-between items-center border-b border-zinc-900">
                <TouchableOpacity onPress={() => router.back()}>
                    <Ionicons name="arrow-back" size={24} color="white" />
                </TouchableOpacity>
                <View className="items-center">
                    <Text className="text-zinc-500 text-[8px] font-bold uppercase tracking-widest">Asset Lifecycle</Text>
                    <Text className="text-white font-black text-sm">{bess.serial_number}</Text>
                </View>
                <View style={{ width: 24 }} />
            </View>

            <ScrollView
                className="flex-1"
                refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchData(); }} tintColor="#fff" />}
            >
                {/* Transition Action - Only show if user has permission */}
                <View className="p-6">
                    {hasPermission('bess:transition') && (
                        <View className="bg-zinc-900 border border-zinc-800 rounded-3xl p-6 mb-6">
                            <Text className="text-zinc-500 text-[10px] font-black uppercase tracking-widest mb-6">Transition Stage</Text>

                            <View className="flex-wrap flex-row mb-6">
                                {STAGES.map((s) => {
                                    const isCurrent = bess.current_stage === s.key;
                                    const isSelected = selectedStage === s.key;
                                    return (
                                        <TouchableOpacity
                                            key={s.key}
                                            className={`mr-2 mb-2 px-3 py-1.5 rounded-full border ${isSelected ? 'bg-white border-white' : 'bg-transparent border-zinc-800'
                                                } ${isCurrent ? 'opacity-50' : ''}`}
                                            onPress={() => setSelectedStage(s.key)}
                                        >
                                            <Text className={`text-[9px] font-bold uppercase ${isSelected ? 'text-black' : 'text-zinc-500'}`}>
                                                {s.label} {isCurrent ? '•' : ''}
                                            </Text>
                                        </TouchableOpacity>
                                    );
                                })}
                            </View>

                            <TextInput
                                className="bg-zinc-950 text-white px-4 py-3 rounded-2xl border border-zinc-800 text-sm mb-6"
                                placeholder="Add transition notes (optional)..."
                                placeholderTextColor="#52525b"
                                multiline
                                numberOfLines={2}
                                value={notes}
                                onChangeText={setNotes}
                            />

                            <TouchableOpacity
                                className={`py-4 rounded-2xl items-center flex-row justify-center ${selectedStage === bess.current_stage || transitioning ? 'bg-zinc-800' : 'bg-white'}`}
                                disabled={selectedStage === bess.current_stage || transitioning}
                                onPress={handleTransition}
                            >
                                {transitioning ? (
                                    <ActivityIndicator color="#000" />
                                ) : (
                                    <Text className={`font-black uppercase text-xs tracking-widest ${selectedStage === bess.current_stage ? 'text-zinc-600' : 'text-black'}`}>
                                        Update Lifecycle Stage
                                    </Text>
                                )}
                            </TouchableOpacity>
                        </View>
                    )}

                    {/* Timeline */}
                    <Text className="text-zinc-500 text-[10px] font-black uppercase tracking-widest mb-6 px-1">Movement Timeline</Text>
                    {history.map((h, i) => (
                        <View key={i} className="flex-row items-start mb-8">
                            <View className="items-center mr-6">
                                <View className={`w-3 h-3 rounded-full ${getStageColor(h.to_stage)}`} />
                                {i !== history.length - 1 && <View className="w-px flex-1 bg-zinc-800 my-1" style={{ minHeight: 40 }} />}
                            </View>
                            <View className="flex-1 bg-zinc-900/50 border border-zinc-900 rounded-2xl p-4">
                                <View className="flex-row justify-between items-center mb-2">
                                    <Text className="text-white font-black text-[11px] uppercase tracking-wider">{STAGE_DISPLAY_LABELS[h.to_stage] || h.to_stage?.replace('_', ' ')}</Text>
                                    <Text className="text-zinc-600 text-[9px] font-bold">{h.created_at?.split('T')[0]}</Text>
                                </View>
                                <Text className="text-zinc-500 text-xs leading-5">{h.notes || 'Status updated.'}</Text>
                                <View className="mt-3 flex-row items-center">
                                    <Ionicons name="person-outline" size={10} color="#3f3f46" />
                                    <Text className="text-zinc-700 text-[9px] ml-1 font-bold uppercase">System Operator</Text>
                                </View>
                            </View>
                        </View>
                    ))}
                </View>
            </ScrollView>
        </SafeScreen>
    );
}
