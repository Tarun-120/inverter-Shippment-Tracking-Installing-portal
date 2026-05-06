'use client';
import { useEffect, useState } from 'react';
import SplashScreen from '../components/SplashScreen';
import LoginPage from './login/page';

export default function RootPage() {
    const [showSplash, setShowSplash] = useState(true);

    useEffect(() => {
        const timer = setTimeout(() => setShowSplash(false), 3000);
        return () => clearTimeout(timer);
    }, []);

    return (
        <div className="flex-1 bg-black min-h-screen">
            {showSplash ? <SplashScreen /> : <LoginPage />}
        </div>
    );
}
