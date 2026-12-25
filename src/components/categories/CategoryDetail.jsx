'use client';

import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { LocalizedLink as Link, useLocalizedRouter } from '@/utils/localizedNav';
import { useCart } from '@/context/SoukdayCartContext';
import * as api from '@/api/apiRoutes';
import { useTranslation } from '@/utils/translation';
import { getTranslatedCategoryName } from '@/utils/categoryTranslation';
import { useRedirectHomeOnModuleChange } from '@/utils/useRedirectHomeOnModuleChange';
import { useSelector, useDispatch } from 'react-redux';
import { setSelectedLanguage } from '@/redux/slices/languageSlice';
import { clearAllFilter } from '@/redux/slices/productFilterSlice';
import { DEFAULT_CATEGORIES } from '@/data/mockData';
import {
  Menu,
  Search,
  X,
  Zap,
  Info,
  ChevronDown,
  ChevronRight,
  ChevronLeft,
  ShoppingBag,
  ShoppingCart,
  Store as StoreIcon,
  BookOpen,
  ShieldCheck,
  HelpCircle,
  Phone,
  Plus,
  Minus,
  Trash2,
  Sparkles,
  Tag
} from 'lucide-react';

function CanadaFlag({ className = "w-4 h-3" }) {
  return (
    <svg
      viewBox="0 0 640 480"
      className={className}
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path fill="#d80621" d="M0 0h640v480H0z" />
      <path fill="#ffffff" d="M160 0h320v480H160z" />
      <path fill="#d80621" d="m320 72.8 13.6 42.6 30.6-20.9-10 40 44-7.4-23.7 34.3 43.1 19.3-43 14 18.3 38.6-35.3-7.5 4.3 39-31.9-25.7-4 75.8h-12l-4-75.8-31.9 25.7 4.3-39-35.3 7.5 18.3-38.6-43-14 43.1-19.3-23.7-34.3 44 7.4-10-40 30.6 20.9z" />
    </svg>
  );
}

function normalizeText(value) {
  return String(value || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

function getBackendCategory(item, isFrench = true) {
  const rawCat = item?.category || {};
  let rawName = '';
  if (Array.isArray(rawCat.translations) && rawCat.translations.length > 0) {
    rawName = rawCat.translations[0]?.name || rawCat.translations[0]?.title || '';
  } else if (rawCat.translations && typeof rawCat.translations === 'object') {
    rawName = rawCat.translations.name || rawCat.translations.title || '';
  }
  if (!rawName) {
    rawName = rawCat.name || item?.category_name || (isFrench ? 'Épicerie & Spécialités' : 'Grocery & Specialties');
  }
  rawName = String(rawName).trim();
  if (rawName.length > 0) {
    rawName = rawName.charAt(0).toUpperCase() + rawName.slice(1);
  }
  const catSlug = rawCat.slug || normalizeText(rawName);
  const translatedName = getTranslatedCategoryName(
    { name: rawName, slug: catSlug, translations: rawCat.translations },
    isFrench
  );
  return { name: translatedName || rawName, rawName, slug: catSlug };
}

function getProductUnit(item, variant, isFrench = true) {
  const shortCode =
    variant?.unit?.translations?.short_code ||
    variant?.unit?.short_code ||
    variant?.stock_unit_name ||
    (typeof variant?.unit === 'string' ? variant.unit : '') ||
    '';
  if (variant?.measurement && shortCode) {
    return `${variant.measurement} ${shortCode}`.trim();
  }
  if (variant?.measurement) {
    return `${variant.measurement} u`;
  }
  if (shortCode) return shortCode;
  return isFrench ? '1 unité' : '1 unit';
}

export default function CategoryDetail() {
  const router = useLocalizedRouter();
  const { slug } = router.query;
  const dispatch = useDispatch();
  useRedirectHomeOnModuleChange();

  const {
    cart,
    addToCart,
    updateQuantity,
    cartCount,
    cartSubtotal,
    setIsCartOpen,
    selectedAddress,
    setIsAddressModalOpen
  } = useCart();

  const languageState = useSelector((state) => state.Language);
  const { currentCode, isFrench } = useTranslation();
  const cityState = useSelector((state) => state.City?.city);
  const settingState = useSelector((state) => state.Setting);
  const setting = settingState?.setting || {};
  const webSettings = setting?.web_settings || {};

  // Dynamic backend logo (identical to StoreDetail.jsx)
  const [headerLogo, setHeaderLogo] = useState(() => {
    const raw =
      webSettings?.web_header_logo ||
      webSettings?.web_logo ||
      setting?.web_logo ||
      setting?.logo;
    if (raw && !raw.toLowerCase().includes('glm') && !raw.toLowerCase().includes('rembourrage')) {
      return raw;
    }
    return '/images/logo.png';
  });

  useEffect(() => {
    const raw =
      webSettings?.web_header_logo ||
      webSettings?.web_logo ||
      setting?.web_logo ||
      setting?.logo;
    if (raw && !raw.toLowerCase().includes('glm') && !raw.toLowerCase().includes('rembourrage')) {
      setHeaderLogo(raw);
    } else {
      api.getSetting()
        .then((res) => {
          if (res?.data) {
            try {
              const decoded = JSON.parse(atob(res.data));
              const liveLogo =
                decoded?.web_settings?.web_header_logo ||
                decoded?.web_settings?.web_logo ||
                decoded?.web_logo ||
                decoded?.logo;
              if (
                liveLogo &&
                !liveLogo.toLowerCase().includes('glm') &&
                !liveLogo.toLowerCase().includes('rembourrage')
              ) {
                setHeaderLogo(liveLogo);
              }
            } catch (e) {}
          }
        })
        .catch(() => {});
    }
  }, [setting, webSettings]);

  // Coordinates (default to Montreal when no address selected)
  const customerLat = selectedAddress?.lat
    ? parseFloat(selectedAddress.lat)
    : selectedAddress?.latitude
      ? parseFloat(selectedAddress.latitude)
      : cityState?.latitude
        ? parseFloat(cityState.latitude)
        : 45.5017;
  const customerLng = selectedAddress?.lng
    ? parseFloat(selectedAddress.lng)
    : selectedAddress?.longitude
      ? parseFloat(selectedAddress.longitude)
      : cityState?.longitude
        ? parseFloat(cityState.longitude)
        : -73.5673;

  // Slug resolution
  const slugArray = Array.isArray(slug) ? slug : slug ? [slug] : [];
  const isAll = slugArray[0] === 'all';
  const currentSlug = isAll ? '' : (slugArray[slugArray.length - 1] || '').trim();

  // UI state (mirrors StoreDetail.jsx)
  const [isSidebarMenuOpen, setIsSidebarMenuOpen] = useState(false);
  const [isCategoryInfoModalOpen, setIsCategoryInfoModalOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('shop'); // 'shop' | 'buy_again'
  const [inCategorySearchQuery, setInCategorySearchQuery] = useState('');
  const [selectedStoreKey, setSelectedStoreKey] = useState(null); // local store filter inside this category only (never stale global Redux!)
  const [sortBy, setSortBy] = useState('default'); // 'default' | 'low' | 'high' | 'new'
  const [selectedSubSlug, setSelectedSubSlug] = useState(null);
  const [categoryImgError, setCategoryImgError] = useState(false);

  // Data state
  const [categoryInfo, setCategoryInfo] = useState(null);
  const [allCategories, setAllCategories] = useState([]);
  const [subCategories, setSubCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [isLoadingProducts, setIsLoadingProducts] = useState(true);

  // Reset stale global filters (like seller_id: Boucherie Zakiya Montréal) when entering a category
  useEffect(() => {
    dispatch(clearAllFilter({ preserveCategory: true }));
    setSelectedStoreKey(null);
    setSelectedSubSlug(null);
    setInCategorySearchQuery('');
    setActiveTab('shop');
    setSortBy('default');
    setCategoryImgError(false);
  }, [currentSlug, dispatch]);

  // Lock body scroll & Escape key when drawer or modal open
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setIsSidebarMenuOpen(false);
        setIsCategoryInfoModalOpen(false);
      }
    };
    document.body.style.overflow = isSidebarMenuOpen ? 'hidden' : '';
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isSidebarMenuOpen]);

  // Fetch all top-level categories for "Parcourir les allées" sidebar
  useEffect(() => {
    let isMounted = true;
    api.getCategories({ limit: 100, offset: 0 })
      .then((res) => {
        if (!isMounted) return;
        const rows = Array.isArray(res?.data) ? res.data : [];
        setAllCategories(rows);
      })
      .catch(() => {
        if (isMounted) setAllCategories([]);
      });
    return () => {
      isMounted = false;
    };
  }, [currentCode]);

  // Fetch current category's own metadata & subcategories
  useEffect(() => {
    if (isAll || !currentSlug) {
      setCategoryInfo(null);
      setSubCategories([]);
      return;
    }
    let isMounted = true;

    api.getCategories({ slug: currentSlug, is_own_data: 1 })
      .then((res) => {
        if (!isMounted) return;
        const data = res?.data;
        const matched = Array.isArray(data)
          ? data.find((c) => c.slug === currentSlug) || data[0]
          : data;
        setCategoryInfo(matched || null);
      })
      .catch(() => {
        if (isMounted) setCategoryInfo(null);
      });

    api.getCategories({ slug: currentSlug, limit: 50, offset: 0 })
      .then((res) => {
        if (!isMounted) return;
        const rows = Array.isArray(res?.data) ? res.data : [];
        // Keep only actual child categories (not self)
        setSubCategories(rows.filter((c) => c.slug && c.slug !== currentSlug));
      })
      .catch(() => {
        if (isMounted) setSubCategories([]);
      });

    return () => {
      isMounted = false;
    };
  }, [currentSlug, isAll, currentCode]);

  // Fetch ALL products for this category (NO stale seller_id filter!)
  useEffect(() => {
    if (!currentSlug && !isAll) return;
    let isMounted = true;

    async function loadProducts() {
      setIsLoadingProducts(true);
      try {
        const filters = {
          limit: 200,
          offset: 0,
          ...(currentSlug ? { category_slug: currentSlug } : {}),
          // Only filter by deliverability when the user has explicitly selected an address
          ...(selectedAddress
            ? {
                filter_deliverable: 1,
                state: selectedAddress.state || undefined,
                country: selectedAddress.country || undefined,
                city: selectedAddress.city || undefined,
              }
            : {}),
        };

        const res = await api.getProductByFilter({
          latitude: customerLat,
          longitude: customerLng,
          filters,
        });

        const liveProducts = res?.status === 1 && Array.isArray(res.data) ? res.data : [];

        const mapped = liveProducts.map((item) => {
          const variants = Array.isArray(item.variants) ? item.variants : [];
          const variant =
            variants.find((v) => v.is_unlimited_stock === 1 || Number(v.stock) > 0) ||
            variants[0] ||
            {};
          const rawPrice = parseFloat(variant.price || item.price || 0);
          const rawDiscount = parseFloat(variant.discounted_price || 0);
          const hasDiscount = rawDiscount > 0 && rawDiscount < rawPrice;
          const price = hasDiscount ? rawDiscount : rawPrice;
          const originalPrice = hasDiscount ? rawPrice : undefined;

          const catInfo = getBackendCategory(item, isFrench);
          const pName =
            (typeof item.translations?.name === 'string' && item.translations.name) ||
            (typeof item.name === 'string' && item.name) ||
            (isFrench ? 'Produit' : 'Product');

          const pImage = item.image_url || item.image || '/images/favicon.png';
          const unit = getProductUnit(item, variant, isFrench);
          const sellerId = item.seller_id || item.seller?.id || null;
          const storeName =
            item.seller?.translations?.store_name ||
            item.seller?.store_name ||
            item.seller_name ||
            item.seller?.name ||
            'Soukday';

          const isUnlimited = Number(variant.is_unlimited_stock ?? item.is_unlimited_stock ?? 0) === 1;
          const stockNum = variant.stock !== undefined ? Number(variant.stock) : 1;
          const inStock = (isUnlimited || stockNum > 0) && Number(variant.status ?? 1) !== 0 && Number(item.status ?? 1) !== 0;

          return {
            id: item.id,
            variant_id: variant.id || item.id,
            variantId: variant.id || item.id,
            slug: item.slug || String(item.id),
            name: pName,
            categoryId: item.category_id,
            categoryName: catInfo.name,
            rawCategoryName: catInfo.rawName,
            rawCategoryTranslations: item.category?.translations,
            categorySlug: catInfo.slug,
            price,
            originalPrice,
            image: pImage,
            unit,
            storeId: sellerId,
            storeName,
            seller_id: sellerId,
            isHalal: true,
            inStock,
          };
        });

        if (isMounted) {
          setProducts(mapped);
          setIsLoadingProducts(false);
        }
      } catch (err) {
        console.warn('Failed to fetch category products:', err);
        if (isMounted) {
          setProducts([]);
          setIsLoadingProducts(false);
        }
      }
    }

    loadProducts();
    return () => {
      isMounted = false;
    };
  }, [
    currentSlug,
    isAll,
    isFrench,
    customerLat,
    customerLng,
    selectedAddress?.state,
    selectedAddress?.country,
    selectedAddress?.city,
  ]);

  // Resolved Category Display Metadata
  const formattedSlug = currentSlug
    ? String(currentSlug)
        .replace(/-/g, ' ')
        .replace(/\b\w/g, (c) => c.toUpperCase())
    : '';
  const defaultCategoryMatch = DEFAULT_CATEGORIES.find((c) => c.slug === currentSlug);
  const categoryName = isAll
    ? (isFrench ? 'Tous les rayons' : 'All Aisles')
    : (categoryInfo && getTranslatedCategoryName(categoryInfo, isFrench)) ||
      (defaultCategoryMatch && getTranslatedCategoryName(defaultCategoryMatch, isFrench)) ||
      getTranslatedCategoryName({ name: formattedSlug, slug: currentSlug }, isFrench) ||
      formattedSlug ||
      (isFrench ? 'Rayon Soukday' : 'Soukday Aisle');

  const categoryImage =
    categoryInfo?.image_url ||
    categoryInfo?.image ||
    defaultCategoryMatch?.image ||
    null;

  const categorySubtitle =
    categoryInfo?.translations?.subtitle ||
    categoryInfo?.subtitle ||
    (isFrench
      ? 'Découvrez tous les produits frais, de spécialités et d’épicerie disponibles dans ce rayon.'
      : 'Discover all fresh, specialty, and grocery items available in this aisle.');

  // Sidebar categories list (real backend categories, falling back gracefully if empty)
  const sidebarCategories = useMemo(() => {
    const list = allCategories.length > 0 ? allCategories : DEFAULT_CATEGORIES;
    return list.map((cat) => ({
      id: cat.id,
      slug: cat.slug,
      name: getTranslatedCategoryName(cat, isFrench) || cat.name,
      image: cat.image_url || cat.image || null,
      count: cat.product_count ?? cat.products_count ?? null,
    }));
  }, [allCategories, isFrench]);

  // Stores that actually have products inside THIS category (so selecting a store never hides everything unexpectedly)
  const availableStores = useMemo(() => {
    const map = new Map();
    products.forEach((p) => {
      const key = String(p.seller_id || p.storeName || 'soukday');
      if (!map.has(key)) {
        map.set(key, { key, name: p.storeName || 'Soukday', count: 0 });
      }
      map.get(key).count += 1;
    });
    return Array.from(map.values());
  }, [products]);

  // Filter & sort products
  const filteredProducts = useMemo(() => {
    let list = [...products];

    if (selectedStoreKey) {
      list = list.filter(
        (p) => String(p.seller_id || p.storeName || 'soukday') === selectedStoreKey
      );
    }

    if (selectedSubSlug) {
      list = list.filter((p) => p.categorySlug === selectedSubSlug);
    }

    if (inCategorySearchQuery.trim()) {
      const q = inCategorySearchQuery.toLowerCase().trim();
      list = list.filter(
        (p) =>
          (p.name && p.name.toLowerCase().includes(q)) ||
          (p.categoryName && p.categoryName.toLowerCase().includes(q)) ||
          (p.storeName && p.storeName.toLowerCase().includes(q))
      );
    }

    if (sortBy === 'low') {
      list.sort((a, b) => a.price - b.price);
    } else if (sortBy === 'high') {
      list.sort((a, b) => b.price - a.price);
    } else if (sortBy === 'new') {
      list.sort((a, b) => Number(b.id) - Number(a.id));
    }

    return list;
  }, [products, selectedStoreKey, selectedSubSlug, inCategorySearchQuery, sortBy]);

  // Group into subcategory/category shelves when viewing unfiltered products
  const shelves = useMemo(() => {
    const map = new Map();
    filteredProducts.forEach((prod) => {
      const key = prod.categorySlug || currentSlug || 'all';
      const name = prod.categoryName || categoryName;
      if (!map.has(key)) {
        map.set(key, { slug: key, name, products: [] });
      }
      map.get(key).products.push(prod);
    });
    return Array.from(map.values());
  }, [filteredProducts, currentSlug, categoryName]);

  // Buy again tab (products from this category currently in cart)
  const buyAgainProducts = useMemo(() => {
    if (activeTab !== 'buy_again') return [];
    const cartProductIds = new Set(cart?.map((item) => item.product?.id));
    return products.filter((p) => cartProductIds.has(p.id));
  }, [activeTab, cart, products]);

  // Delivery window & address display (identical to StoreDetail.jsx)
  const deliveryWindowText = useMemo(() => {
    if (!selectedAddress) {
      return isFrench ? 'Livraison locale & Expédition' : 'Local Delivery & Shipping';
    }
    const now = new Date();
    const startTime = new Date(now.getTime() + 30 * 60000);
    const endTime = new Date(now.getTime() + 60 * 60000);
    const pad = (n) => String(n).padStart(2, '0');
    const startStr = `${startTime.getHours()} h ${pad(startTime.getMinutes())}`;
    const endStr = `${endTime.getHours()} h ${pad(endTime.getMinutes())}`;
    return isFrench ? `Livraison d’ici ${startStr} - ${endStr}` : `Delivery by ${startStr} - ${endStr}`;
  }, [isFrench, selectedAddress]);

  const activeAddressDisplay = useMemo(() => {
    if (selectedAddress?.street) return `${selectedAddress.street}`;
    if (selectedAddress?.city) {
      return selectedAddress.postalCode
        ? `${selectedAddress.postalCode} (${selectedAddress.city})`
        : `${selectedAddress.city}, QC`;
    }
    if (selectedAddress?.postalCode) return `${selectedAddress.postalCode}`;
    return isFrench ? 'Sélectionner une adresse' : 'Select an address';
  }, [selectedAddress, isFrench]);

  const FREE_SHIPPING_THRESHOLD = 150.0;
  const freeShippingProgress = Math.min(100, Math.round((cartSubtotal / FREE_SHIPPING_THRESHOLD) * 100));
  const remainingForFreeShipping = Math.max(0, FREE_SHIPPING_THRESHOLD - cartSubtotal);

  const getProductQty = (productId, variantId = null) => {
    const item = cart?.find((i) => {
      if (!i?.product) return false;
      if (variantId && (i.product.variant_id || i.product.variantId)) {
        return (
          Number(i.product.id) === Number(productId) &&
          Number(i.product.variant_id || i.product.variantId) === Number(variantId)
        );
      }
      return Number(i.product.id) === Number(productId);
    });
    return item ? item.quantity : 0;
  };

  const hasSubShelves = shelves.length > 1 && !inCategorySearchQuery.trim() && !selectedSubSlug && sortBy === 'default';

  return (
    <div className="min-h-screen bg-white text-stone-900 flex flex-col">

      {/* ═══════════════════════════════════════════════════════════════════════
          TOP HEADER (Identical to StoreDetail.jsx — scoped to this Category)
         ═══════════════════════════════════════════════════════════════════════ */}
      <header className="sticky top-0 z-40 bg-white border-b border-stone-200/90 shadow-2xs h-[68px] flex items-center w-full">
        <div className="w-full px-3 sm:px-4 lg:px-5 flex items-center justify-between gap-2.5 sm:gap-4">

          {/* LEFT: Hamburger + Logo */}
          <div className="flex items-center gap-2 sm:gap-3.5 shrink-0">
            <button
              type="button"
              onClick={() => setIsSidebarMenuOpen(true)}
              className="p-2 -ml-1 rounded-full hover:bg-stone-100 active:scale-95 text-stone-800 transition-colors cursor-pointer"
              aria-label={isFrench ? 'Ouvrir le menu' : 'Open menu'}
            >
              <Menu className="w-5 h-5 text-stone-800" />
            </button>

            <Link href="/" className="shrink-0 flex items-center">
              <img
                src={headerLogo}
                alt="Soukday"
                className="h-8 sm:h-9 w-auto max-w-[170px] sm:max-w-[190px] object-contain hover:opacity-95 transition-opacity"
                onError={(e) => {
                  e.currentTarget.onerror = null;
                  e.currentTarget.src = '/images/logo.png';
                }}
              />
            </Link>
          </div>

          {/* MIDDLE: Search inside category */}
          <div className="flex-1 max-w-5xl lg:max-w-6xl xl:max-w-7xl 2xl:max-w-[1500px] relative mx-2 sm:mx-4">
            <div className="relative w-full">
              <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={inCategorySearchQuery}
                onChange={(e) => setInCategorySearchQuery(e.target.value)}
                placeholder={isFrench ? `Rechercher dans ${categoryName}...` : `Search inside ${categoryName}...`}
                className="w-full pl-10 pr-9 py-2 sm:py-2.5 rounded-full bg-stone-100 hover:bg-stone-150 focus:bg-white border border-transparent focus:border-[#F68B62] text-xs sm:text-sm font-medium text-stone-900 placeholder-stone-500 outline-none transition-all shadow-2xs"
              />
              {inCategorySearchQuery && (
                <button
                  type="button"
                  onClick={() => setInCategorySearchQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-stone-400 hover:text-stone-700 transition-colors cursor-pointer"
                  aria-label={isFrench ? 'Effacer' : 'Clear'}
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* RIGHT: Delivery Time & Address + Cart Pill + Language Switcher */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <div
              onClick={() => setIsAddressModalOpen(true)}
              className="hidden lg:flex items-center gap-2 px-3 py-1.5 rounded-full hover:bg-stone-100 transition-colors cursor-pointer text-left select-none"
              title={isFrench ? "Modifier l'adresse de livraison" : "Change delivery address"}
            >
              <Zap className="w-4 h-4 text-[#F68B62] fill-[#F68B62] shrink-0" />
              <div className="flex flex-col">
                <div className="text-[12px] font-extrabold text-[#F68B62] flex items-center gap-1 leading-tight">
                  <span>{deliveryWindowText}</span>
                  <Info className="w-3 h-3 text-stone-400" />
                </div>
                <div className="text-[11px] font-medium text-stone-600 flex items-center gap-0.5 leading-tight truncate max-w-[170px]">
                  <span className="truncate">{activeAddressDisplay}</span>
                  <ChevronDown className="w-3 h-3 text-stone-400 shrink-0" />
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setIsCartOpen(true)}
              className="relative overflow-hidden rounded-full bg-[#F68B62] hover:bg-[#e07750] active:scale-95 text-white transition-all cursor-pointer shadow-md shadow-[#F68B62]/20 flex items-center px-3 sm:px-3.5 py-1.5 sm:py-2 gap-2"
            >
              <div className="hidden sm:block text-left text-[10.5px] sm:text-[11px] font-bold leading-tight">
                {cartSubtotal >= FREE_SHIPPING_THRESHOLD ? (
                  <span>🎉 {isFrench ? 'Livraison 0 $ débloquée' : 'Free delivery unlocked'}</span>
                ) : (
                  <span>
                    {isFrench
                      ? `Livraison 0 $ dès 150 $ (encore ${remainingForFreeShipping.toFixed(0)} $)`
                      : `Free delivery over $150 ($${remainingForFreeShipping.toFixed(0)} left)`}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1 pl-0.5 font-black text-xs sm:text-[13px]">
                <ShoppingCart className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-white" />
                <span>{cartCount}</span>
              </div>

              <div className="absolute bottom-0 left-0 right-0 h-1 bg-black/20">
                <div
                  className="h-full bg-white transition-all duration-300"
                  style={{ width: `${freeShippingProgress}%` }}
                />
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                const available = languageState?.availableLanguages || [];
                const activeCode = (currentCode || 'fr').toLowerCase();
                let nextLang = available.find((l) => (l.code || '').toLowerCase() !== activeCode);
                if (!nextLang) {
                  nextLang = activeCode === 'fr'
                    ? { id: 3, name: 'English', code: 'en', type: 'LTR', display_name: 'English' }
                    : { id: 5, name: 'Français', code: 'fr', type: 'LTR', display_name: 'Français (CA)' };
                }
                dispatch(setSelectedLanguage({ data: nextLang }));
              }}
              title={isFrench ? 'Passer en anglais / Switch to English' : 'Passer en français / Switch to French'}
              aria-label={isFrench ? 'Passer en anglais' : 'Switch to French'}
              className="group relative flex items-center justify-center w-10 sm:w-11 h-10 sm:h-11 rounded-full border border-stone-200/80 bg-white hover:bg-stone-50 hover:border-stone-400 text-stone-900 shadow-2xs hover:shadow-xs hover:-translate-y-0.5 active:scale-95 transition-all duration-200 cursor-pointer shrink-0"
            >
              <div className="flex items-center justify-center gap-1 select-none">
                <span className="w-4 h-3 rounded-[2px] overflow-hidden border border-stone-200/60 shadow-2xs shrink-0 flex items-center justify-center">
                  <CanadaFlag className="w-full h-full object-cover" />
                </span>
                <span className="text-[11px] sm:text-xs font-black tracking-tight text-stone-800 group-hover:text-[#F68B62] transition-colors">
                  {isFrench ? 'EN' : 'FR'}
                </span>
              </div>
            </button>
          </div>

        </div>
      </header>

      {/* ═══════════════════════════════════════════════════════════════════════
          SLIDE-OUT MENU DRAWER (Identical to StoreDetail.jsx)
         ═══════════════════════════════════════════════════════════════════════ */}
      <div
        className={`fixed inset-0 z-50 transition-all duration-300 ease-in-out ${
          isSidebarMenuOpen ? 'visible pointer-events-auto' : 'invisible pointer-events-none delay-300'
        }`}
        aria-hidden={!isSidebarMenuOpen}
      >
        <div
          className={`fixed inset-0 bg-black/50 backdrop-blur-xs transition-opacity duration-300 ease-in-out ${
            isSidebarMenuOpen ? 'opacity-100' : 'opacity-0'
          }`}
          onClick={() => setIsSidebarMenuOpen(false)}
        />
        <div
          className={`fixed top-0 bottom-0 left-0 w-80 max-w-[85vw] h-full bg-white shadow-2xl flex flex-col justify-between z-10 overflow-y-auto transition-transform duration-300 ease-in-out transform ${
            isSidebarMenuOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          <div>
            <div className="flex items-center justify-between p-5 border-b border-stone-100">
              <img
                src={headerLogo}
                alt="Soukday"
                className="h-7 w-auto object-contain"
                onError={(e) => {
                  e.currentTarget.onerror = null;
                  e.currentTarget.src = '/images/logo.png';
                }}
              />
              <button
                type="button"
                onClick={() => setIsSidebarMenuOpen(false)}
                className="p-1.5 rounded-full hover:bg-stone-100 text-stone-500 hover:text-stone-800 transition-colors cursor-pointer"
                aria-label={isFrench ? 'Fermer le menu' : 'Close menu'}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div
              onClick={() => {
                setIsSidebarMenuOpen(false);
                setIsAddressModalOpen(true);
              }}
              className="p-4 mx-4 mt-4 rounded-2xl bg-orange-50/60 border border-orange-200/60 cursor-pointer hover:bg-orange-50 transition-colors"
            >
              <div className="flex items-center gap-2 text-xs font-bold text-[#F68B62] mb-1">
                <Zap className="w-3.5 h-3.5 fill-[#F68B62]" />
                <span>{deliveryWindowText}</span>
              </div>
              <div className="text-xs text-stone-600 truncate flex items-center justify-between">
                <span className="truncate">{activeAddressDisplay}</span>
                <span className="text-[11px] font-bold text-[#F68B62] shrink-0 ml-1">{isFrench ? 'Changer' : 'Change'}</span>
              </div>
            </div>

            <div className="p-4 space-y-1 text-xs font-bold text-stone-800">
              <Link
                href="/"
                onClick={() => setIsSidebarMenuOpen(false)}
                className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl hover:bg-stone-50 transition-colors"
              >
                <StoreIcon className="w-4 h-4 text-stone-500" />
                <span>{isFrench ? 'Accueil' : 'Home'}</span>
              </Link>
              <Link
                href="/boutiques/"
                onClick={() => setIsSidebarMenuOpen(false)}
                className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl hover:bg-stone-50 transition-colors"
              >
                <StoreIcon className="w-4 h-4 text-stone-500" />
                <span>{isFrench ? 'Tous les commerces & boucheries' : 'All Stores & Butchers'}</span>
              </Link>
              <Link
                href="/epicerie-soukday"
                onClick={() => setIsSidebarMenuOpen(false)}
                className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl hover:bg-stone-50 transition-colors"
              >
                <Sparkles className="w-4 h-4 text-[#F68B62]" />
                <span>{isFrench ? 'Toute l’épicerie Soukday' : 'All Soukday Grocery'}</span>
              </Link>
              <Link
                href="/categorie/all/"
                onClick={() => setIsSidebarMenuOpen(false)}
                className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl hover:bg-stone-50 transition-colors"
              >
                <ShoppingBag className="w-4 h-4 text-stone-500" />
                <span>{isFrench ? 'Tous les rayons' : 'All Aisles'}</span>
              </Link>
              <Link
                href="/blogs"
                onClick={() => setIsSidebarMenuOpen(false)}
                className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl hover:bg-stone-50 transition-colors"
              >
                <BookOpen className="w-4 h-4 text-stone-500" />
                <span>{isFrench ? 'Blog & Conseils' : 'Blog & Tips'}</span>
              </Link>

              <div className="pt-3 pb-2 px-3.5 text-[10px] font-extrabold text-stone-400 uppercase tracking-wider">
                {isFrench ? 'Aide & Espace pro' : 'Help & Professional'}
              </div>
              <Link
                href="/faqs"
                onClick={() => setIsSidebarMenuOpen(false)}
                className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl hover:bg-stone-50 transition-colors"
              >
                <HelpCircle className="w-4 h-4 text-stone-500" />
                <span>{isFrench ? 'Questions fréquentes (FAQs)' : 'FAQs'}</span>
              </Link>
              <Link
                href="/contact-us"
                onClick={() => setIsSidebarMenuOpen(false)}
                className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl hover:bg-stone-50 transition-colors"
              >
                <Phone className="w-4 h-4 text-stone-500" />
                <span>{isFrench ? 'Nous contacter' : 'Contact Us'}</span>
              </Link>
              <a
                href="https://admin.soukday.ca/seller/login"
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-stone-600 hover:text-stone-900 hover:bg-stone-50 transition-colors"
              >
                <ShieldCheck className="w-4 h-4 text-stone-400" />
                <span>{isFrench ? 'Portail Vendeur' : 'Seller Portal'}</span>
              </a>
            </div>
          </div>

          <div className="p-5 border-t border-stone-100 text-[11px] text-stone-400 font-medium">
            © Soukday 2026. {isFrench ? 'Tous droits réservés.' : 'All rights reserved.'}
          </div>
        </div>
      </div>

      {/* ═══════════════════════════════════════════════════════════════════════
          MAIN CATEGORY BODY (Exact Two-Column StoreDetail Architecture)
         ═══════════════════════════════════════════════════════════════════════ */}
      <div className="w-full px-3 sm:px-4 lg:px-5 flex-1">
        <div className="flex gap-3.5 sm:gap-4 lg:gap-5 items-start w-full">

          {/* ─── LEFT SIDEBAR (Fixed Sticky Category Brand + Tabs + Aisles) ── */}
          <aside className="w-52 xl:w-56 2xl:w-60 shrink-0 hidden lg:flex flex-col sticky top-[68px] h-[calc(100vh-68px)] overflow-y-auto overscroll-contain custom-sidebar-scroll py-5 pb-16 pr-2.5 space-y-5 select-none border-r border-stone-100/90">

            {/* Category Brand Card (mirrors Store Brand Card!) */}
            <div
              onClick={() => setIsCategoryInfoModalOpen(true)}
              className="group cursor-pointer select-none flex flex-col items-center text-center space-y-3 p-3 rounded-2xl bg-orange-50/30 hover:bg-orange-50/70 transition-all border border-orange-100 hover:border-orange-200/80 shadow-2xs"
              title={isFrench ? 'Informations sur ce rayon' : 'View aisle details'}
            >
              <div className="w-24 h-24 rounded-2xl bg-white border border-stone-200 p-2 shadow-xs group-hover:border-[#F68B62]/60 group-hover:shadow-md transition-all flex items-center justify-center overflow-hidden mx-auto">
                {categoryImage && !categoryImgError ? (
                  <img
                    src={categoryImage}
                    alt={categoryName}
                    className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-300"
                    onError={() => setCategoryImgError(true)}
                  />
                ) : (
                  <span className="text-3xl font-black text-[#F68B62]">
                    {(categoryName || 'S').charAt(0).toUpperCase()}
                  </span>
                )}
              </div>

              <div className="w-full flex flex-col items-center text-center">
                <h1 className="text-xl font-black text-stone-900 leading-tight group-hover:text-[#F68B62] transition-colors text-center">
                  {categoryName}
                </h1>
                <div className="text-[11px] text-stone-500 font-semibold group-hover:text-[#F68B62] transition-colors text-center mt-1.5 flex items-center justify-center gap-1">
                  <span>
                    {products.length}{' '}
                    {isFrench
                      ? products.length > 1 ? 'produits' : 'produit'
                      : products.length === 1 ? 'product' : 'products'}
                    {' • '}
                    {isFrench ? 'Rayon Soukday' : 'Soukday Aisle'}
                  </span>
                  <ChevronRight className="w-3 h-3 text-stone-400 group-hover:translate-x-0.5 group-hover:text-[#F68B62] transition-all" />
                </div>
              </div>
            </div>

            {/* Navigation Tabs (Magasiner / Acheter de nouveau) */}
            <div className="space-y-1.5">
              <button
                type="button"
                onClick={() => {
                  setActiveTab('shop');
                  setSelectedStoreKey(null);
                  setSelectedSubSlug(null);
                  setInCategorySearchQuery('');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
                  activeTab === 'shop' && !selectedStoreKey && !selectedSubSlug
                    ? 'bg-[#F68B62] text-white shadow-md shadow-[#F68B62]/35 scale-[1.01]'
                    : 'text-stone-700 hover:bg-stone-100'
                }`}
              >
                <StoreIcon className="w-4 h-4" />
                <span>{isFrench ? 'Magasiner' : 'Shop'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setActiveTab('buy_again');
                  setInCategorySearchQuery('');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
                  activeTab === 'buy_again'
                    ? 'bg-[#F68B62] text-white shadow-md shadow-[#F68B62]/35 scale-[1.01]'
                    : 'text-stone-700 hover:bg-stone-100'
                }`}
              >
                <ShoppingBag className="w-4 h-4" />
                <span>{isFrench ? 'Acheter de nouveau' : 'Buy again'}</span>
              </button>
            </div>

            {/* Parcourir les allées (All Categories list — mirrors StoreDetail.jsx!) */}
            <div className="pt-2 border-t border-stone-200">
              <h2 className="text-sm font-black text-stone-900 mb-3">
                {isFrench ? 'Parcourir les allées' : 'Browse aisles'}
              </h2>
              <div className="space-y-1">
                <Link
                  href="/categorie/all/"
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    isAll
                      ? 'bg-[#F68B62] text-white shadow-md shadow-[#F68B62]/35 scale-[1.01]'
                      : 'text-stone-600 hover:text-stone-900 hover:bg-stone-100/80'
                  }`}
                >
                  <span>{isFrench ? 'Tous les rayons' : 'All Aisles'}</span>
                  <span
                    className={`text-[10px] px-2 py-0.5 rounded-full transition-colors ${
                      isAll ? 'bg-white/25 text-white font-black' : 'text-stone-400 bg-stone-100'
                    }`}
                  >
                    {sidebarCategories.length}
                  </span>
                </Link>

                {sidebarCategories.map((cat) => {
                  const isActive = cat.slug === currentSlug;
                  return (
                    <Link
                      key={cat.slug}
                      href={`/categorie/${cat.slug}/`}
                      className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                        isActive
                          ? 'bg-[#F68B62] text-white shadow-md shadow-[#F68B62]/35 scale-[1.01]'
                          : 'text-stone-600 hover:text-stone-900 hover:bg-stone-100/80'
                      }`}
                    >
                      <span className="truncate pr-2">{cat.name}</span>
                      {(isActive || cat.count !== null) && (
                        <span
                          className={`text-[10px] px-2 py-0.5 rounded-full shrink-0 transition-colors ${
                            isActive ? 'bg-white/25 text-white font-black' : 'text-stone-400 bg-stone-100'
                          }`}
                        >
                          {isActive ? products.length : cat.count}
                        </span>
                      )}
                    </Link>
                  );
                })}
              </div>
            </div>

            {/* Commerces dans ce rayon (Only stores that actually have products in this category!) */}
            {availableStores.length > 0 && (
              <div className="pt-2 border-t border-stone-200">
                <h2 className="text-sm font-black text-stone-900 mb-3">
                  {isFrench ? 'Commerces' : 'Stores'}
                </h2>
                <div className="space-y-1">
                  <button
                    type="button"
                    onClick={() => setSelectedStoreKey(null)}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                      !selectedStoreKey
                        ? 'bg-orange-50 text-[#F68B62] border border-[#F68B62]/30'
                        : 'text-stone-600 hover:text-stone-900 hover:bg-stone-100/80'
                    }`}
                  >
                    <span className="truncate pr-2">{isFrench ? 'Tous les commerces' : 'All stores'}</span>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-white text-stone-500">
                      {products.length}
                    </span>
                  </button>
                  {availableStores.map((st) => {
                    const active = selectedStoreKey === st.key;
                    return (
                      <button
                        key={st.key}
                        type="button"
                        onClick={() => setSelectedStoreKey(active ? null : st.key)}
                        className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                          active
                            ? 'bg-orange-50 text-[#F68B62] border border-[#F68B62]/30'
                            : 'text-stone-600 hover:text-stone-900 hover:bg-stone-100/80'
                        }`}
                      >
                        <span className="truncate pr-2">{st.name}</span>
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-white text-stone-500">
                          {st.count}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

          </aside>

          {/* ─── RIGHT FLUID CONTENT (Matches StoreDetail.jsx Grid & Shelves) ── */}
          <main className="flex-1 min-w-0 py-4 sm:py-5">

            {/* Mobile horizontal category switcher */}
            <div className="lg:hidden flex gap-2 overflow-x-auto no-scrollbar pb-3 mb-3">
              {sidebarCategories.map((cat) => {
                const isActive = cat.slug === currentSlug;
                return (
                  <Link
                    key={cat.slug}
                    href={`/categorie/${cat.slug}/`}
                    className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-bold transition-all ${
                      isActive
                        ? 'bg-[#F68B62] text-white shadow-sm'
                        : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
                    }`}
                  >
                    {cat.name}
                  </Link>
                );
              })}
            </div>

            {/* Subcategory filter pills (if category has children) */}
            {subCategories.length > 0 && activeTab === 'shop' && (
              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-3 mb-3">
                <button
                  type="button"
                  onClick={() => setSelectedSubSlug(null)}
                  className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
                    !selectedSubSlug
                      ? 'bg-[#F68B62] text-white shadow-xs'
                      : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
                  }`}
                >
                  {isFrench ? 'Tout' : 'All'}
                </button>
                {subCategories.map((sub) => {
                  const active = selectedSubSlug === sub.slug;
                  return (
                    <button
                      key={sub.slug}
                      type="button"
                      onClick={() => setSelectedSubSlug(active ? null : sub.slug)}
                      className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
                        active
                          ? 'bg-[#F68B62] text-white shadow-xs'
                          : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
                      }`}
                    >
                      {getTranslatedCategoryName(sub, isFrench) || sub.name}
                    </button>
                  );
                })}
              </div>
            )}

            {/* 1. BUY AGAIN VIEW */}
            {activeTab === 'buy_again' ? (
              <div>
                <div className="flex items-center justify-between pb-4 mb-6 border-b border-stone-200">
                  <div>
                    <h2 className="text-xl font-black text-stone-900">
                      {isFrench ? 'Acheter de nouveau' : 'Buy again'}
                    </h2>
                    <p className="text-xs text-stone-500 font-medium mt-0.5">
                      {isFrench
                        ? `Retrouvez rapidement vos articles du rayon ${categoryName}`
                        : `Quickly reorder items from ${categoryName}`}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('shop')}
                    className="text-xs font-bold text-[#F68B62] hover:underline cursor-pointer"
                  >
                    {isFrench ? '← Retour au rayon' : '← Back to aisle'}
                  </button>
                </div>

                {buyAgainProducts.length === 0 ? (
                  <div className="bg-stone-50 rounded-3xl p-12 text-center border border-stone-200 max-w-md mx-auto my-12">
                    <ShoppingBag className="w-12 h-12 text-stone-300 mx-auto mb-3" />
                    <h3 className="text-base font-bold text-stone-900 mb-1">
                      {isFrench ? 'Aucun article récent' : 'No recent items'}
                    </h3>
                    <p className="text-xs text-stone-500 mb-5">
                      {isFrench
                        ? `Ajoutez des articles de ${categoryName} à votre panier pour les retrouver ici.`
                        : `Add items from ${categoryName} to your cart to quickly reorder them here.`}
                    </p>
                    <button
                      type="button"
                      onClick={() => setActiveTab('shop')}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#F68B62] text-white text-xs font-bold shadow-md shadow-[#F68B62]/20 hover:bg-[#e07750] transition-colors cursor-pointer"
                    >
                      <Tag className="w-3.5 h-3.5" />
                      <span>{isFrench ? 'Parcourir le rayon' : 'Browse aisle'}</span>
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 2xl:grid-cols-7 min-[1750px]:grid-cols-8 min-[2000px]:grid-cols-10 gap-2.5 sm:gap-3">
                    {buyAgainProducts.map((product) => renderProductCard(product))}
                  </div>
                )}
              </div>
            ) : inCategorySearchQuery.trim() ? (
              /* 2. SEARCH RESULTS VIEW */
              <div>
                <div className="flex items-center justify-between pb-4 mb-6 border-b border-stone-200">
                  <div>
                    <h2 className="text-xl font-black text-stone-900">
                      {isFrench ? 'Résultats pour :' : 'Results for:'} &ldquo;{inCategorySearchQuery}&rdquo;
                    </h2>
                    <p className="text-xs text-stone-500 font-medium mt-0.5">
                      {filteredProducts.length}{' '}
                      {isFrench
                        ? `produits trouvés dans ${categoryName}`
                        : `products found inside ${categoryName}`}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setInCategorySearchQuery('')}
                    className="text-xs font-bold text-[#F68B62] hover:underline cursor-pointer"
                  >
                    {isFrench ? 'Effacer la recherche' : 'Clear search'}
                  </button>
                </div>

                {filteredProducts.length === 0 ? (
                  <div className="bg-stone-50 rounded-3xl p-12 text-center border border-stone-200 max-w-md mx-auto my-12">
                    <ShoppingBag className="w-12 h-12 text-stone-300 mx-auto mb-3" />
                    <h3 className="text-base font-bold text-stone-900 mb-1">
                      {isFrench ? 'Aucun produit trouvé dans ce rayon' : 'No products found inside this aisle'}
                    </h3>
                    <p className="text-xs text-stone-500">
                      {isFrench
                        ? 'La recherche est limitée aux articles de ce rayon.'
                        : 'Search is scoped to this aisle only.'}
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 2xl:grid-cols-7 min-[1750px]:grid-cols-8 min-[2000px]:grid-cols-10 gap-2.5 sm:gap-3">
                    {filteredProducts.map((product) => renderProductCard(product))}
                  </div>
                )}
              </div>
            ) : (
              /* 3. REGULAR CATEGORY BROWSING (Store-style Header Bar + Shelves / Grid) */
              <div className="space-y-5 sm:space-y-6">
                {isLoadingProducts ? (
                  <div className="space-y-6">
                    <div className="h-7 bg-stone-100 rounded w-56 animate-pulse" />
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 2xl:grid-cols-7 min-[1750px]:grid-cols-8 min-[2000px]:grid-cols-10 gap-2.5 sm:gap-3">
                      {Array.from({ length: 8 }).map((_, j) => (
                        <div key={j} className="h-56 bg-stone-100 rounded-2xl animate-pulse" />
                      ))}
                    </div>
                  </div>
                ) : filteredProducts.length === 0 ? (
                  <div className="bg-stone-50 rounded-3xl p-12 text-center border border-stone-200 max-w-lg mx-auto my-12">
                    <div className="w-16 h-16 rounded-2xl bg-orange-50 border border-orange-200/80 flex items-center justify-center mx-auto mb-4">
                      <ShoppingBag className="w-8 h-8 text-[#F68B62]" />
                    </div>
                    <h3 className="text-lg font-black text-stone-900 mb-1">
                      {isFrench ? 'Aucun produit disponible pour le moment' : 'No products available at the moment'}
                    </h3>
                    <p className="text-xs text-stone-500 max-w-sm mx-auto mb-6">
                      {selectedStoreKey
                        ? (isFrench
                            ? 'Aucun article trouvé pour ce commerce dans ce rayon.'
                            : 'No items found for this store in this aisle.')
                        : (isFrench
                            ? `Aucun article livrable n'est disponible dans ${categoryName} à votre adresse actuelle.`
                            : `No deliverable items are available in ${categoryName} for your current address.`)}
                    </p>
                    {selectedStoreKey ? (
                      <button
                        type="button"
                        onClick={() => setSelectedStoreKey(null)}
                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#F68B62] hover:bg-[#e07750] text-white text-xs font-bold transition-all shadow-md shadow-[#F68B62]/25 cursor-pointer"
                      >
                        <span>{isFrench ? 'Voir tous les commerces' : 'Show all stores'}</span>
                      </button>
                    ) : (
                      <Link
                        href="/boutiques/"
                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#F68B62] hover:bg-[#e07750] text-white text-xs font-bold transition-all shadow-md shadow-[#F68B62]/25 cursor-pointer"
                      >
                        <StoreIcon className="w-4 h-4" />
                        <span>{isFrench ? 'Découvrir les commerces' : 'Discover stores'}</span>
                      </Link>
                    )}
                  </div>
                ) : hasSubShelves ? (
                  <>
                    {shelves.map((shelf) => (
                      <CategoryShelfRow
                        key={shelf.slug}
                        shelf={shelf}
                        isFrench={isFrench}
                        onSelectShelf={(s) => {
                          setSelectedSubSlug(s);
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                        renderProductCard={renderProductCard}
                      />
                    ))}
                  </>
                ) : (
                  <section>
                    {/* Section Title Bar (Identical to StoreDetail AisleShelfRow) */}
                    <div className="flex flex-wrap items-center justify-between gap-3 mb-4 pb-2 border-b border-stone-100">
                      <div className="flex items-baseline gap-2">
                        <h2 className="text-[1.2rem] font-black text-stone-900 tracking-tight">
                          {categoryName}
                        </h2>
                        <span className="text-xs text-stone-400 font-medium">
                          ({filteredProducts.length})
                        </span>
                        {selectedStoreKey && (
                          <button
                            type="button"
                            onClick={() => setSelectedStoreKey(null)}
                            className="ml-2 text-xs font-bold text-[#F68B62] hover:underline cursor-pointer"
                          >
                            {isFrench ? '✕ Retirer le filtre commerce' : '✕ Clear store filter'}
                          </button>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold text-stone-500">
                          {isFrench ? 'Trier :' : 'Sort:'}
                        </span>
                        <select
                          value={sortBy}
                          onChange={(e) => setSortBy(e.target.value)}
                          className="h-8 px-3 rounded-full bg-stone-100 border border-transparent focus:border-[#F68B62] text-xs font-bold text-stone-800 outline-none cursor-pointer"
                        >
                          <option value="default">{isFrench ? 'Par défaut' : 'Default'}</option>
                          <option value="low">{isFrench ? 'Prix croissant' : 'Price: Low to High'}</option>
                          <option value="high">{isFrench ? 'Prix décroissant' : 'Price: High to Low'}</option>
                          <option value="new">{isFrench ? 'Nouveautés' : 'Newest'}</option>
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 2xl:grid-cols-7 min-[1750px]:grid-cols-8 min-[2000px]:grid-cols-10 gap-2.5 sm:gap-3">
                      {filteredProducts.map((product) => renderProductCard(product))}
                    </div>
                  </section>
                )}
              </div>
            )}

          </main>

        </div>
      </div>

      {/* Category Info Modal (mirrors Store Policies modal) */}
      {isCategoryInfoModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl relative border border-stone-200">
            <button
              type="button"
              onClick={() => setIsCategoryInfoModalOpen(false)}
              className="absolute top-5 right-5 w-8 h-8 rounded-full bg-stone-100 hover:bg-stone-200 text-stone-500 hover:text-stone-800 flex items-center justify-center transition-colors cursor-pointer"
              aria-label={isFrench ? 'Fermer' : 'Close'}
            >
              <X className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-4 pb-4 border-b border-stone-100">
              <div className="w-16 h-16 rounded-2xl border border-stone-200 p-1.5 shrink-0 bg-white flex items-center justify-center overflow-hidden">
                {categoryImage && !categoryImgError ? (
                  <img
                    src={categoryImage}
                    alt={categoryName}
                    className="w-full h-full object-contain"
                    onError={() => setCategoryImgError(true)}
                  />
                ) : (
                  <span className="text-2xl font-black text-[#F68B62]">
                    {(categoryName || 'S').charAt(0).toUpperCase()}
                  </span>
                )}
              </div>
              <div className="pr-6">
                <span className="inline-flex items-center gap-1 text-[10px] font-extrabold text-[#F68B62] bg-orange-50 px-2 py-0.5 rounded-full mb-1 border border-orange-200/60">
                  <ShoppingBag className="w-3 h-3" />
                  <span>{isFrench ? 'Rayon Soukday' : 'Soukday Aisle'}</span>
                </span>
                <h3 className="text-lg font-black text-stone-900 leading-tight">{categoryName}</h3>
              </div>
            </div>
            <p className="text-xs text-stone-600 leading-relaxed py-4">{categorySubtitle}</p>
            <div className="p-3.5 rounded-2xl bg-stone-50 border border-stone-200/80 text-xs flex justify-between">
              <span className="text-stone-500 font-medium">{isFrench ? 'Produits disponibles :' : 'Available products:'}</span>
              <span className="font-black text-stone-900">{products.length}</span>
            </div>
            <button
              type="button"
              onClick={() => setIsCategoryInfoModalOpen(false)}
              className="mt-5 w-full py-2.5 rounded-full bg-[#F68B62] hover:bg-[#e07750] text-white font-bold text-xs transition-colors cursor-pointer"
            >
              {isFrench ? 'Fermer' : 'Close'}
            </button>
          </div>
        </div>
      )}

    </div>
  );

  /**
   * Exact StoreDetail.jsx Product Card (100% Brand Orange #F68B62)
   */
  function renderProductCard(product) {
    const qty = getProductQty(product.id, product.variant_id);
    const totalCents = Math.round(Number(product.price || 0) * 100);
    const wholePrice = Math.floor(totalCents / 100);
    const cents = String(totalCents % 100).padStart(2, '0');
    const productSlug = product.slug || String(product.id);

    return (
      <div
        key={product.id}
        className="group relative bg-white rounded-2xl p-2.5 sm:p-3 border border-stone-200/90 hover:border-[#F68B62]/50 hover:shadow-md transition-all duration-300 flex flex-col"
      >
        {/* Top Image + Floating Orange "+ Ajouter" button */}
        <div className="relative w-full h-24 sm:h-28 rounded-xl overflow-hidden bg-white mb-1.5 flex items-center justify-center">
          <Link
            href={`/produit/${productSlug}/`}
            className="w-full h-full flex items-center justify-center cursor-pointer"
          >
            <img
              src={product.image || '/images/favicon.png'}
              alt={product.name}
              className="w-full h-full object-contain p-1 group-hover:scale-105 transition-transform duration-300"
              onError={(e) => {
                e.currentTarget.onerror = null;
                e.currentTarget.src = '/images/favicon.png';
              }}
            />
          </Link>

          {/* Floating Orange "+ Ajouter" button or Stepper */}
          {product.inStock && (
            <div
              className="absolute top-1.5 right-1.5 z-10"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
              }}
            >
              {qty === 0 ? (
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    addToCart(product);
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#F68B62] hover:bg-[#e07750] active:scale-90 text-white text-[11px] sm:text-xs font-bold shadow-md shadow-[#F68B62]/30 transition-all cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{isFrench ? 'Ajouter' : 'Add'}</span>
                </button>
              ) : (
                <div className="inline-flex items-center bg-[#F68B62] text-white rounded-full p-0.5 shadow-md">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      updateQuantity(product.id, qty - 1, product.variant_id);
                    }}
                    className="w-5.5 h-5.5 sm:w-6 sm:h-6 rounded-full hover:bg-black/20 flex items-center justify-center active:scale-90 transition-transform cursor-pointer"
                    title={qty === 1 ? (isFrench ? 'Supprimer' : 'Delete') : (isFrench ? 'Diminuer' : 'Decrease')}
                    aria-label={qty === 1 ? (isFrench ? 'Supprimer' : 'Delete') : (isFrench ? 'Diminuer' : 'Decrease')}
                  >
                    {qty === 1 ? (
                      <Trash2 className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-white" />
                    ) : (
                      <Minus className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-white" />
                    )}
                  </button>
                  <span className="text-[11px] sm:text-xs font-black px-1.5 sm:px-2">{qty}</span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      updateQuantity(product.id, qty + 1, product.variant_id);
                    }}
                    className="w-5.5 h-5.5 sm:w-6 sm:h-6 rounded-full hover:bg-black/20 flex items-center justify-center active:scale-90 transition-transform cursor-pointer"
                    title={isFrench ? 'Ajouter un de plus' : 'Add one more'}
                    aria-label={isFrench ? 'Ajouter un de plus' : 'Add one more'}
                  >
                    <Plus className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-white" />
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Seasonal / Fresh Badge */}
          <span className="absolute bottom-1 right-1 text-[9px] font-semibold text-stone-500 bg-white/85 backdrop-blur-2xs px-1.5 py-0.5 rounded pointer-events-none">
            {isFrench ? 'De saison' : 'Fresh'}
          </span>
        </div>

        {/* Product Details (Exact StoreDetail.jsx order) */}
        <div className="flex flex-col">
          <Link href={`/produit/${productSlug}/`} className="block group/link cursor-pointer">
            {/* Superscript price: e.g. 11^50 $ */}
            <div className="flex items-baseline gap-1 leading-none">
              <span className="text-base sm:text-lg font-black text-stone-900 tracking-tight group-hover/link:text-[#F68B62] transition-colors">
                {wholePrice}
                <sup className="text-xs font-black ml-0.5">{cents}</sup>
                <span className="text-xs sm:text-sm font-black ml-0.5">$</span>
              </span>
              {product.originalPrice && product.originalPrice > product.price && (
                <span className="text-[11px] text-stone-400 line-through ml-1">
                  ${product.originalPrice.toFixed(2)}
                </span>
              )}
            </div>

            {product.originalPrice && product.originalPrice > product.price && (
              <div className="inline-flex items-center px-1.5 py-0.5 rounded bg-amber-100 text-amber-900 text-[9px] font-bold mt-1">
                ${(product.originalPrice - product.price).toFixed(2)} {isFrench ? 'de réduction' : 'off'}
              </div>
            )}

            <h3 className="text-xs sm:text-[13px] font-semibold text-stone-900 line-clamp-2 mt-1 leading-snug group-hover/link:text-[#F68B62] transition-colors">
              {product.name}
            </h3>
            <p className="text-[11px] text-stone-500 font-medium mt-0.5">
              {product.unit}
              {product.storeName ? ` • ${product.storeName}` : ''}
            </p>
          </Link>

          {product.inStock ? (
            <div className="mt-2 pt-1.5 border-t border-stone-100 flex items-center gap-1.5 text-[10.5px] font-bold text-[#F68B62]">
              <span className="flex flex-col gap-0.5">
                <span className="w-2.5 h-0.5 bg-[#F68B62] rounded-full"></span>
                <span className="w-2.5 h-0.5 bg-[#F68B62] rounded-full"></span>
              </span>
              <span>{isFrench ? 'Plusieurs en stock' : 'Many in stock'}</span>
            </div>
          ) : (
            <div className="mt-2 pt-1.5 border-t border-stone-100 text-[10.5px] font-bold text-red-600">
              {isFrench ? 'Rupture de stock' : 'Out of stock'}
            </div>
          )}
        </div>
      </div>
    );
  }
}

function CategoryShelfRow({ shelf, isFrench, onSelectShelf, renderProductCard }) {
  const rowRef = useRef(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const checkScroll = useCallback(() => {
    if (rowRef.current) {
      const { scrollLeft, scrollWidth, clientWidth } = rowRef.current;
      setCanScrollLeft(scrollLeft > 6);
      setCanScrollRight(scrollLeft + clientWidth < scrollWidth - 6);
    }
  }, []);

  useEffect(() => {
    checkScroll();
    const el = rowRef.current;
    if (el) {
      el.addEventListener('scroll', checkScroll, { passive: true });
      window.addEventListener('resize', checkScroll);
      return () => {
        el.removeEventListener('scroll', checkScroll);
        window.removeEventListener('resize', checkScroll);
      };
    }
  }, [checkScroll, shelf.products]);

  const handleScroll = (direction) => {
    if (rowRef.current) {
      const clientWidth = rowRef.current.clientWidth;
      const offset = direction === 'left' ? -clientWidth * 0.85 : clientWidth * 0.85;
      rowRef.current.scrollBy({ left: offset, behavior: 'smooth' });
    }
  };

  return (
    <section id={`shelf-${shelf.slug}`} className="scroll-mt-24">
      <div className="flex items-center justify-between mb-4 pb-2 border-b border-stone-100">
        <div className="flex items-baseline gap-2">
          <h2 className="text-[1.2rem] font-black text-stone-900 tracking-tight">
            {shelf.name}
          </h2>
          <span className="text-xs text-stone-400 font-medium">
            ({shelf.products.length})
          </span>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => onSelectShelf(shelf.slug)}
            className="text-xs sm:text-sm font-bold text-stone-900 hover:text-[#F68B62] transition-colors flex items-center gap-1 cursor-pointer select-none"
          >
            <span>{isFrench ? 'Afficher plus' : 'Show all'}</span>
            <span className="text-sm sm:text-base leading-none">›</span>
          </button>

          <div className="flex items-center gap-1.5 ml-1">
            <button
              type="button"
              onClick={() => handleScroll('left')}
              disabled={!canScrollLeft}
              className={`w-8 h-8 rounded-full border border-stone-200 flex items-center justify-center transition-all ${
                canScrollLeft
                  ? 'bg-white hover:bg-stone-50 hover:border-[#F68B62] text-stone-700 hover:text-[#F68B62] shadow-2xs active:scale-95 cursor-pointer'
                  : 'bg-stone-100/60 text-stone-300 border-stone-150 cursor-not-allowed opacity-40'
              }`}
              aria-label={isFrench ? 'Précédent' : 'Previous'}
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => handleScroll('right')}
              disabled={!canScrollRight}
              className={`w-8 h-8 rounded-full border border-stone-200 flex items-center justify-center transition-all ${
                canScrollRight
                  ? 'bg-white hover:bg-stone-50 hover:border-[#F68B62] text-stone-700 hover:text-[#F68B62] shadow-2xs active:scale-95 cursor-pointer'
                  : 'bg-stone-100/60 text-stone-300 border-stone-150 cursor-not-allowed opacity-40'
              }`}
              aria-label={isFrench ? 'Suivant' : 'Next'}
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      <div
        ref={rowRef}
        className="flex gap-2.5 sm:gap-3 overflow-x-auto no-scrollbar scroll-smooth pb-3 pt-0.5 -mx-1 px-1"
      >
        {shelf.products.map((product) => (
          <div
            key={product.id}
            className="shrink-0 w-[calc(50%-5px)] sm:w-[calc(33.333%-7px)] md:w-[calc(25%-8px)] lg:w-[calc(20%-8.5px)] xl:w-[calc(16.666%-9px)] 2xl:w-[calc(14.285%-9.5px)] min-[1750px]:w-[calc(12.5%-10px)] min-[2000px]:w-[calc(10%-10.5px)] flex flex-col"
          >
            {renderProductCard(product)}
          </div>
        ))}
      </div>
    </section>
  );
}
