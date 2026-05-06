import { Stack } from 'expo-router';

export default function ShipmentsLayout() {
    return (
        <Stack screenOptions={{ headerShown: false }}>
            <Stack.Screen name="index" />
            <Stack.Screen name="all" />
            <Stack.Screen name="[id]/index" />
        </Stack>
    );
}
