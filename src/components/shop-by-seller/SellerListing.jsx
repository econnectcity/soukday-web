import React, { useEffect, useState } from 'react'
import BreadCrumb from '../breadcrumb/BreadCrumb'
import SellerListingCard from './SellerListingCard'
import * as api from '@/api/apiRoutes'
import { useDispatch, useSelector } from 'react-redux'
import { setFilterBySeller } from '@/redux/slices/productFilterSlice'
import { useRouter } from 'next/router'
import CardSkeleton from '../skeleton/CardSkeleton'
import { useRedirectHomeOnModuleChange } from '@/utils/useRedirectHomeOnModuleChange'
import { useCart } from '@/context/SoukdayCartContext'
const SellerListing = () => {
    const router = useRouter()
    const dispatch = useDispatch()
    const city = useSelector(state => state.City.city);
    const { selectedAddress, setIsAddressModalOpen } = useCart();

    // A user module switch invalidates this module's sellers → go home.
    useRedirectHomeOnModuleChange();

    const [sellers, setSellers] = useState([])
    const [isLoading, setIsLoading] = useState(false)

    const activeLat = selectedAddress?.lat ?? selectedAddress?.latitude ?? city?.latitude ?? 45.5017;
    const activeLng = selectedAddress?.lng ?? selectedAddress?.longitude ?? city?.longitude ?? -73.5673;

    const handleFetchSellers = async () => {
        setIsLoading(true)
        try {
            const response = await api.getSellers({
                latitude: activeLat,
                longitude: activeLng,
                filter_deliverable: 1,
                city: selectedAddress?.city,
                state: selectedAddress?.state,
                country: selectedAddress?.country,
            })
            if (response?.status === 1 && Array.isArray(response?.data)) {
                setSellers(response.data);
            } else {
                setSellers([]);
            }
        } catch (error) {
            console.log("Error:", error)
            setSellers([]);
        }
        setIsLoading(false)
    }

    useEffect(() => {
        handleFetchSellers()
    }, [activeLat, activeLng, selectedAddress?.city, selectedAddress?.state, selectedAddress?.country])

    const handleSellerClick = (seller) => {
        dispatch(setFilterBySeller({ data: seller?.id }));
        const storeSlug = seller?.slug || String(seller?.store_name || seller?.name || '')
          .toLowerCase()
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/(^-|-$)/g, '') || `store-${seller?.id}`;
        router.push(`/boutique/${storeSlug}/`);
    }

    return (
        <section>
            <BreadCrumb />
            <div className='container'>
                {!isLoading && (!sellers || sellers.length === 0) ? (
                    <div className='my-10 mx-auto max-w-lg rounded-2xl border border-stone-200 bg-stone-50 p-8 text-center'>
                        <h3 className='text-lg font-bold text-stone-900 mb-2'>
                            Aucun commerce disponible à cette adresse
                        </h3>
                        <p className='text-sm text-stone-600 mb-5'>
                            Aucun magasin ne couvre actuellement {selectedAddress?.postalCode || selectedAddress?.city || 'cette zone'} dans son rayon de livraison.
                        </p>
                        <button
                            type='button'
                            onClick={() => setIsAddressModalOpen(true)}
                            className='inline-flex items-center justify-center rounded-full bg-[#F68B62] hover:bg-[#e07750] px-5 py-2.5 text-sm font-semibold text-white transition-colors'
                        >
                            Changer d’adresse de livraison
                        </button>
                    </div>
                ) : (
                <div className={`grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-4 gap-2 h-auto my-5 px-2`}>
                    {
                        sellers && sellers?.map((seller) => {
                            return (
                                <div key={seller?.id} className={"col-span-1"} onClick={() => handleSellerClick(seller)}>
                                    <SellerListingCard seller={seller} />
                                </div>

                            )
                        })
                    }
                    {isLoading && Array.from({length:6 }).map((_,idx)=> (
                        <div key={idx}>
                            <CardSkeleton height={150} /> 
                        </div>
                    ))
                    }
                </div>
                )}

            </div>
        </section>
    )
}

export default SellerListing
