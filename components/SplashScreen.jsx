'use client';
import Image from 'next/image';
import { useEffect, useState } from 'react';

export default function SplashScreen() {
    const [logoOpacity, setLogoOpacity] = useState(0);
    const [iconOpacity, setIconOpacity] = useState(0);
    const [bgOpacity, setBgOpacity] = useState(0);

    useEffect(() => {
        const t1 = setTimeout(() => setLogoOpacity(1), 100);
        const t2 = setTimeout(() => setIconOpacity(1), 400);
        const t3 = setTimeout(() => setBgOpacity(1), 700);
        return () => { clearTimeout(t1); clearTimeout(t2); clearTimeout(t3); };
    }, []);

    return (
        <div className="flex flex-1 min-h-screen bg-black items-center justify-center relative overflow-hidden">
            {/* Background watermark */}
            <div
                className="absolute inset-0 flex items-center justify-center transition-opacity duration-1000"
                style={{ opacity: bgOpacity * 0.15 }}
            >
                <div className="relative w-[120vw] h-[60vh]">
                    <Image
                        src="/assets/voltcore_watermark.png"
                        alt="VoltCore background"
                        fill
                        style={{ objectFit: 'contain' }}
                    />
                </div>
            </div>

            {/* Content */}
            <div className="flex flex-col items-center justify-center z-10">
                {/* Primary logo */}
                <div
                    className="relative transition-all duration-1000 w-48 h-16 mb-3"
                    style={{ opacity: logoOpacity, transform: `scale(${0.8 + logoOpacity * 0.2})` }}
                >
                    <Image
                        src="/assets/voltcore_logo_white.png"
                        alt="VoltCore Logo"
                        fill
                        style={{ objectFit: 'contain' }}
                        priority
                    />
                </div>

            </div>
        </div>
    );
}
