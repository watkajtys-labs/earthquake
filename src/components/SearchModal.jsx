import React, { useState } from 'react';
import { useHistoricalSearch } from '../contexts/HistoricalSearchContext';
import { useUIState } from '../contexts/UIStateContext';

const SearchModal = () => {
    const { isSearchModalOpen, setIsSearchModalOpen, setActiveSidebarView } = useUIState();
    const { performSearch, isSearching } = useHistoricalSearch();

    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');
    const [depthCategory, setDepthCategory] = useState('all');
    const [minMag, setMinMag] = useState('');
    const [maxMag, setMaxMag] = useState('');
    const [showConfirm, setShowConfirm] = useState(false);

    if (!isSearchModalOpen) return null;

    const handleSearch = async () => {
        if (!startDate || !endDate) {
            alert('Please select both start and end dates.');
            return;
        }

        const start = new Date(startDate);
        const end = new Date(endDate);
        const diffYears = (end - start) / (1000 * 60 * 60 * 24 * 365.25);

        if (diffYears > 5 && !showConfirm) {
            setShowConfirm(true);
            return;
        }

        await performSearch({ startDate, endDate, depthCategory, minMag, maxMag });
        setIsSearchModalOpen(false);
        setShowConfirm(false);
        setActiveSidebarView('historicalResults');
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
            <div className="bg-slate-800 rounded-lg shadow-xl border border-slate-700 w-full max-w-md overflow-hidden">
                <div className="p-4 border-b border-slate-700 flex justify-between items-center bg-slate-900">
                    <h2 className="text-lg font-semibold text-white">Historical Earthquake Search</h2>
                    <button 
                        onClick={() => setIsSearchModalOpen(false)}
                        className="text-slate-400 hover:text-white"
                    >
                        ✕
                    </button>
                </div>
                
                <div className="p-4 space-y-4 text-sm text-slate-300">
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-xs font-medium mb-1">Start Date</label>
                            <input 
                                type="date" 
                                value={startDate}
                                onChange={e => setStartDate(e.target.value)}
                                className="w-full bg-slate-700 border border-slate-600 rounded p-2 text-white outline-none focus:border-indigo-500"
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-medium mb-1">End Date</label>
                            <input 
                                type="date" 
                                value={endDate}
                                onChange={e => setEndDate(e.target.value)}
                                className="w-full bg-slate-700 border border-slate-600 rounded p-2 text-white outline-none focus:border-indigo-500"
                            />
                        </div>
                    </div>

                    <div>
                        <label className="block text-xs font-medium mb-1">Depth Category</label>
                        <select 
                            value={depthCategory}
                            onChange={e => setDepthCategory(e.target.value)}
                            className="w-full bg-slate-700 border border-slate-600 rounded p-2 text-white outline-none focus:border-indigo-500"
                        >
                            <option value="all">All Depths</option>
                            <option value="shallow">Shallow (&lt; 70km)</option>
                            <option value="intermediate">Intermediate (70-300km)</option>
                            <option value="deep">Deep (300-700km)</option>
                        </select>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-xs font-medium mb-1">Min Magnitude</label>
                            <input 
                                type="number" 
                                step="0.1"
                                placeholder="e.g. 2.5"
                                value={minMag}
                                onChange={e => setMinMag(e.target.value)}
                                className="w-full bg-slate-700 border border-slate-600 rounded p-2 text-white outline-none focus:border-indigo-500"
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-medium mb-1">Max Magnitude</label>
                            <input 
                                type="number" 
                                step="0.1"
                                placeholder="e.g. 9.0"
                                value={maxMag}
                                onChange={e => setMaxMag(e.target.value)}
                                className="w-full bg-slate-700 border border-slate-600 rounded p-2 text-white outline-none focus:border-indigo-500"
                            />
                        </div>
                    </div>

                    {showConfirm && (
                        <div className="p-3 bg-yellow-900/40 border border-yellow-700 text-yellow-300 rounded text-xs mt-4">
                            You selected a date range larger than 5 years. This query might take some time. Are you sure?
                        </div>
                    )}

                    <div className="pt-4 flex justify-end space-x-3">
                        <button 
                            onClick={() => setIsSearchModalOpen(false)}
                            className="px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded text-sm transition-colors"
                        >
                            Cancel
                        </button>
                        <button 
                            onClick={handleSearch}
                            disabled={isSearching}
                            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded text-sm font-medium transition-colors disabled:opacity-50"
                        >
                            {isSearching ? 'Searching...' : (showConfirm ? 'Confirm Search' : 'Search')}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default SearchModal;
