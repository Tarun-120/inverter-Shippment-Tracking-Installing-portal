'use client';
import { X } from 'lucide-react';

export default function TableModal({ visible, onClose, title, data, columns }) {
    if (!visible) return null;

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            {/* Backdrop */}
            <div 
                className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
                onClick={onClose}
            />
            
            {/* Modal Content */}
            <div className="relative bg-white w-full max-w-4xl rounded-lg shadow-xl flex flex-col max-h-[90vh]">
                {/* Header */}
                <div className="flex items-center justify-between p-4 border-b border-slate-100">
                    <h2 className="text-lg font-bold text-slate-900">{title}</h2>
                    <button 
                        onClick={onClose}
                        className="p-1 hover:bg-slate-100 rounded-md transition-colors text-slate-400"
                    >
                        <X size={20} />
                    </button>
                </div>

                {/* Table Area */}
                <div className="flex-1 overflow-auto p-4">
                    <div className="border border-slate-200 rounded-md overflow-hidden">
                        <table className="w-full text-left text-sm border-collapse">
                            <thead>
                                <tr className="bg-slate-50 border-b border-slate-200">
                                    {columns.map((col, idx) => (
                                        <th key={idx} className="px-4 py-3 font-bold text-slate-700">
                                            {col.header}
                                        </th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {data.length === 0 ? (
                                    <tr>
                                        <td colSpan={columns.length} className="px-4 py-8 text-center text-slate-400 italic">
                                            No data records found.
                                        </td>
                                    </tr>
                                ) : (
                                    data.map((row, rIdx) => (
                                        <tr key={rIdx} className="border-b border-slate-100 hover:bg-slate-50/50">
                                            {columns.map((col, cIdx) => (
                                                <td key={cIdx} className="px-4 py-3 text-slate-600">
                                                    {col.render ? col.render(row) : row[col.key]}
                                                </td>
                                            ))}
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* Footer */}
                <div className="p-4 border-t border-slate-100 flex justify-end">
                    <button 
                        onClick={onClose}
                        className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-md"
                    >
                        Close
                    </button>
                </div>
            </div>
        </div>
    );
}
