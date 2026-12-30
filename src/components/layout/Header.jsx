'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { useSelector, useDispatch } from 'react-redux';
import { setSelectedLanguage } from '@/redux/slices/languageSlice';
import { setFilterSearch } from '@/redux/slices/productFilterSlice';
import { useCart } from '@/context/SoukdayCartContext';
import { useTranslation } from '@/utils/translation';
import { useLocalizedRouter } from '@/utils/localizedNav';
import * as api from '@/api/apiRoutes';
import { formatPriceDisplay } from '@/lib/utils';
import { 
  MapPin, 
  Menu,
  Search, 
  ShoppingCart, 
  Globe, 
  ChevronDown, 
  User,
  Truck,
  Clock,
  Calendar,
  Store as StoreIcon,
  ArrowRight,
  Loader2
} from 'lucide-react';
import SoukdaySidebarDrawer from './SoukdaySidebarDrawer';

const Login = dynamic(() => import('../login/Login'), { ssr: false });

function CanadaFlag({ className = "w-4 h-3" }) {
  return (
    <svg 
      viewBox="0 0 640 480" 
      className={className} 
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path fill="#d80621" d="M0 0h640v480H0z"/>
      <path fill="#ffffff" d="M160 0h320v480H160z"/>
      <path fill="#d80621" d="m320 72.8 13.6 42.6 30.6-20.9-10 40 44-7.4-23.7 34.3 43.1 19.3-43 14 18.3 38.6-35.3-7.5 4.3 39-31.9-25.7-4 75.8h-12l-4-75.8-31.9 25.7 4.3-39-35.3 7.5 18.3-38.6-43-14 43.1-19.3-23.7-34.3 44 7.4-10-40 30.6 20.9z"/>
    </svg>
  );
}

export default function Header() {
  const dispatch = useDispatch();
  const settingState = useSelector((state) => state.Setting);
  const languageState = useSelector((state) => state.Language);
  const user = useSelector((state) => state.User?.user);
  const { currentCode, isFrench } = useTranslation();
  
  const router = useLocalizedRouter();
  const [showLogin, setShowLogin] = useState(false);
  const [initialRegister, setInitialRegister] = useState(false);
  const [isSidebarMenuOpen, setIsSidebarMenuOpen] = useState(false);

  const [showSuggestions, setShowSuggestions] = useState(false);
  const [suggestions, setSuggestions] = useState([]);
  const [storeSuggestions, setStoreSuggestions] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const searchContainerRef = useRef(null);
  const searchDebounceRef = useRef(null);

  // Close suggestions on outside click or on Escape
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (searchContainerRef.current && !searchContainerRef.current.contains(e.target)) {
        setShowSuggestions(false);
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setShowSuggestions(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const handleSearchChange = (e) => {
    const val = e.target.value;
    setSearchQuery(val);

    if (searchDebounceRef.current) {
      clearTimeout(searchDebounceRef.current);
    }

    const clean = val.trim();
    if (clean.length < 2) {
      setSuggestions([]);
      setStoreSuggestions([]);
      setShowSuggestions(false);
      setIsSearching(false);
      return;
    }

    setShowSuggestions(true);
    setIsSearching(true);

    searchDebounceRef.current = setTimeout(async () => {
      try {
        const lat = selectedAddress?.lat || 45.5017;
        const lng = selectedAddress?.lng || -73.5673;

        let prodList = [];
        try {
          const res = await api.getProductByFilter({
            latitude: lat,
            longitude: lng,
            filters: {
              search: clean,
              limit: 6,
              filter_deliverable: 1,
              ...(selectedAddress?.city ? { city: selectedAddress.city } : {}),
              ...(selectedAddress?.state ? { state: selectedAddress.state } : {}),
              ...(selectedAddress?.country ? { country: selectedAddress.country } : {}),
            },
          });
          if (res && Array.isArray(res.data) && res.data.length > 0) {
            prodList = res.data;
          }
        } catch (apiErr) {
          prodList = [];
        }

        const qStore = clean.toLowerCase();
        let matchedStores = [];
        try {
          const sellerRes = await api.getSellers({
            latitude: lat,
            longitude: lng,
            filter_deliverable: 1,
            city: selectedAddress?.city,
            state: selectedAddress?.state,
            country: selectedAddress?.country,
          });
          if (sellerRes?.status === 1 && Array.isArray(sellerRes?.data)) {
            matchedStores = sellerRes.data
              .filter((s) => {
                const name = String(s.store_name || s.name || '').toLowerCase();
                const addr = String(s.formatted_address || s.street || '').toLowerCase();
                return name.includes(qStore) || addr.includes(qStore);
              })
              .slice(0, 3)
              .map((s) => ({
                id: s.id,
                name: s.store_name || s.name,
                slug: s.slug,
                typeLabel: s.formatted_address || s.street || 'Livraison locale',
              }));
          }
        } catch (sellerErr) {
          matchedStores = [];
        }

        setSuggestions(prodList);
        setStoreSuggestions(matchedStores);
      } catch (err) {
        console.error('Search fetch error:', err);
      } finally {
        setIsSearching(false);
      }
    }, 250);
  };

  const handleSearchSubmit = (e) => {
    if (e) e.preventDefault();
    const clean = (searchQuery || '').trim();
    dispatch(setFilterSearch({ data: clean }));
    setShowSuggestions(false);

    if (router?.pathname !== '/produits' && router?.pathname !== '/products') {
      router.push({
        pathname: '/produits/',
        query: clean ? { search: clean } : {},
      });
    } else {
      router.push(
        {
          pathname: '/produits/',
          query: clean ? { search: clean } : {},
        },
        undefined,
        { shallow: true }
      );
    }
  };

  const handleClearSearch = () => {
    setSearchQuery('');
    dispatch(setFilterSearch({ data: '' }));
    setShowSuggestions(false);
    setSuggestions([]);
    setStoreSuggestions([]);
    if (router?.pathname === '/produits' || router?.pathname === '/products') {
      router.push({ pathname: '/produits/' }, undefined, { shallow: true });
    }
  };

  const handleOpenLogin = () => {
    setInitialRegister(false);
    setShowLogin(true);
  };

  const handleOpenRegister = () => {
    setInitialRegister(true);
    setShowLogin(true);
  };

  const setting = settingState?.setting || {};
  const webSettings = setting?.web_settings || {};

  const { 
    cartCount, 
    cartSubtotal, 
    setIsCartOpen, 
    selectedAddress, 
    setIsAddressModalOpen,
    searchQuery,
    setSearchQuery 
  } = useCart();

  const rawLogo =
    webSettings?.web_header_logo ||
    webSettings?.web_logo ||
    setting?.web_logo ||
    setting?.logo ||
    '/images/logo.png';
  const headerLogo =
    typeof rawLogo === 'string' && (rawLogo.toLowerCase().includes('glm') || rawLogo.toLowerCase().includes('rembourrage'))
      ? '/images/logo.png'
      : (rawLogo || '/images/logo.png');

  const siteTitle = webSettings?.site_title || setting?.app_name || 'Soukday';

  // Has the customer entered a valid location/address?
  const hasSelectedLocation = Boolean(
    selectedAddress && (selectedAddress.city || selectedAddress.postalCode)
  );

  return (
    <>
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-stone-100 shadow-xs">
        {/* Top Marquee Announcement Bar (Continuous Right-to-Left Never-Ending Loop) */}
        <div className="bg-gradient-to-r from-[#F68B62] via-[#f89b77] to-[#F68B62] text-white text-xs py-2 font-medium overflow-hidden border-b border-[#e07750]/30 select-none shadow-2xs">
          <div 
            className="flex items-center w-max will-change-transform hover:[animation-play-state:paused]"
            style={{
              animation: 'marquee-rtl 32s linear infinite',
            }}
          >
            {/* Half 1 (50% of track) */}
            <div className="flex items-center shrink-0">
              <span className="inline-flex items-center gap-2 px-8 font-semibold tracking-wide">
                <Truck className="w-3.5 h-3.5 text-black shrink-0" />
                {isFrench ? "Livraison gratuite sur tout achat de 150$ et plus" : "Free delivery on all orders over $150"}
              </span>
              <span className="text-white/40 text-xs">✦</span>
              <span className="inline-flex items-center gap-2 px-8 font-semibold tracking-wide">
                <Clock className="w-3.5 h-3.5 text-black shrink-0" />
                {isFrench ? "Délai de livraison 24 - 48 h" : "Delivery time: 24 - 48 hrs"}
              </span>
              <span className="text-white/40 text-xs">✦</span>
              <span className="inline-flex items-center gap-2 px-8 font-semibold tracking-wide">
                <Calendar className="w-3.5 h-3.5 text-black shrink-0" />
                {isFrench ? "Livraison sur la Rive-sud seulement les fins de semaines" : "South Shore delivery on weekends only"}
              </span>
              <span className="text-white/40 text-xs">✦</span>
              <span className="inline-flex items-center gap-2 px-8 font-semibold tracking-wide">
                <Truck className="w-3.5 h-3.5 text-black shrink-0" />
                {isFrench ? "Livraison gratuite sur tout achat de 150$ et plus" : "Free delivery on all orders over $150"}
              </span>
              <span className="text-white/40 text-xs">✦</span>
              <span className="inline-flex items-center gap-2 px-8 font-semibold tracking-wide">
                <Clock className="w-3.5 h-3.5 text-black shrink-0" />
                {isFrench ? "Délai de livraison 24 - 48 h" : "Delivery time: 24 - 48 hrs"}
              </span>
              <span className="text-white/40 text-xs">✦</span>
              <span className="inline-flex items-center gap-2 px-8 font-semibold tracking-wide">
                <Calendar className="w-3.5 h-3.5 text-black shrink-0" />
                {isFrench ? "Livraison sur la Rive-sud seulement les fins de semaines" : "South Shore delivery on weekends only"}
              </span>
              <span className="text-white/40 text-xs">✦</span>
            </div>

            {/* Half 2 (Exact identical 50% duplicate for seamless infinite loop) */}
            <div className="flex items-center shrink-0" aria-hidden="true">
              <span className="inline-flex items-center gap-2 px-8 font-semibold tracking-wide">
                <Truck className="w-3.5 h-3.5 text-black shrink-0" />
                {isFrench ? "Livraison gratuite sur tout achat de 150$ et plus" : "Free delivery on all orders over $150"}
              </span>
              <span className="text-white/40 text-xs">✦</span>
              <span className="inline-flex items-center gap-2 px-8 font-semibold tracking-wide">
                <Clock className="w-3.5 h-3.5 text-black shrink-0" />
                {isFrench ? "Délai de livraison 24 - 48 h" : "Delivery time: 24 - 48 hrs"}
              </span>
              <span className="text-white/40 text-xs">✦</span>
              <span className="inline-flex items-center gap-2 px-8 font-semibold tracking-wide">
                <Calendar className="w-3.5 h-3.5 text-black shrink-0" />
                {isFrench ? "Livraison sur la Rive-sud seulement les fins de semaines" : "South Shore delivery on weekends only"}
              </span>
              <span className="text-white/40 text-xs">✦</span>
              <span className="inline-flex items-center gap-2 px-8 font-semibold tracking-wide">
                <Truck className="w-3.5 h-3.5 text-black shrink-0" />
                {isFrench ? "Livraison gratuite sur tout achat de 150$ et plus" : "Free delivery on all orders over $150"}
              </span>
              <span className="text-white/40 text-xs">✦</span>
              <span className="inline-flex items-center gap-2 px-8 font-semibold tracking-wide">
                <Clock className="w-3.5 h-3.5 text-black shrink-0" />
                {isFrench ? "Délai de livraison 24 - 48 h" : "Delivery time: 24 - 48 hrs"}
              </span>
              <span className="text-white/40 text-xs">✦</span>
              <span className="inline-flex items-center gap-2 px-8 font-semibold tracking-wide">
                <Calendar className="w-3.5 h-3.5 text-black shrink-0" />
                {isFrench ? "Livraison sur la Rive-sud seulement les fins de semaines" : "South Shore delivery on weekends only"}
              </span>
              <span className="text-white/40 text-xs">✦</span>
            </div>
          </div>
        </div>

        {/* Main navigation bar */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3">
          <div className="flex items-center justify-between gap-3 sm:gap-4">
            
            {/* 1. Hamburger Sidebar Menu + Header Logo */}
            <div className="flex items-center gap-1 sm:gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => setIsSidebarMenuOpen(true)}
                className="p-1.5 sm:p-2 -ml-1 rounded-full hover:bg-stone-100 active:scale-95 text-stone-800 transition-colors cursor-pointer shrink-0"
                aria-label={isFrench ? 'Ouvrir le menu' : 'Open menu'}
                title={isFrench ? 'Menu' : 'Menu'}
              >
                <Menu className="w-5 h-5 text-stone-800" />
              </button>
              <Link href="/" className="flex items-center gap-2 shrink-0 group">
                {headerLogo ? (
                  <img 
                    src={headerLogo} 
                    alt={siteTitle} 
                    className="h-7 sm:h-11 w-auto max-w-[110px] sm:max-w-[190px] object-contain group-hover:scale-105 transition-transform" 
                    onError={(e) => {
                      if (typeof window !== 'undefined' && e.currentTarget.src !== window.location.origin + '/images/logo.png') {
                        e.currentTarget.src = '/images/logo.png';
                      }
                    }}
                  />
                ) : (
                <>
                  <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-tr from-[#F68B62] to-[#ff9e7a] flex items-center justify-center text-white font-black text-xl shadow-md shadow-[#F68B62]/20 group-hover:scale-105 transition-transform">
                    S
                  </div>
                  <div>
                    <span className="text-xl sm:text-2xl font-black tracking-tight text-stone-900 flex items-center">
                      Souk<span className="text-[#F68B62]">day</span>
                    </span>
                    <span className="block text-[10px] -mt-1 font-semibold uppercase tracking-wider text-stone-400">
                      {isFrench ? "Épiceries & Boucheries" : "Groceries & Butcheries"}
                    </span>
                  </div>
                </>
              )}
            </Link>
            </div>

            {/* 2. Location Box */}
            <button 
              type="button"
              onClick={() => setIsAddressModalOpen(true)}
              className="hidden sm:flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#FCEFEA]/80 hover:bg-[#FCEFEA] border border-[#F68B62]/30 hover:border-[#F68B62]/60 hover:-translate-y-0.5 text-left transition-all duration-200 shrink-0 cursor-pointer shadow-2xs"
              title={hasSelectedLocation ? (isFrench ? "Modifier l'adresse de livraison" : "Change delivery address") : (isFrench ? "Choisir une adresse de livraison" : "Select delivery address")}
            >
              <div className="w-7 h-7 rounded-lg bg-white flex items-center justify-center text-[#F68B62] border border-[#F68B62]/20 shadow-2xs shrink-0">
                <MapPin className="w-3.5 h-3.5" />
              </div>
              <div className="text-xs">
                <div className="text-stone-500 font-medium text-[9px] uppercase tracking-wider">
                  {hasSelectedLocation ? (isFrench ? "Livraison à" : "Deliver to") : (isFrench ? "Adresse" : "Address")}
                </div>
                <div className="font-bold text-stone-800 flex items-center gap-1 max-w-[150px] truncate">
                  {hasSelectedLocation ? (
                    selectedAddress.postalCode 
                      ? `${selectedAddress.postalCode}${selectedAddress.city ? ` (${selectedAddress.city})` : ''}` 
                      : (selectedAddress.street || selectedAddress.city)
                  ) : (
                    isFrench ? "Sélectionner" : "Select"
                  )}
                  <ChevronDown className="w-3 h-3 text-stone-400 shrink-0" />
                </div>
              </div>
            </button>

            {/* 3. Bigger & Wide Search Bar (Desktop/Tablet inline; Mobile moves to full-width row below) */}
            <div 
              ref={searchContainerRef}
              className="hidden sm:block flex-1 relative min-w-0 transition-all duration-300 max-w-2xl lg:max-w-3xl"
            >
              <form onSubmit={handleSearchSubmit} className="relative flex items-center w-full">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={handleSearchChange}
                  onFocus={() => {
                    if (searchQuery.trim().length >= 2) {
                      setShowSuggestions(true);
                    }
                  }}
                  placeholder={isFrench ? "Rechercher des produits et des magasins…" : "Search products and stores..."}
                  className="w-full h-11 sm:h-12 pl-11 sm:pl-12 pr-10 rounded-full bg-[#FCEFEA] hover:bg-[#fae6de] focus:bg-white border border-[#F68B62]/25 hover:border-[#F68B62]/50 focus:border-[#F68B62] text-sm sm:text-base text-stone-900 placeholder-stone-500/80 focus:outline-none focus:ring-3 focus:ring-[#F68B62]/20 shadow-xs transition-all duration-200"
                />
                <button
                  type="submit"
                  aria-label={isFrench ? "Rechercher" : "Search"}
                  title={isFrench ? "Rechercher" : "Search"}
                  className="absolute left-3.5 sm:left-4 text-[#F68B62] hover:text-[#e07750] transition-colors p-1 flex items-center justify-center cursor-pointer"
                >
                  {isSearching ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : (
                    <Search className="w-5 h-5" />
                  )}
                </button>
                {searchQuery && (
                  <button 
                    type="button"
                    onClick={handleClearSearch}
                    aria-label={isFrench ? "Effacer la recherche" : "Clear search"}
                    title={isFrench ? "Effacer la recherche" : "Clear search"}
                    className="absolute right-3.5 text-xs text-[#F68B62] hover:text-[#e07750] bg-white hover:bg-stone-100 rounded-full w-5 h-5 flex items-center justify-center cursor-pointer transition-colors shadow-2xs"
                  >
                    ×
                  </button>
                )}
              </form>

              {/* Live Search Suggestions Dropdown */}
              {showSuggestions && (
                <div className="absolute top-[calc(100%+8px)] left-0 right-0 z-50 bg-white rounded-2xl shadow-2xl border border-stone-200/90 overflow-hidden divide-y divide-stone-100 max-h-[75vh] overflow-y-auto animate-in fade-in slide-in-from-top-1 duration-150">
                  {/* Matching Stores (if any) */}
                  {storeSuggestions.length > 0 && (
                    <div className="p-2.5 bg-stone-50/70">
                      <div className="px-3 py-1.5 text-[11px] font-bold text-stone-500 uppercase tracking-wider flex items-center gap-1.5">
                        <StoreIcon className="w-3.5 h-3.5 text-[#F68B62]" />
                        <span>{isFrench ? "Magasins & Boucheries" : "Stores & Butchers"} ({storeSuggestions.length})</span>
                      </div>
                      <div className="space-y-1 mt-1">
                        {storeSuggestions.map((st) => (
                          <Link
                            key={st.id}
                            href="/boutiques/"
                            onClick={() => setShowSuggestions(false)}
                            className="flex items-center justify-between p-2 rounded-xl hover:bg-[#FCEFEA]/60 transition-colors group cursor-pointer"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <img 
                                src={st.image} 
                                alt={st.name} 
                                className="w-8 h-8 rounded-lg object-cover border border-stone-200 shrink-0" 
                              />
                              <div className="min-w-0">
                                <div className="text-xs font-bold text-stone-800 group-hover:text-[#F68B62] transition-colors truncate">
                                  {st.name}
                                </div>
                                <div className="text-[10px] text-stone-500 truncate">
                                  {st.city} • {st.typeLabel}
                                </div>
                              </div>
                            </div>
                            <span className="text-[10px] font-semibold text-[#F68B62] bg-white px-2 py-0.5 rounded-full border border-[#F68B62]/20 shrink-0">
                              {isFrench ? "Voir" : "View"}
                            </span>
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Matching Products */}
                  {suggestions.length > 0 && (
                    <div className="p-2.5">
                      <div className="px-3 py-1.5 text-[11px] font-bold text-stone-500 uppercase tracking-wider flex items-center justify-between">
                        <span>{isFrench ? "Produits" : "Products"} ({suggestions.length})</span>
                        <span className="text-[10px] font-normal text-stone-400">
                          {isFrench ? "Appuyez sur Entrée pour tout voir" : "Press Enter for all"}
                        </span>
                      </div>
                      <div className="divide-y divide-stone-100">
                        {suggestions.map((prod) => (
                          <Link
                            key={prod.id || prod.slug}
                            href={`/produit/${prod.slug}/`}
                            onClick={() => {
                              setShowSuggestions(false);
                            }}
                            className="flex items-center gap-3 p-2 hover:bg-[#FCEFEA]/50 rounded-xl transition-colors group cursor-pointer"
                          >
                            <div className="w-10 h-10 rounded-lg bg-stone-100 overflow-hidden shrink-0 border border-stone-200/60 flex items-center justify-center">
                              <img
                                src={prod.image_url || prod.image || '/images/favicon.png'}
                                alt={prod.name || 'Produit'}
                                className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                                onError={(e) => {
                                  e.currentTarget.onerror = null;
                                  e.currentTarget.src = '/images/favicon.png';
                                }}
                              />
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="text-xs sm:text-sm font-semibold text-stone-800 truncate group-hover:text-[#F68B62] transition-colors">
                                {prod.translations?.name || prod.name}
                              </div>
                              <div className="text-[10px] text-stone-500 truncate">
                                {prod.seller?.store_name || prod.storeName || (isFrench ? "Épicerie Soukday" : "Soukday Grocery")}
                              </div>
                            </div>
                            <div className="text-right shrink-0">
                              <div className="text-xs sm:text-sm font-black text-stone-900">
                                {formatPriceDisplay(prod.discounted_price || prod.price)} $
                              </div>
                              {prod.discounted_price > 0 && prod.discounted_price < prod.price && (
                                <div className="text-[10px] text-stone-400 line-through">
                                  {formatPriceDisplay(prod.price)} $
                                </div>
                              )}
                            </div>
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* View All Search Results Button */}
                  {searchQuery.trim().length >= 2 && (
                    <button
                      type="button"
                      onClick={handleSearchSubmit}
                      className="w-full p-3 bg-stone-50 hover:bg-[#FCEFEA] text-[#F68B62] font-bold text-xs sm:text-sm flex items-center justify-between transition-colors cursor-pointer border-t border-stone-100"
                    >
                      <span className="flex items-center gap-2">
                        <Search className="w-4 h-4" />
                        <span>{isFrench ? `Voir tous les résultats pour « ${searchQuery} »` : `View all results for "${searchQuery}"`}</span>
                      </span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  )}

                  {/* Empty state */}
                  {suggestions.length === 0 && storeSuggestions.length === 0 && !isSearching && searchQuery.trim().length >= 2 && (
                    <div className="p-6 text-center">
                      <p className="text-xs sm:text-sm font-semibold text-stone-700">
                        {isFrench ? `Aucun résultat pour « ${searchQuery} »` : `No results found for "${searchQuery}"`}
                      </p>
                      <p className="text-[11px] text-stone-500 mt-1">
                        {isFrench ? "Consultez notre catalogue complet ou essayez un autre mot-clé" : "Check our full catalog or try another keyword"}
                      </p>
                      <button
                        type="button"
                        onClick={handleSearchSubmit}
                        className="mt-3 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#FCEFEA] text-[#F68B62] text-xs font-bold hover:bg-[#fae6de] transition-colors cursor-pointer"
                      >
                        <span>{isFrench ? "Voir tous les produits" : "Browse all products"}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* 4. Right Action Controls: Language, Login Icon, Cart Icon */}
            <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
              {/* Language Switcher - Circular button like cart with Canadian flag & opposite target language */}
              <button 
                type="button" 
                onClick={() => {
                  const available = languageState?.availableLanguages || [];
                  const activeCode = (currentCode || 'fr').toLowerCase();
                  let nextLang = available.find(l => (l.code || '').toLowerCase() !== activeCode);
                  if (!nextLang) {
                    nextLang = activeCode === 'fr' 
                      ? { id: 3, name: "English", code: "en", type: "LTR", display_name: "English" }
                      : { id: 5, name: "Français", code: "fr", type: "LTR", display_name: "Français (CA)" };
                  }
                  dispatch(setSelectedLanguage({ data: nextLang }));
                }}
                title={isFrench ? "Passer en anglais / Switch to English" : "Passer en français / Switch to French"}
                aria-label={isFrench ? "Passer en anglais" : "Switch to French"}
                className="group relative flex items-center justify-center w-9 sm:w-12 h-9 sm:h-12 rounded-full border border-stone-200/80 bg-white hover:bg-stone-50 hover:border-stone-400 text-stone-900 shadow-2xs hover:shadow-xs hover:-translate-y-0.5 active:scale-95 transition-all duration-200 cursor-pointer shrink-0"
              >
                <div className="flex items-center justify-center gap-0.5 sm:gap-1 select-none">
                  <span className="w-3.5 sm:w-4 h-2.5 sm:h-3 rounded-[2px] overflow-hidden border border-stone-200/60 shadow-2xs shrink-0 flex items-center justify-center">
                    <CanadaFlag className="w-full h-full object-cover" />
                  </span>
                  <span className="text-[10px] sm:text-xs font-black tracking-tight text-stone-800 group-hover:text-[#F68B62] transition-colors">
                    {isFrench ? "EN" : "FR"}
                  </span>
                </div>
              </button>

              {/* Login & Register Buttons (or User Profile when logged in) */}
              {user ? (
                <Link
                  href="/profile"
                  title={user.name || (isFrench ? 'Mon compte' : 'My Account')}
                  className="flex items-center gap-2 px-2.5 sm:px-4.5 h-9 sm:h-12 rounded-full border border-stone-200/80 bg-stone-50 hover:bg-[#FCEFEA] hover:border-[#F68B62]/40 hover:-translate-y-0.5 transition-all duration-200 cursor-pointer shrink-0"
                  aria-label={user.name || (isFrench ? 'Mon compte' : 'Account')}
                >
                  <div className="w-6 sm:w-7 h-6 sm:h-7 rounded-full bg-[#FCEFEA] flex items-center justify-center text-[#F68B62] font-bold text-xs border border-[#F68B62]/30 shrink-0">
                    {user.name ? user.name.charAt(0).toUpperCase() : <User className="w-3.5 h-3.5" />}
                  </div>
                  <span className="hidden md:inline text-xs font-semibold text-stone-800 max-w-[110px] truncate">
                    {user.name || (isFrench ? 'Mon compte' : 'Account')}
                  </span>
                </Link>
              ) : (
                <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
                  <button
                    type="button"
                    onClick={handleOpenLogin}
                    className="h-9 sm:h-12 px-2.5 sm:px-6 rounded-full bg-white hover:bg-stone-50 border border-stone-300 hover:border-stone-400 text-stone-900 font-semibold text-[11px] sm:text-sm tracking-tight transition-all duration-200 active:scale-95 cursor-pointer shadow-2xs whitespace-nowrap flex items-center justify-center"
                    title={isFrench ? "Connexion" : "Log in"}
                  >
                    {isFrench ? "Connexion" : "Log in"}
                  </button>

                  <button
                    type="button"
                    onClick={handleOpenRegister}
                    className="h-9 sm:h-12 px-2.5 sm:px-6 rounded-full bg-[#F68B62] hover:bg-[#e07750] border border-[#F68B62] text-white font-semibold text-[11px] sm:text-sm tracking-tight transition-all duration-200 shadow-xs hover:shadow-md hover:-translate-y-0.5 active:scale-95 cursor-pointer whitespace-nowrap flex items-center justify-center"
                    title={isFrench ? "S’inscrire" : "Sign up"}
                  >
                    {isFrench ? "S’inscrire" : "Sign up"}
                  </button>
                </div>
              )}

              {/* Cart Icon */}
              <button
                type="button"
                onClick={() => setIsCartOpen(true)}
                className="relative flex items-center justify-center w-9 sm:w-12 h-9 sm:h-12 bg-red-500 hover:bg-red-600 active:bg-red-700 text-white rounded-full shadow-md shadow-red-500/25 hover:shadow-lg hover:shadow-red-500/35 hover:-translate-y-0.5 active:scale-95 transition-all duration-200 cursor-pointer shrink-0"
                title="Panier"
                aria-label="Panier"
              >
                <ShoppingCart className="w-4 h-4 sm:w-5.5 sm:h-5.5" />
                {cartCount > 0 && (
                  <span className="absolute -top-1 -right-1 bg-stone-900 text-white border-2 border-white text-[10px] font-black h-4.5 min-w-[18px] sm:h-5 sm:min-w-[20px] px-1 rounded-full flex items-center justify-center shadow-xs">
                    {cartCount}
                  </span>
                )}
              </button>
            </div>
          </div>

          {/* Mobile Full-Width Search Bar */}
          <div className="sm:hidden mt-2.5">
            <form onSubmit={handleSearchSubmit} className="relative flex items-center w-full">
              <input
                type="text"
                value={searchQuery}
                onChange={handleSearchChange}
                placeholder={isFrench ? "Rechercher des produits et des magasins…" : "Search products and stores..."}
                className="w-full h-10 pl-10 pr-9 rounded-full bg-[#FCEFEA] focus:bg-white border border-[#F68B62]/25 focus:border-[#F68B62] text-xs text-stone-900 placeholder-stone-500/80 focus:outline-none focus:ring-2 focus:ring-[#F68B62]/20 transition-all"
              />
              <button
                type="submit"
                aria-label={isFrench ? "Rechercher" : "Search"}
                className="absolute left-3 text-[#F68B62] p-1 flex items-center justify-center cursor-pointer"
              >
                {isSearching ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
              </button>
              {searchQuery && (
                <button
                  type="button"
                  onClick={handleClearSearch}
                  aria-label={isFrench ? "Effacer la recherche" : "Clear search"}
                  className="absolute right-3 text-xs text-[#F68B62] bg-white rounded-full w-5 h-5 flex items-center justify-center cursor-pointer shadow-2xs"
                >
                  ×
                </button>
              )}
            </form>
          </div>

          {/* Mobile Location bar */}
          <div className="sm:hidden mt-2 pt-2 border-t border-stone-100 flex items-center justify-between text-xs">
            <button
              type="button"
              onClick={() => setIsAddressModalOpen(true)}
              className="flex items-center gap-1.5 text-stone-700 font-medium truncate max-w-[80%]"
            >
              <MapPin className="w-3.5 h-3.5 text-[#F68B62] shrink-0" />
              {hasSelectedLocation ? (
                <span className="truncate">
                  {isFrench ? "Livraison à : " : "Deliver to: "}
                  <strong className="font-bold text-stone-900">
                    {selectedAddress.postalCode ? `${selectedAddress.postalCode} (${selectedAddress.city})` : (selectedAddress.street || selectedAddress.city)}
                  </strong>
                </span>
              ) : (
                <span>
                  {isFrench ? "Livraison : " : "Delivery: "}
                  <strong className="font-bold text-[#F68B62]">
                    {isFrench ? "Sélectionner une adresse" : "Select an address"}
                  </strong>
                </span>
              )}
              <ChevronDown className="w-3 h-3 text-stone-400 shrink-0" />
            </button>
            <span className="text-[11px] font-semibold text-[#F68B62] shrink-0">
              {hasSelectedLocation ? (isFrench ? "Changer" : "Change") : (isFrench ? "Choisir" : "Choose")}
            </span>
          </div>
        </div>
      </header>

      {/* Slide-out Sidebar Menu Drawer (contains Blog link — kept out of main header bar) */}
      <SoukdaySidebarDrawer
        isOpen={isSidebarMenuOpen}
        onClose={() => setIsSidebarMenuOpen(false)}
        headerLogo={headerLogo}
        activeAddressDisplay={
          hasSelectedLocation
            ? selectedAddress.postalCode
              ? `${selectedAddress.postalCode}${selectedAddress.city ? ` (${selectedAddress.city})` : ''}`
              : selectedAddress.street || selectedAddress.city
            : isFrench
              ? 'Sélectionner une adresse'
              : 'Select an address'
        }
        onOpenAddressModal={() => setIsAddressModalOpen(true)}
        isFrench={isFrench}
      />

      {/* Customer Login / Register Modal */}
      {showLogin && (
        <Login 
          showLogin={showLogin} 
          setShowLogin={(val) => {
            setShowLogin(val);
            if (!val) setInitialRegister(false);
          }}
          initialRegister={initialRegister}
        />
      )}
    </>
  );
}
