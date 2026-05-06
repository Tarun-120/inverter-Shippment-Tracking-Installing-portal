'use client';
import { usePathname } from 'next/navigation';
import { 
    Bell, 
    Search, 
    Menu, 
    User,
    ChevronRight,
    Search as SearchIcon
} from 'lucide-react';
import useAuth from '../hooks/useAuth';

export default function Navbar({ onMenuClick }) {
    const pathname = usePathname();
    const { user } = useAuth();

    // Simple breadcrumb logic
    const pathSegments = pathname.split('/').filter(Boolean);
    const pageTitle = pathSegments.length > 0 
        ? pathSegments[pathSegments.length - 1].replace(/-/g, ' ').toUpperCase()
        : 'DASHBOARD';

    return (
        <nav className="sticky top-0 z-30 flex h-16 w-full items-center justify-between border-b border-slate-800 bg-[#020617]/80 px-4 backdrop-blur-md md:px-8">
            <div className="flex items-center gap-4">
                <button 
                    onClick={onMenuClick}
                    className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-800 text-slate-400 hover:bg-slate-900 md:hidden"
                >
                    <Menu size={20} />
                </button>

                <div className="hidden items-center gap-2 text-xs font-medium text-slate-500 md:flex">
                    <span className="hover:text-slate-300 cursor-pointer">App</span>
                    <ChevronRight size={12} />
                    <span className="text-slate-100 font-bold tracking-tight">{pageTitle}</span>
                </div>
                <h1 className="text-sm font-bold tracking-tight text-white md:hidden">{pageTitle}</h1>
            </div>

            <div className="flex items-center gap-3 md:gap-6">
                <div className="hidden lg:flex items-center gap-2 px-3 py-1.5 bg-slate-900 rounded-lg border border-slate-800 text-slate-500 group focus-within:border-indigo-500/50 transition-all">
                    <SearchIcon size={14} className="group-focus-within:text-indigo-400" />
                    <input 
                        type="text" 
                        placeholder="Search records..." 
                        className="bg-transparent border-none text-xs text-slate-100 placeholder:text-slate-500 focus:ring-0 w-48 outline-none"
                    />
                    <kbd className="text-[10px] font-sans font-bold bg-slate-800 text-slate-400 px-1.5 rounded border border-slate-700 shadow-sm ml-2">⌘K</kbd>
                </div>

                <button className="relative p-2 text-slate-400 hover:text-white hover:bg-slate-900 rounded-lg transition-colors">
                    <Bell size={20} />
                    <span className="absolute top-2.5 right-2.5 flex h-1.5 w-1.5 rounded-full bg-indigo-500"></span>
                </button>

                <div className="h-8 w-[1px] bg-slate-800"></div>

                <div className="flex items-center gap-3 pl-1">
                    <div className="hidden text-right md:block">
                        <p className="text-xs font-bold text-slate-100 leading-tight">{user?.full_name || 'Admin User'}</p>
                        <p className="text-[10px] font-medium text-slate-400 leading-tight uppercase tracking-wider">Fleet Manager</p>
                    </div>
                    <div className="h-9 w-9 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 p-[2px] shadow-lg shadow-indigo-500/10">
                        <div className="flex h-full w-full items-center justify-center rounded-full bg-slate-900 text-indigo-400">
                            <User size={18} />
                        </div>
                    </div>
                </div>
            </div>
        </nav>
    );
}
