'use client';
import {
    ChevronLeft,
    ChevronRight,
    LayoutDashboard,
    LogOut,
    Shield,
    Truck,
    Users,
    Factory,
    Settings,
    X,
} from 'lucide-react';
import { useRouter, usePathname } from 'next/navigation';
import useAuth from '../hooks/useAuth';

const NAV_ITEMS = [
    { name: 'Bess Fleets',  icon: Factory,         path: '/home'      },
    { name: 'Shipments',    icon: Truck,            path: '/shipments' },
    { name: 'Engineers',    icon: Users,            path: '/engineers' },
    { name: 'Master',       icon: LayoutDashboard,  path: '/products'  },
];

function NavItem({ item, isCollapsed, pathname, onClick }) {
    const isActive = pathname === item.path || pathname?.startsWith(item.path + '/');
    return (
        <button
            onClick={onClick}
            title={isCollapsed ? item.name : ''}
            className={`
                w-full flex items-center gap-3 rounded-xl transition-all duration-150
                ${isCollapsed ? 'justify-center p-2.5' : 'px-3 py-2.5'}
                ${isActive
                    ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/25'
                    : 'text-slate-500 hover:bg-slate-100 hover:text-slate-800'}
            `}
        >
            <item.icon size={17} className="shrink-0" />
            {!isCollapsed && (
                <span className={`text-sm font-medium truncate ${isActive ? 'font-semibold' : ''}`}>
                    {item.name}
                </span>
            )}
        </button>
    );
}

function SidebarContent({ isCollapsed, toggleCollapse, closeMobile, isMobile }) {
    const router = useRouter();
    const pathname = usePathname();
    const { logout, user } = useAuth();

    const handleLogout = () => {
        logout();
        router.push('/login');
    };

    const initials = user?.full_name
        ? user.full_name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()
        : 'A';

    return (
        <div className="flex flex-col h-full bg-white border-r border-slate-100">
            {/* Brand header */}
            <div className={`flex items-center h-16 px-4 border-b border-slate-100 shrink-0 ${isCollapsed ? 'justify-center' : 'justify-between'}`}>
                {!isCollapsed && (
                    <div className="flex items-center gap-2.5">
                        <div className="h-7 w-7 rounded-lg bg-indigo-600 flex items-center justify-center shrink-0">
                            <Shield size={14} className="text-white" />
                        </div>
                        <span className="text-sm font-bold text-slate-900 tracking-tight">VOLTCORE</span>
                    </div>
                )}
                {isCollapsed && (
                    <div className="h-7 w-7 rounded-lg bg-indigo-600 flex items-center justify-center">
                        <Shield size={14} className="text-white" />
                    </div>
                )}
                {isMobile ? (
                    <button
                        onClick={closeMobile}
                        className="h-7 w-7 flex items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                    >
                        <X size={16} />
                    </button>
                ) : (
                    <button
                        onClick={toggleCollapse}
                        className={`hidden md:flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 text-slate-400 hover:bg-slate-50 hover:text-slate-600 transition-colors ${isCollapsed ? 'mt-0' : ''}`}
                    >
                        {isCollapsed ? <ChevronRight size={14} /> : <ChevronLeft size={14} />}
                    </button>
                )}
            </div>

            {/* Nav */}
            <nav className="flex-1 overflow-y-auto overflow-x-hidden p-3 no-scrollbar">
                {!isCollapsed && (
                    <p className="px-3 mb-2 text-[9px] font-bold uppercase tracking-widest text-slate-400">
                        Navigation
                    </p>
                )}
                <div className="space-y-1">
                    {NAV_ITEMS.map(item => (
                        <NavItem
                            key={item.path}
                            item={item}
                            isCollapsed={isCollapsed}
                            pathname={pathname}
                            onClick={() => {
                                router.push(item.path);
                                closeMobile?.();
                            }}
                        />
                    ))}
                </div>
            </nav>

            {/* User / Sign Out */}
            <div className="p-3 border-t border-slate-100 shrink-0 space-y-1">
                {!isCollapsed && (
                    <div className="flex items-center gap-2.5 px-3 py-2 rounded-xl bg-slate-50 mb-2">
                        <div className="h-7 w-7 rounded-full bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center shrink-0">
                            <span className="text-white text-[10px] font-bold">{initials}</span>
                        </div>
                        <div className="min-w-0">
                            <p className="text-xs font-semibold text-slate-800 truncate leading-tight">
                                {user?.full_name || 'Admin User'}
                            </p>
                            <p className="text-[9px] text-slate-400 uppercase tracking-wider leading-tight mt-0.5">
                                Fleet Manager
                            </p>
                        </div>
                    </div>
                )}

                <button
                    onClick={handleLogout}
                    title={isCollapsed ? 'Sign Out' : ''}
                    className={`w-full flex items-center gap-3 rounded-xl px-3 py-2 text-slate-500 hover:bg-rose-50 hover:text-rose-600 transition-colors ${isCollapsed ? 'justify-center p-2.5' : ''}`}
                >
                    <LogOut size={15} className="shrink-0" />
                    {!isCollapsed && <span className="text-sm font-medium">Sign Out</span>}
                </button>
            </div>
        </div>
    );
}

export default function Sidebar({ isCollapsed, toggleCollapse, mobileOpen, setMobileOpen }) {
    return (
        <>
            {/* Desktop sidebar */}
            <aside
                className={`hidden md:flex flex-col fixed inset-y-0 left-0 z-40 transition-all duration-200 ${isCollapsed ? 'w-[60px]' : 'w-56'}`}
            >
                <SidebarContent
                    isCollapsed={isCollapsed}
                    toggleCollapse={toggleCollapse}
                    isMobile={false}
                />
            </aside>
            {/* Desktop spacer */}
            <div className={`hidden md:block shrink-0 transition-all duration-200 ${isCollapsed ? 'w-[60px]' : 'w-56'}`} />

            {/* Mobile drawer */}
            <div
                className={`fixed inset-y-0 left-0 z-50 w-56 transform transition-transform duration-200 md:hidden ${mobileOpen ? 'translate-x-0' : '-translate-x-full'}`}
            >
                <SidebarContent
                    isCollapsed={false}
                    toggleCollapse={toggleCollapse}
                    closeMobile={() => setMobileOpen(false)}
                    isMobile={true}
                />
            </div>
        </>
    );
}
