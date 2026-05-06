import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    FlatList,
    Platform,
    RefreshControl,
    Text,
    TextInput,
    TouchableOpacity,
    View
} from 'react-native';
import apiService from '../../services/apiService';
import SafeScreen from '../../components/SafeScreen';

const STATUS_META = {
    CREATED: { color: 'bg-amber-500/20', text: 'text-amber-400', icon: 'ellipse' },
    PACKED: { color: 'bg-purple-500/20', text: 'text-purple-400', icon: 'cube' },
    IN_TRANSIT: { color: 'bg-blue-400/20', text: 'text-blue-400', icon: 'airplane' },
    ARRIVED: { color: 'bg-emerald-500/20', text: 'text-emerald-400', icon: 'checkmark-circle' },
};

export default function AllShipmentsPage() {
    const router = useRouter();
    const [data, setData] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState(null);
    const [searchQuery, setSearchQuery] = useState('');

    const fetchData = async () => {
        setError(null);
        try {
            const response = await apiService.get('/shipments/?page=1&size=100');
            const items = response.items || [];
            // Sort by created_at or id descending
            items.sort((a, b) => {
                if (a.created_at && b.created_at) {
                    return new Date(b.created_at) - new Date(a.created_at);
                }
                return b.id - a.id;
            });
            setData(items);
        } catch (err) {
            setError('Failed to load shipments');
            console.error(err);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    useEffect(() => { fetchData(); }, []);

    const onRefresh = () => { setRefreshing(true); fetchData(); };

    const isWeb = Platform.OS === 'web';
    const numColumns = isWeb ? 4 : 1;

    const filtered = data.filter(item =>
        (item.shipment_code || '').toLowerCase().includes(searchQuery.toLowerCase())
    );

    const renderItem = ({ item, index }) => {
        const meta = STATUS_META[item.status] || STATUS_META.CREATED;
        const dateStr = item.created_at
            ? new Date(item.created_at).toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' })
            : `#${item.id}`;

        return (
            <TouchableOpacity
                className={`bg-zinc-900 border border-zinc-800 rounded-2xl active:opacity-80 ${isWeb ? 'mx-1 mb-2 p-3.5' : 'mx-5 mb-3 p-5'}`}
                style={isWeb ? {
                    width: '23%',
                    maxWidth: '24%',
                } : {}}
                onPress={() => router.push(`/shipments/${item.id}`)}
            >
                <View className={`flex-row items-start justify-between ${isWeb ? 'mb-2' : 'mb-3'}`}>
                    <View className="flex-1 mr-3">
                        <Text className={`text-zinc-500 ${isWeb ? 'text-[9px] mb-0 font-medium' : 'text-[9px] mb-1 font-bold uppercase tracking-widest'}`}>
                            {isWeb ? 'Shipment reference' : `Shipment #${item.id}`}
                        </Text>
                        <Text className={`text-white ${isWeb ? 'text-sm font-semibold' : 'text-base font-black'} mb-1`}>
                            {item.shipment_code}
                        </Text>
                    </View>
                    <View className={`${meta.color} px-2 py-0.5 rounded-full flex-row items-center shrink-0 ${isWeb ? 'mt-1' : ''}`}>
                        <Ionicons name={meta.icon} size={isWeb ? 7 : 9} color={meta.text.replace('text-', '')} style={{ marginRight: 4 }} />
                        <Text className={`${meta.text} ${isWeb ? 'text-[7px]' : 'text-[9px]'} font-black uppercase`}>
                            {item.status?.replace('_', ' ')}
                        </Text>
                    </View>
                </View>

                <View className="flex-row items-center justify-between border-t border-zinc-800 pt-3 mt-1">
                    <View className="flex-row items-center">
                        <Ionicons name="calendar-outline" size={11} color="#71717a" style={{ marginRight: 5 }} />
                        <Text className="text-zinc-500 text-[10px] font-bold">{dateStr}</Text>
                    </View>
                    <View className="flex-row items-center">
                        <Ionicons name="cube-outline" size={11} color="#71717a" style={{ marginRight: 5 }} />
                        <Text className="text-zinc-500 text-[10px] font-bold">
                            Qty: {item.expected_quantity ?? 'N/A'}
                        </Text>
                        <Ionicons name="arrow-forward" size={12} color="#52525b" style={{ marginLeft: 12 }} />
                    </View>
                </View>
            </TouchableOpacity>
        );
    };

    return (
        <SafeScreen className="flex-1 bg-black">
            {/* Header */}
            <View className={`px-6 border-b border-zinc-900 flex-row items-center ${isWeb ? 'py-4' : 'pt-6 pb-4'}`}>
                <TouchableOpacity onPress={() => router.back()} className="mr-4">
                    <Ionicons name="arrow-back" size={20} color="#71717a" />
                </TouchableOpacity>
                <View className="flex-1">
                    <Text className={`text-white ${isWeb ? 'text-lg font-bold' : 'text-xl font-black'}`}>All Shipments</Text>
                </View>
                <View className="bg-white/10 px-3 py-1 rounded-full">
                    <Text className="text-white text-xs font-bold"> Tot. shipments: {data.length} </Text>
                </View>
            </View>

            {/* Search */}
            <View className="px-5 py-4">
                <View className={`bg-zinc-900 flex-row items-center px-4 ${isWeb ? 'h-8' : 'py-1'} rounded-xl border border-zinc-800 shadow-lg`}>
                    <Ionicons name="search-outline" size={isWeb ? 14 : 16} color="#71717a" style={{ marginRight: 10 }} />
                    <TextInput
                        className={`flex-1 text-white ${isWeb ? 'text-xs' : 'text-sm'} font-medium`}
                        placeholder="Search shipment code..."
                        placeholderTextColor="#52525b"
                        value={searchQuery}
                        onChangeText={setSearchQuery}
                        style={isWeb ? { outline: 'none' } : {}}
                    />
                </View>
            </View>

            {loading ? (
                <View className="flex-1 items-center justify-center">
                    <ActivityIndicator size="large" color="#fff" />
                    <Text className="text-zinc-500 mt-6 font-black tracking-[3px] text-[10px] uppercase">Loading Manifest</Text>
                </View>
            ) : error ? (
                <View className="flex-1 items-center justify-center px-10">
                    <Text className="text-rose-500 text-center mb-8 font-bold">{error}</Text>
                    <TouchableOpacity onPress={fetchData} className="bg-white px-10 py-4 rounded-full">
                        <Text className="text-black font-black uppercase tracking-widest text-sm">Retry</Text>
                    </TouchableOpacity>
                </View>
            ) : (
                <FlatList
                    key={numColumns}
                    data={filtered}
                    renderItem={renderItem}
                    numColumns={numColumns}
                    keyExtractor={item => item.id.toString()}
                    refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#fff" />}
                    className="no-scrollbar"
                    contentContainerStyle={{
                        paddingTop: 8,
                        paddingBottom: 40,
                        paddingHorizontal: isWeb ? 10 : 0
                    }}
                    ListEmptyComponent={
                        <View className="flex-1 items-center justify-center mt-32 px-10">
                            <Ionicons name="cube-outline" size={40} color="#3f3f46" />
                            <Text className="text-zinc-500 text-lg font-bold mt-4 text-center">No shipments found</Text>
                        </View>
                    }
                />
            )}
        </SafeScreen>
    );
}
