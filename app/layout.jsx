'use client';
import { usePathname } from 'next/navigation';
import { useState, useEffect } from 'react';
import '../styles/globals.css';
import Sidebar from '../components/Sidebar';
import { Menu, Shield } from 'lucide-react';

export default function RootLayout({ children }) {
    return (
        <html lang="en">
            <head>
                <title>VoltCore BESS Management</title>
                <meta name="description" content="Battery Energy Storage System Fleet Management" />
                <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=0" />
                <link rel="preconnect" href="https://fonts.googleapis.com" />
                <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
                <link href="https://fonts.googleapis.com/css2?family=Inter:ital,opsz,wght@0,14..32,100..900;1,14..32,100..900&display=swap" rel="stylesheet" />
            </head>
            <body className="bg-slate-50 font-sans selection:bg-indigo-500/30 selection:text-indigo-600 antialiased text-slate-900">
                <AppLayout>{children}</AppLayout>
            </body>
        </html>
    );
}

function AppLayout({ children }) {
    const pathname = usePathname();
    const [isSidebarOpen, setIsSidebarOpen] = useState(true);
    const [isMobileOpen, setIsMobileOpen] = useState(false);

    useEffect(() => {
        setIsMobileOpen(false);
    }, [pathname]);

    const authPages = ['/', '/login', '/auth/register'];
    const isAuthPage = authPages.includes(pathname) || pathname?.startsWith('/auth/');

    if (isAuthPage) {
        return (
            <div className="min-h-screen bg-slate-50 flex flex-col justify-center">
                {children}
            </div>
        );
    }

    return (
        <div className="flex min-h-screen bg-slate-50">
            <Sidebar
                isCollapsed={!isSidebarOpen}
                toggleCollapse={() => setIsSidebarOpen(prev => !prev)}
                mobileOpen={isMobileOpen}
                setMobileOpen={setIsMobileOpen}
            />

            <div className="flex-1 flex flex-col min-w-0 min-h-screen">
                {/* Mobile top bar */}
                <div className="sticky top-0 z-30 flex items-center h-12 px-4 bg-white border-b border-slate-100 md:hidden">
                    <button
                        onClick={() => setIsMobileOpen(true)}
                        className="h-8 w-8 flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 mr-3"
                    >
                        <Menu size={18} />
                    </button>
                    <div className="flex items-center gap-2">
                        <div className="h-6 w-6 rounded-lg bg-indigo-600 flex items-center justify-center">
                            <Shield size={12} className="text-white" />
                        </div>
                        <span className="text-sm font-bold text-slate-900 tracking-tight">VOLTCORE</span>
                    </div>
                </div>

                <main className="flex-1 overflow-x-hidden p-4 md:p-8">
                    <div className="max-w-[1400px] mx-auto">
                        {children}
                    </div>
                </main>
            </div>

            {/* Mobile backdrop */}
            {isMobileOpen && (
                <div
                    className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-40 md:hidden"
                    onClick={() => setIsMobileOpen(false)}
                />
            )}
        </div>
    );
}
