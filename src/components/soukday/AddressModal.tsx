'use client';

import React, { useState, useRef, useEffect } from 'react';
import { useCart } from '@/context/SoukdayCartContext';
import { POPULAR_LOCATIONS } from '@/data/mockData';
import {
  geocodeAddressQuery,
  fetchAddressSuggestions,
  fetchPlaceDetailsById,
  PlaceSuggestion,
} from '@/services/soukdayApi';
import { X, MapPin, ArrowRight, Loader2 } from 'lucide-react';

export default function AddressModal() {
  const { isAddressModalOpen, setIsAddressModalOpen, selectedAddress, setSelectedAddress } = useCart();
  const [postalInput, setPostalInput] = useState(selectedAddress?.postalCode || '');
  const [addressError, setAddressError] = useState<string | null>(null);
  const [isGeocoding, setIsGeocoding] = useState(false);
  const [suggestions, setSuggestions] = useState<PlaceSuggestion[]>([]);
  const [loadingSuggestions, setLoadingSuggestions] = useState(false);
  const skipNextFetchRef = useRef(false);

  React.useEffect(() => {
    skipNextFetchRef.current = true;
    setPostalInput(selectedAddress?.address || selectedAddress?.postalCode || '');
    setSuggestions([]);
  }, [selectedAddress, isAddressModalOpen]);

  useEffect(() => {
    if (!isAddressModalOpen) return;
    if (skipNextFetchRef.current) {
      skipNextFetchRef.current = false;
      return;
    }
    const q = postalInput.trim();
    if (q.length < 2) {
      setSuggestions([]);
      return;
    }
    const timer = setTimeout(async () => {
      setLoadingSuggestions(true);
      const apiPlaces = await fetchAddressSuggestions(q, 'fr');
      const localMatches: PlaceSuggestion[] = POPULAR_LOCATIONS.filter(
        (loc) =>
          loc.city.toLowerCase().includes(q.toLowerCase()) ||
          loc.label.toLowerCase().includes(q.toLowerCase()) ||
          loc.postalCode.replace(/\s+/g, '').toLowerCase().includes(q.replace(/\s+/g, '').toLowerCase())
      ).map((loc) => ({
        placeId: `preset:${loc.postalCode}`,
        mainText: `${loc.label} (${loc.postalCode})`,
        secondaryText: 'QC, Canada',
        description: `${loc.city}, QC ${loc.postalCode}`,
      }));

      const combined = [...apiPlaces];
      localMatches.forEach((lm) => {
        if (!combined.some((c) => c.description.toLowerCase() === lm.description.toLowerCase())) {
          combined.unshift(lm);
        }
      });
      setSuggestions(combined.slice(0, 6));
      setLoadingSuggestions(false);
    }, 280);

    return () => clearTimeout(timer);
  }, [postalInput, isAddressModalOpen]);

  const handleSelectSuggestion = async (item: PlaceSuggestion) => {
    setAddressError(null);
    setSuggestions([]);
    if (item.placeId.startsWith('preset:')) {
      const code = item.placeId.replace('preset:', '');
      const matched = POPULAR_LOCATIONS.find((l) => l.postalCode === code);
      if (matched) {
        setSelectedAddress({
          address: `${matched.city}, QC ${matched.postalCode}`,
          city: matched.city,
          state: 'QC',
          country: 'CA',
          postalCode: matched.postalCode,
          lat: (matched as any).lat || 45.5017,
          lng: (matched as any).lng || -73.5673,
        });
        setIsAddressModalOpen(false);
        return;
      }
    }

    setIsGeocoding(true);
    const geo = await fetchPlaceDetailsById(item.placeId, 'fr');
    setIsGeocoding(false);
    if (!geo) {
      setAddressError('Impossible de charger les coordonnées de cette adresse.');
      return;
    }

    setSelectedAddress({
      address: geo.formattedAddress || item.description,
      city: geo.city || item.mainText,
      state: geo.state || '',
      country: geo.country || 'CA',
      postalCode: geo.postalCode || '',
      lat: geo.lat,
      lng: geo.lng,
      latitude: geo.lat,
      longitude: geo.lng,
    });
    setIsAddressModalOpen(false);
  };

  // Prevent background scrolling when modal is open
  React.useEffect(() => {
    if (isAddressModalOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isAddressModalOpen]);

  // Handle escape key
  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isAddressModalOpen) {
        setIsAddressModalOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isAddressModalOpen, setIsAddressModalOpen]);

  const handleCustomPostal = async (e: React.FormEvent) => {
    e.preventDefault();
    const raw = postalInput.trim();
    const clean = raw.toUpperCase();
    if (!clean) return;
    setAddressError(null);

    const matched = POPULAR_LOCATIONS.find(
      (loc) => loc.postalCode.replace(/\s+/g, '') === clean.replace(/\s+/g, '') ||
               loc.city.toLowerCase() === clean.toLowerCase()
    );

    if (matched) {
      setSelectedAddress({
        address: `${matched.city}, QC`,
        city: matched.city,
        state: 'QC',
        country: 'CA',
        postalCode: matched.postalCode,
        lat: (matched as any).lat || 45.5017,
        lng: (matched as any).lng || -73.5673,
      });
      setIsAddressModalOpen(false);
      return;
    }

    setIsGeocoding(true);
    const geo = await geocodeAddressQuery(raw);
    setIsGeocoding(false);

    if (!geo) {
      setAddressError('Adresse ou code postal introuvable. Veuillez vérifier.');
      return;
    }

    setSelectedAddress({
      address: geo.formattedAddress,
      city: geo.city || raw,
      state: geo.state || '',
      country: geo.country || '',
      postalCode: geo.postalCode || clean,
      lat: geo.lat,
      lng: geo.lng,
      latitude: geo.lat,
      longitude: geo.lng,
    });

    setIsAddressModalOpen(false);
  };

  return (
    <div 
      className={`fixed inset-0 z-50 overflow-y-auto transition-all duration-300 ${
        isAddressModalOpen ? 'visible pointer-events-auto' : 'invisible pointer-events-none delay-300'
      }`}
      aria-hidden={!isAddressModalOpen}
    >
      {/* Backdrop */}
      <div 
        className={`fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity duration-300 ease-in-out ${
          isAddressModalOpen ? 'opacity-100' : 'opacity-0'
        }`}
        onClick={() => setIsAddressModalOpen(false)}
      />

      <div className="min-h-full flex items-center justify-center p-4">
        <div 
          className={`relative bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-stone-100 space-y-5 transform transition-all duration-300 ease-out ${
            isAddressModalOpen ? 'scale-100 opacity-100 translate-y-0' : 'scale-95 opacity-0 translate-y-3'
          }`}
        >
          
          {/* Header */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-[#FCEFEA] text-[#F68B62] border border-[#F68B62]/20 flex items-center justify-center shadow-xs">
                <MapPin className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-base font-black text-stone-900">Adresse de livraison</h3>
                <p className="text-xs text-stone-500">Pour afficher les magasins et boucheries qui vous livrent</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {selectedAddress && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedAddress(null);
                    setPostalInput('');
                  }}
                  className="text-[11px] font-semibold text-stone-500 hover:text-red-500 underline mr-2"
                >
                  Effacer
                </button>
              )}
              <button
                type="button"
                onClick={() => setIsAddressModalOpen(false)}
                className="w-8 h-8 rounded-full hover:bg-stone-100 active:scale-95 flex items-center justify-center text-stone-400 hover:text-stone-700 hover:rotate-90 transition-all duration-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>


          {/* Postal code / address input form */}
          <form onSubmit={handleCustomPostal} className="space-y-2 relative">
            <label className="text-xs font-bold text-stone-700 block">
              Entrez votre adresse, code postal ou ville :
            </label>
            <div className="flex gap-2 relative">
              <div className="relative flex-1">
                <input
                  type="text"
                  value={postalInput}
                  onChange={(e) => setPostalInput(e.target.value)}
                  autoComplete="off"
                  placeholder="Ex: 100 Rue Ste-Catherine, Montréal, M5V 2T6"
                  className="w-full px-4 pr-8 py-2.5 rounded-xl bg-stone-50 border border-stone-200 focus:border-[#F68B62] focus:bg-white text-sm font-semibold text-stone-900 focus:outline-none"
                />
                {loadingSuggestions && (
                  <span className="absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none flex items-center justify-center">
                    <Loader2 className="w-4 h-4 text-[#F68B62] animate-spin" />
                  </span>
                )}
              </div>
              <button
                type="submit"
                disabled={isGeocoding}
                className="px-4 py-2.5 bg-[#F68B62] hover:bg-[#e07750] disabled:opacity-60 text-white font-bold text-xs rounded-xl flex items-center gap-1 cursor-pointer"
              >
                <span>{isGeocoding ? '...' : 'Valider'}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
            {suggestions.length > 0 && (
              <div className="bg-white rounded-xl border border-stone-200 shadow-lg overflow-hidden max-h-56 overflow-y-auto">
                {suggestions.map((item) => (
                  <button
                    key={item.placeId}
                    type="button"
                    onClick={() => handleSelectSuggestion(item)}
                    className="w-full px-3.5 py-2.5 text-left hover:bg-[#FCEFEA]/60 flex items-start gap-2.5 border-b border-stone-100 last:border-b-0 transition-colors cursor-pointer"
                  >
                    <MapPin className="w-4 h-4 text-[#F68B62] mt-0.5 shrink-0" />
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-stone-900 truncate">{item.mainText}</div>
                      {item.secondaryText && (
                        <div className="text-[11px] text-stone-500 truncate">{item.secondaryText}</div>
                      )}
                    </div>
                  </button>
                ))}
              </div>
            )}
            {addressError && (
              <p className="text-xs font-semibold text-red-600">{addressError}</p>
            )}
          </form>

        </div>
      </div>
    </div>
  );
}
