'use client';
import { Check, ChevronDown, Box, Store, MapPin } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

const NAV_OPTIONS = [
    { id: 'products', name: 'Product Models', route: '/products', icon: Box },
    { id: 'warehouses', name: 'Warehouses', route: '/warehouse', icon: Store },
    { id: 'sites', name: 'Sites', route: '/master/sites', icon: MapPin },
];

export default function MasterNavDropdown({ currentActiveId }) {
    const [visible, setVisible] = useState(false);
    const router = useRouter();

    const activeOption = NAV_OPTIONS.find(opt => opt.id === currentActiveId) || NAV_OPTIONS[0];

    const handleSelect = (route) => {
        setVisible(false);
        router.push(route);
    };

    return (
        <div className="relative">
            <button
                onClick={() => setVisible(!visible)}
                className="flex items-center bg-white h-10 px-5 rounded-md border border-slate-200 hover:border-indigo-500 transition-all group shadow-sm"
            >
                <span className="text-slate-900 text-xs font-bold uppercase tracking-widest mr-3">{activeOption.name}</span>
                <ChevronDown size={14} className={`text-slate-400 transition-transform duration-300 group-hover:text-indigo-600 ${visible ? 'rotate-180' : ''}`} />
            </button>

            {visible && (
                <>
                    {/* Backdrop */}
                    <div className="fixed inset-0 z-40 bg-slate-950/20 backdrop-blur-[1px]" onClick={() => setVisible(false)} />
                    
                    {/* Dropdown */}
                    <div className="absolute top-full left-0 mt-2 bg-white w-[240px] rounded-lg border border-slate-200 p-2 shadow-xl z-50 origin-top-left">
                        <div className="px-4 py-2 mb-1">
                            <p className="text-slate-400 text-[10px] font-black uppercase tracking-[2px]">Navigate Archive</p>
                        </div>
                        <div className="space-y-1">
                            {NAV_OPTIONS.map((option) => {
                                const isActive = option.id === currentActiveId;
                                const Icon = option.icon;
                                return (
                                    <button
                                        key={option.id}
                                        onClick={() => handleSelect(option.route)}
                                        className={`flex items-center w-full p-2.5 rounded-md transition-all group ${isActive ? 'bg-indigo-600 text-white' : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900'}`}
                                    >
                                        <div className={`w-8 h-8 rounded-md flex items-center justify-center mr-4 shrink-0 transition-colors ${isActive ? 'bg-white/20' : 'bg-slate-100 group-hover:bg-slate-200'}`}>
                                            <Icon size={16} />
                                        </div>
                                        <span className={`text-xs font-bold uppercase tracking-widest flex-1 text-left`}>
                                            {option.name}
                                        </span>
                                        {isActive && <Check size={16} className="text-white" />}
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                </>
            )}

            <style jsx>{`
                @keyframes fade-in { from { opacity: 0; } to { opacity: 1; } }
                .animate-fade-in { animation: fade-in 0.2s ease-out; }
            `}</style>
        </div>
    );
}
