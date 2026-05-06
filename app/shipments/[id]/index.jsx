import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    ScrollView,
    Text,
    TouchableOpacity,
    View
} from 'react-native';
import apiService from '../../../services/apiService';
import SafeScreen from '../../../components/SafeScreen';

const STATUS_COLORS = {
    CREATED: { bg: 'bg-amber-500', text: 'text-white' },
    PACKED: { bg: 'bg-purple-500', text: 'text-white' },
    IN_TRANSIT: { bg: 'bg-blue-400', text: 'text-white' },
    ARRIVED: { bg: 'bg-emerald-500', text: 'text-white' },
    PORT_CLEARED: { bg: 'bg-violet-500', text: 'text-white' },
    WAREHOUSE_STORED: { bg: 'bg-indigo-500', text: 'text-white' },
    DISPATCHED_TO_SITE: { bg: 'bg-cyan-500', text: 'text-white' },
};

export default function ShipmentDetailPage() {
    const { id } = useLocalSearchParams();
    const router = useRouter();
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [countries, setCountries] = useState({});

    const fetchDetail = async () => {
        setLoading(true);
        setError(null);
        try {
            // Fetch countries for name mapping
            const countriesRes = await apiService.get('/master/countries?page=1&size=100');
            const countryMap = {};
            (countriesRes.items || []).forEach(c => {
                countryMap[c.id] = c.name;
            });
            setCountries(countryMap);

            const response = await apiService.get(`/shipments/${id}`);

            // Enrich units with BESS details (serial_number etc.)
            const units = response.units || [];
            if (units.length > 0) {
                const enriched = await Promise.all(
                    units.map(async (unit) => {
                        if (unit.bess_unit_id && !unit.serial_number && !unit.bess_unit?.serial_number) {
                            try {
                                const bessData = await apiService.get(`/bess/${unit.bess_unit_id}`);
                                return { ...unit, bess_unit: bessData };
                            } catch {
                                return unit;
                            }
                        }
                        return unit;
                    })
                );
                response.units = enriched;
            }

            setData(response);
        } catch (err) {
            setError('Failed to load shipment details');
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (id) fetchDetail();
    }, [id]);

    const shipment = data?.shipment;
    const units = data?.units || [];
    const documents = data?.documents || [];
    const statusColor = STATUS_COLORS[shipment?.status] || STATUS_COLORS.CREATED;

    const handleOpenDocument = async (doc) => {
        const fileUrl = doc.file;
        if (!fileUrl) {
            Alert.alert('Error', 'No document file found');
            return;
        }

        // If it's a relative path, prepend the base URL
        let absoluteUrl = fileUrl;
        if (!fileUrl.startsWith('http')) {
            // Get base URL from environment (excluding /api/v1 part)
            const apiUrl = process.env.EXPO_PUBLIC_API_URL;
            if (apiUrl) {
                const baseUrl = apiUrl.split('/api/v1')[0];
                absoluteUrl = `${baseUrl}${fileUrl.startsWith('/') ? '' : '/'}${fileUrl}`;
            }
        }

        try {
            const result = await WebBrowser.openBrowserAsync(absoluteUrl);
            if (result.type === 'cancel') {
                console.log('User cancelled document viewing');
            }
        } catch (err) {
            console.error('Failed to open document:', err);
            Alert.alert('Error', 'Could not open the document. Please ensure you have a browser installed.');
        }
    };

    return (
        <SafeScreen className="flex-1 bg-black">
            {/* Header */}
            <View className="px-6 py-6 border-b border-zinc-900 flex-row items-center">
                <TouchableOpacity onPress={() => router.back()} className="mr-4">
                    <Ionicons name="arrow-back" size={20} color="#71717a" />
                </TouchableOpacity>
                <View className="flex-1">
                    <Text className="text-zinc-500 text-[10px] font-bold uppercase tracking-widest mb-0.5">Shipment Detail</Text>
                    <Text className="text-white text-base font-black" numberOfLines={1}>
                        {loading ? '...' : shipment?.shipment_code || `#${id}`}
                    </Text>
                </View>
                {!loading && shipment && (
                    <View className={`${statusColor.bg} px-3 py-1 rounded-full`}>
                        <Text className={`${statusColor.text} text-[9px] font-black uppercase`}>
                            {shipment.status?.replace('_', ' ')}
                        </Text>
                    </View>
                )}
            </View>

            {loading ? (
                <View className="flex-1 items-center justify-center">
                    <ActivityIndicator size="large" color="#fff" />
                    <Text className="text-zinc-500 mt-6 font-black tracking-[3px] text-[10px] uppercase">Loading...</Text>
                </View>
            ) : error ? (
                <View className="flex-1 items-center justify-center px-10">
                    <Text className="text-rose-500 text-center mb-8 font-bold">{error}</Text>
                    <TouchableOpacity onPress={fetchDetail} className="bg-white px-10 py-4 rounded-full">
                        <Text className="text-black font-black uppercase tracking-widest text-sm">Retry</Text>
                    </TouchableOpacity>
                </View>
            ) : (
                <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 24, paddingBottom: 60 }}>

                    {/* Shipment Info */}
                    <View className="bg-zinc-900 border border-zinc-800 rounded-3xl p-6 mb-6">
                        <Text className="text-zinc-500 text-[9px] font-bold uppercase tracking-widest mb-4">Shipment Info</Text>
                        <View className="flex-row flex-wrap">
                            {Object.entries({
                                'Shipment Code': shipment?.shipment_code,
                                'Status': shipment?.status?.replace('_', ' '),
                                'Expected Quantity': shipment?.expected_quantity,
                                'Expected Arrival': shipment?.expected_arrival_date ? new Date(shipment.expected_arrival_date).toLocaleDateString() : 'N/A',
                            }).map(([label, value]) => (
                                <View key={label} className="w-1/2 mb-4 pr-2">
                                    <Text className="text-zinc-500 text-[9px] font-bold uppercase mb-1">{label}</Text>
                                    <Text className="text-white font-bold text-sm">{value ?? 'N/A'}</Text>
                                </View>
                            ))}
                        </View>
                        {/* Origin → Destination */}
                        <View className="flex-row items-center justify-between bg-zinc-950 p-4 rounded-2xl border border-zinc-800/50 mt-1">
                            <View className="items-center flex-1">
                                <Text className="text-zinc-500 text-[8px] font-bold uppercase mb-1.5">Origin</Text>
                                <Text className="text-white text-xs font-bold">{countries[shipment?.origin_country_id] || `ID: ${shipment?.origin_country_id}`}</Text>
                            </View>
                            <View className="px-3">
                                <Ionicons name="arrow-forward" size={16} color="#3f3f46" />
                            </View>
                            <View className="items-center flex-1">
                                <Text className="text-zinc-500 text-[8px] font-bold uppercase mb-1.5">Destination</Text>
                                <Text className="text-white text-xs font-bold">{countries[shipment?.destination_country_id] || `ID: ${shipment?.destination_country_id}`}</Text>
                            </View>
                        </View>
                    </View>

                    {/* Assigned Units */}
                    <View className="mb-6">
                        <View className="flex-row justify-between items-center mb-3">
                            <Text className="text-zinc-500 text-[10px] font-black uppercase tracking-widest">
                                Assigned BESS Units
                            </Text>
                            <View className="bg-white/10 px-2 py-0.5 rounded-md">
                                <Text className="text-white text-[9px] font-bold">
                                    {data?.units_total ?? units.length} / {shipment?.expected_quantity}
                                </Text>
                            </View>
                        </View>

                        {units.length === 0 ? (
                            <View className="bg-zinc-900 border border-zinc-800 rounded-2xl p-8 items-center">
                                <Ionicons name="cube-outline" size={28} color="#52525b" />
                                <Text className="text-zinc-500 font-bold mt-3">No units assigned yet</Text>
                            </View>
                        ) : (
                            units.map((unit, idx) => {
                                const unitData = unit.bess_unit || unit;
                                const orderId = unit.order_id;
                                const linkedAt = unit.linked_at ? new Date(unit.linked_at).toLocaleDateString() : 'N/A';
                                return (
                                    <View key={unit.id || idx} className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4 mb-3 flex-row items-center">
                                        <View className="w-10 h-10 bg-emerald-500/10 rounded-xl items-center justify-center mr-4">
                                            <Ionicons name="cube" size={18} color="#10b981" />
                                        </View>
                                        <View className="flex-1">
                                            <Text className="text-white font-black text-sm">
                                                {unitData?.serial_number || unit.bess_unit_serial || unitData?.bess_unit_id || `Unit ${idx + 1}`}
                                            </Text>
                                            {orderId && (
                                                <Text className="text-zinc-400 text-[10px] font-bold mt-0.5">
                                                    Order ID: {orderId}
                                                </Text>
                                            )}
                                            <Text className="text-zinc-600 text-[9px] mt-0.5">Linked: {linkedAt}</Text>
                                        </View>
                                        {unit.bess_unit_id && (
                                            <TouchableOpacity
                                                onPress={() => router.push(`/bess/${unit.bess_unit_id}`)}
                                                className="bg-zinc-800 w-8 h-8 rounded-full items-center justify-center"
                                            >
                                                <Ionicons name="arrow-forward" size={12} color="white" />
                                            </TouchableOpacity>
                                        )}
                                    </View>
                                );
                            })
                        )}
                    </View>

                    {/* Documents */}
                    {documents.length > 0 && (
                        <View className="mb-6">
                            <Text className="text-zinc-500 text-[10px] font-black uppercase tracking-widest mb-3">
                                Documents ({data?.documents_total ?? documents.length})
                            </Text>
                            {documents.map((doc, idx) => (
                                <TouchableOpacity
                                    key={doc.id || idx}
                                    onPress={() => handleOpenDocument(doc)}
                                    className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4 mb-3 flex-row items-center active:bg-zinc-800"
                                >
                                    <View className="w-9 h-9 bg-blue-500/10 rounded-xl items-center justify-center mr-4">
                                        <Ionicons name="document-text" size={16} color="#60a5fa" />
                                    </View>
                                    <View className="flex-1">
                                        <Text className="text-white font-bold text-sm">{doc.certificate_name || doc.name || 'Document'}</Text>
                                        {doc.notes && (
                                            <Text className="text-zinc-500 text-[10px] mt-0.5">{doc.notes}</Text>
                                        )}
                                    </View>
                                    <Ionicons name="download-outline" size={16} color="#3f3f46" />
                                </TouchableOpacity>
                            ))}
                        </View>
                    )}
                </ScrollView>
            )}
        </SafeScreen>
    );
}
