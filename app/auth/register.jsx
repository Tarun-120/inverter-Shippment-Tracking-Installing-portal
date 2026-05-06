import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import {
    ActivityIndicator,
    Image,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    Text,
    TextInput,
    TouchableOpacity,
    View,
    useWindowDimensions
} from 'react-native';
import apiService from '../../services/apiService';
import SafeScreen from '../../components/SafeScreen';

export default function RegisterScreen() {
    const { width, height } = useWindowDimensions();
    const isWeb = Platform.OS === 'web';
    const router = useRouter();
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [fullName, setFullName] = useState('');
    const [phone, setPhone] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [success, setSuccess] = useState(null);

    const getErrorMessage = (err) => {
        if (!err.response) {
            return 'Connection failed - please check your internet';
        }
        return err.response.data?.message || 'Registration failed - please try again';
    };

    const logoWidth = width * 0.4;
    const logoHeight = logoWidth * (60 / 200);

    const handleRegister = async () => {
        if (!email || !password || !fullName || !phone) {
            setError('Please fill all the fields');
            return;
        }

        setLoading(true);
        setError(null);
        setSuccess(null);
        try {
            const response = await apiService.post('/auth/register', {
                email,
                password,
                full_name: fullName,
                phone
            });

            setSuccess('Successfully registered! Redirecting to login...');
            setTimeout(() => {
                router.replace('/login');
            }, 1000);
        } catch (err) {
            setError(getErrorMessage(err));
        } finally {
            setLoading(false);
        }
    };

    return (
        <SafeScreen className="flex-1 bg-black">
            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                className="flex-1"
            >
                <ScrollView
                    contentContainerStyle={{ flexGrow: 1, paddingVertical: 40, justifyContent: 'center' }}
                    className="flex-1"
                    showsVerticalScrollIndicator={false}
                >
                    <View className={`mx-auto w-full ${isWeb ? 'max-w-[400px]' : 'max-w-lg'} px-8 ${isWeb ? 'py-8 bg-zinc-950 rounded-3xl border border-zinc-800 shadow-2xl mt-10 mb-10' : ''}`}>
                        <TouchableOpacity onPress={() => router.back()} className={`mb-6 self-start p-2 -ml-2 ${isWeb ? 'hidden' : ''}`}>
                            <Ionicons name="arrow-back" size={24} color="#fff" />
                        </TouchableOpacity>

                        <View className={`items-center ${isWeb ? 'mb-8' : 'mb-10'}`}>
                            <Image
                                source="/assets/Unity Logo White.png"
                                style={{ width: isWeb ? 100 : logoWidth, height: isWeb ? 30 : logoHeight, marginBottom: isWeb ? 10 : height * 0.02 }}
                                resizeMode="contain"
                            />
                            <Text className={`text-zinc-500 ${isWeb ? 'text-[10px]' : 'text-sm'} font-bold uppercase tracking-[3px] text-center`}>
                                Create Account
                            </Text>
                        </View>

                        <View>
                            <View className={`${isWeb ? 'mb-4' : 'mb-5'}`}>
                                <Text className={`text-zinc-400 ${isWeb ? 'text-[10px]' : 'text-xs'} font-bold uppercase tracking-widest mb-2 ml-1`}>
                                    Full Name
                                </Text>
                                <TextInput
                                    className={`bg-zinc-900 text-white px-5 ${isWeb ? 'py-2 text-sm' : 'py-3 text-base'} rounded-2xl border border-zinc-800 focus:border-zinc-500`}
                                    placeholder="Enter your full name"
                                    placeholderTextColor="#52525b"
                                    value={fullName}
                                    onChangeText={setFullName}
                                    autoCapitalize="words"
                                />
                            </View>

                            <View className={`${isWeb ? 'mb-4' : 'mb-5'}`}>
                                <Text className={`text-zinc-400 ${isWeb ? 'text-[10px]' : 'text-xs'} font-bold uppercase tracking-widest mb-2 ml-1`}>
                                    Email Address
                                </Text>
                                <TextInput
                                    className={`bg-zinc-900 text-white px-5 ${isWeb ? 'py-2 text-sm' : 'py-3 text-base'} rounded-2xl border border-zinc-800 focus:border-zinc-500`}
                                    placeholder="your@email.com"
                                    placeholderTextColor="#52525b"
                                    value={email}
                                    onChangeText={setEmail}
                                    autoCapitalize="none"
                                    keyboardType="email-address"
                                />
                            </View>

                            <View className={`${isWeb ? 'mb-4' : 'mb-5'}`}>
                                <Text className={`text-zinc-400 ${isWeb ? 'text-[10px]' : 'text-xs'} font-bold uppercase tracking-widest mb-2 ml-1`}>
                                    Phone Number
                                </Text>
                                <TextInput
                                    className={`bg-zinc-900 text-white px-5 ${isWeb ? 'py-2 text-sm' : 'py-3 text-base'} rounded-2xl border border-zinc-800 focus:border-zinc-500`}
                                    placeholder="Enter phone number"
                                    placeholderTextColor="#52525b"
                                    value={phone}
                                    onChangeText={setPhone}
                                    keyboardType="phone-pad"
                                />
                            </View>

                            <View className={`${isWeb ? 'mb-4' : 'mb-6'}`}>
                                <Text className={`text-zinc-400 ${isWeb ? 'text-[10px]' : 'text-xs'} font-bold uppercase tracking-widest mb-2 ml-1`}>
                                    Password
                                </Text>
                                <View className={`bg-zinc-900 rounded-2xl border border-zinc-800 flex-row items-center pr-2 focus-within:border-zinc-500`}>
                                    <TextInput
                                        className={`flex-1 text-white px-5 ${isWeb ? 'py-2 text-sm' : 'py-3 text-base'}`}
                                        placeholder="Create a password"
                                        placeholderTextColor="#52525b"
                                        value={password}
                                        onChangeText={setPassword}
                                        secureTextEntry={!showPassword}
                                    />
                                    <TouchableOpacity
                                        onPress={() => setShowPassword(!showPassword)}
                                        className="p-2"
                                    >
                                        <Ionicons
                                            name={showPassword ? "eye-off-outline" : "eye-outline"}
                                            size={isWeb ? 16 : 20}
                                            color="#71717a"
                                        />
                                    </TouchableOpacity>
                                </View>
                            </View>

                            {error && (
                                <View className="bg-rose-500/10 border border-rose-500/20 p-4 rounded-2xl mb-6">
                                    <Text className="text-rose-500 text-sm font-medium text-center">{error}</Text>
                                </View>
                            )}

                            {success && (
                                <View className="bg-emerald-500/10 border border-emerald-500/20 p-4 rounded-2xl mb-6">
                                    <Text className="text-emerald-500 text-sm font-medium text-center">{success}</Text>
                                </View>
                            )}

                            <TouchableOpacity
                                className={`bg-white ${isWeb ? 'py-2.5' : 'py-3'} rounded-2xl flex-row justify-center items-center shadow-lg shadow-white/10 ${loading ? 'opacity-70' : ''}`}
                                onPress={handleRegister}
                                disabled={loading}
                            >
                                {loading ? (
                                    <ActivityIndicator color="#000" />
                                ) : (
                                    <Text className={`text-black ${isWeb ? 'text-sm' : 'text-base'} font-black uppercase tracking-[2px]`}>
                                        Create Account
                                    </Text>
                                )}
                            </TouchableOpacity>
                        </View>
                    </View>
                </ScrollView>
            </KeyboardAvoidingView>
        </SafeScreen>
    );
}
