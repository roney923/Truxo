import React, { useState, useEffect, useRef } from 'react';
import { MapPin, Loader2, X } from 'lucide-react';

interface LocationData {
  name: string;
  city: string;
  state: string;
  country: string;
  lat: number;
  lon: number;
}

interface LocationAutocompleteProps {
  value: string;
  onChange: (val: LocationData) => void;
  placeholder?: string;
  id?: string;
}

export default function LocationAutocomplete({
  value,
  onChange,
  placeholder = 'Search location...',
  id
}: LocationAutocompleteProps) {
  const [inputValue, setInputValue] = useState(value);
  const [suggestions, setSuggestions] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const containerRef = useRef<HTMLDivElement>(null);
  const debounceTimer = useRef<NodeJS.Timeout | null>(null);

  // Sync with prop value
  useEffect(() => {
    setInputValue(value);
  }, [value]);

  // Click outside to close dropdown
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const fetchSuggestions = async (query: string) => {
    if (!query || query.trim().length < 3) {
      setSuggestions([]);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    try {
      // Nominatim search with addressdetails
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&addressdetails=1&q=${encodeURIComponent(
          query
        )}&limit=6`
      );
      if (!response.ok) throw new Error('Network error fetching suggestions');
      const data = await response.json();
      setSuggestions(data);
    } catch (err) {
      console.error('Error fetching autocomplete:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setInputValue(val);
    setIsOpen(true);
    setActiveIndex(-1);

    if (debounceTimer.current) {
      clearTimeout(debounceTimer.current);
    }

    debounceTimer.current = setTimeout(() => {
      fetchSuggestions(val);
    }, 500);
  };

  const selectSuggestion = (item: any) => {
    const addr = item.address || {};
    const city = addr.city || addr.town || addr.village || addr.suburb || addr.municipality || addr.county || '';
    const state = addr.state || '';
    const country = addr.country || '';
    const lat = parseFloat(item.lat);
    const lon = parseFloat(item.lon);
    
    // Construct short descriptive name
    const parts = [city, state, country].filter(Boolean);
    const displayName = parts.length > 0 ? parts.join(', ') : item.display_name;

    const locationData: LocationData = {
      name: displayName,
      city,
      state,
      country,
      lat,
      lon,
    };

    setInputValue(displayName);
    onChange(locationData);
    setIsOpen(false);
    setSuggestions([]);
    setActiveIndex(-1);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!isOpen) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (prev < suggestions.length - 1 ? prev + 1 : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (prev > 0 ? prev - 1 : suggestions.length - 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (activeIndex >= 0 && activeIndex < suggestions.length) {
        selectSuggestion(suggestions[activeIndex]);
      } else if (suggestions.length > 0) {
        selectSuggestion(suggestions[0]);
      }
    } else if (e.key === 'Escape') {
      setIsOpen(false);
      setActiveIndex(-1);
    }
  };

  const clearInput = () => {
    setInputValue('');
    onChange({ name: '', city: '', state: '', country: '', lat: 0, lon: 0 });
    setSuggestions([]);
    setIsOpen(false);
    setActiveIndex(-1);
  };

  return (
    <div ref={containerRef} className="relative w-full text-left" id={id}>
      <div className="relative">
        <MapPin className="absolute left-2.5 top-2.5 text-zinc-500 w-4 h-4" />
        <input
          type="text"
          value={inputValue}
          onChange={handleInputChange}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          className="w-full bg-zinc-900 border border-zinc-800 text-white pl-9 pr-8 py-2 text-xs rounded-lg focus:outline-none focus:border-amber-500 transition-all font-sans placeholder-zinc-500"
        />
        {isLoading && (
          <Loader2 className="absolute right-8 top-3 text-zinc-500 w-3.5 h-3.5 animate-spin" />
        )}
        {inputValue && (
          <button
            type="button"
            onClick={clearInput}
            className="absolute right-2.5 top-2.5 text-zinc-500 hover:text-white cursor-pointer transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {isOpen && suggestions.length > 0 && (
        <div className="absolute left-0 right-0 mt-1.5 bg-zinc-950 border border-zinc-800 rounded-xl overflow-hidden shadow-2xl z-50">
          <ul className="max-h-56 overflow-y-auto divide-y divide-zinc-900">
            {suggestions.map((item, idx) => {
              const parts = [
                item.address?.city || item.address?.town || item.address?.village || item.address?.suburb,
                item.address?.state,
                item.address?.country
              ].filter(Boolean);
              
              const shortName = parts.length > 0 ? parts.join(', ') : item.display_name;

              return (
                <li
                  key={item.place_id || idx}
                  onClick={() => selectSuggestion(item)}
                  className={`px-3 py-2.5 text-[11px] leading-snug cursor-pointer transition-all flex items-start gap-2.5 ${
                    activeIndex === idx
                      ? 'bg-amber-500 text-black font-semibold'
                      : 'text-zinc-300 hover:bg-zinc-900 hover:text-white'
                  }`}
                >
                  <MapPin className={`w-3.5 h-3.5 shrink-0 mt-0.5 ${activeIndex === idx ? 'text-black' : 'text-amber-500'}`} />
                  <div>
                    <span className="block font-bold">{shortName}</span>
                    <span className={`block text-[9px] mt-0.5 truncate max-w-xs ${activeIndex === idx ? 'text-black/75' : 'text-zinc-500'}`}>
                      {item.display_name}
                    </span>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
