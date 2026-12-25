'use client';

import React, { useEffect } from 'react';
import { LocalizedLink as Link, useLocalizedRouter } from '@/utils/localizedNav';
import {
  X,
  Zap,
  Store as StoreIcon,
  Sparkles,
  ShoppingBag,
  BookOpen,
  HelpCircle,
  Phone,
  ShieldCheck,
} from 'lucide-react';

export default function SoukdaySidebarDrawer({
  isOpen,
  onClose,
  headerLogo = '/images/logo.png',
  deliveryWindowText,
  activeAddressDisplay,
  onOpenAddressModal,
  isFrench = true,
}) {
  const router = useLocalizedRouter();
  const pathname = router?.pathname || '';

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  const navLinkClass = (active) =>
    `flex items-center gap-3 px-3.5 py-2.5 rounded-xl transition-colors ${
      active
        ? 'bg-[#FCEFEA] text-[#F68B62] font-extrabold'
        : 'text-stone-800 hover:bg-stone-50 font-bold'
    }`;

  return (
    <div
      className={`fixed inset-0 z-50 transition-all duration-300 ease-in-out ${
        isOpen ? 'visible pointer-events-auto' : 'invisible pointer-events-none delay-300'
      }`}
      aria-hidden={!isOpen}
    >
      <div
        className={`fixed inset-0 bg-black/50 backdrop-blur-xs transition-opacity duration-300 ease-in-out ${
          isOpen ? 'opacity-100' : 'opacity-0'
        }`}
        onClick={onClose}
      />

      <div
        className={`fixed top-0 bottom-0 left-0 w-80 max-w-[85vw] h-full bg-white shadow-2xl flex flex-col justify-between z-10 overflow-y-auto transition-transform duration-300 ease-in-out transform ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div>
          <div className="flex items-center justify-between p-5 border-b border-stone-100">
            <Link href="/" onClick={onClose} className="shrink-0">
              <img
                src={headerLogo || '/images/logo.png'}
                alt="Soukday"
                className="h-7 w-auto object-contain"
                onError={(e) => {
                  e.currentTarget.onerror = null;
                  e.currentTarget.src = '/images/logo.png';
                }}
              />
            </Link>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-full hover:bg-stone-100 text-stone-500 hover:text-stone-800 transition-colors cursor-pointer"
              aria-label={isFrench ? 'Fermer le menu' : 'Close menu'}
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {onOpenAddressModal && (
            <div
              onClick={() => {
                onClose?.();
                onOpenAddressModal();
              }}
              className="p-4 mx-4 mt-4 rounded-2xl bg-orange-50/60 border border-orange-200/60 cursor-pointer hover:bg-orange-50 transition-colors"
            >
              <div className="flex items-center gap-2 text-xs font-bold text-[#F68B62] mb-1">
                <Zap className="w-3.5 h-3.5 fill-[#F68B62]" />
                <span>
                  {deliveryWindowText ||
                    (isFrench ? 'Livraison locale & Expédition' : 'Local Delivery & Shipping')}
                </span>
              </div>
              <div className="text-xs text-stone-600 truncate flex items-center justify-between">
                <span className="truncate">
                  {activeAddressDisplay ||
                    (isFrench ? 'Sélectionner une adresse' : 'Select an address')}
                </span>
                <span className="text-[11px] font-bold text-[#F68B62] shrink-0 ml-1">
                  {isFrench ? 'Changer' : 'Change'}
                </span>
              </div>
            </div>
          )}

          <div className="p-4 space-y-1 text-xs">
            <Link href="/" onClick={onClose} className={navLinkClass(pathname === '/')}>
              <StoreIcon className={`w-4 h-4 ${pathname === '/' ? 'text-[#F68B62]' : 'text-stone-500'}`} />
              <span>{isFrench ? 'Accueil' : 'Home'}</span>
            </Link>

            <Link
              href="/boutiques/"
              onClick={onClose}
              className={navLinkClass(
                pathname.startsWith('/sellers') ||
                  pathname.startsWith('/boutiques') ||
                  pathname.startsWith('/store') ||
                  pathname.startsWith('/boutique')
              )}
            >
              <StoreIcon className="w-4 h-4 text-stone-500" />
              <span>{isFrench ? 'Tous les commerces & boucheries' : 'All Stores & Butchers'}</span>
            </Link>

            <Link
              href="/epicerie-soukday"
              onClick={onClose}
              className={navLinkClass(pathname === '/epicerie-soukday')}
            >
              <Sparkles className="w-4 h-4 text-[#F68B62]" />
              <span>{isFrench ? 'Toute l’épicerie Soukday' : 'All Soukday Grocery'}</span>
            </Link>

            <Link
              href="/categorie/all/"
              onClick={onClose}
              className={navLinkClass(
                pathname.startsWith('/categories') || pathname.startsWith('/categorie')
              )}
            >
              <ShoppingBag className="w-4 h-4 text-stone-500" />
              <span>{isFrench ? 'Tous les rayons' : 'All Aisles'}</span>
            </Link>

            <Link
              href="/blogs"
              onClick={onClose}
              className={navLinkClass(pathname.startsWith('/blog'))}
            >
              <BookOpen
                className={`w-4 h-4 ${
                  pathname.startsWith('/blog') ? 'text-[#F68B62]' : 'text-stone-500'
                }`}
              />
              <span>{isFrench ? 'Blog & Conseils' : 'Blog & Tips'}</span>
            </Link>

            <div className="pt-3 pb-2 px-3.5 text-[10px] font-extrabold text-stone-400 uppercase tracking-wider">
              {isFrench ? 'Aide & Espace pro' : 'Help & Professional'}
            </div>

            <Link
              href="/faqs"
              onClick={onClose}
              className={navLinkClass(pathname === '/faqs')}
            >
              <HelpCircle className="w-4 h-4 text-stone-500" />
              <span>{isFrench ? 'Questions fréquentes (FAQs)' : 'FAQs'}</span>
            </Link>

            <Link
              href="/contact-us"
              onClick={onClose}
              className={navLinkClass(pathname === '/contact-us')}
            >
              <Phone className="w-4 h-4 text-stone-500" />
              <span>{isFrench ? 'Nous contacter' : 'Contact Us'}</span>
            </Link>

            <a
              href="https://admin.soukday.ca/seller/login"
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-stone-600 hover:text-stone-900 hover:bg-stone-50 transition-colors font-bold"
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
  );
}
