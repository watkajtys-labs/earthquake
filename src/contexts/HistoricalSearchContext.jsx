import React, { createContext, useState, useContext, useCallback } from 'react';

const HistoricalSearchContext = createContext(undefined);

export const HistoricalSearchProvider = ({ children }) => {
    const [searchResults, setSearchResults] = useState([]);
    const [isSearching, setIsSearching] = useState(false);
    const [searchError, setSearchError] = useState(null);
    const [activeFilters, setActiveFilters] = useState(null);

    const performSearch = useCallback(async (filters) => {
        setIsSearching(true);
        setSearchError(null);
        
        try {
            const queryParams = new URLSearchParams();
            if (filters.startDate) queryParams.append('startDate', filters.startDate);
            if (filters.endDate) queryParams.append('endDate', filters.endDate);
            if (filters.depthCategory) queryParams.append('depthCategory', filters.depthCategory);
            if (filters.minMag) queryParams.append('minMag', filters.minMag);
            if (filters.maxMag) queryParams.append('maxMag', filters.maxMag);

            const response = await fetch(`/api/search-earthquakes?${queryParams.toString()}`);
            
            if (!response.ok) {
                throw new Error(`Search failed: ${response.statusText}`);
            }

            const data = await response.json();
            setSearchResults(data);
            setActiveFilters(filters);
        } catch (error) {
            console.error("Historical search error:", error);
            setSearchError(error.message || "Failed to perform search");
            setSearchResults([]);
        } finally {
            setIsSearching(false);
        }
    }, []);

    const clearSearch = useCallback(() => {
        setSearchResults([]);
        setSearchError(null);
        setActiveFilters(null);
    }, []);

    const value = {
        searchResults,
        isSearching,
        searchError,
        activeFilters,
        performSearch,
        clearSearch
    };

    return (
        <HistoricalSearchContext.Provider value={value}>
            {children}
        </HistoricalSearchContext.Provider>
    );
};

export const useHistoricalSearch = () => {
    const context = useContext(HistoricalSearchContext);
    if (context === undefined) {
        throw new Error('useHistoricalSearch must be used within a HistoricalSearchProvider');
    }
    return context;
};
