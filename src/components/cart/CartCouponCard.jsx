import { t } from "@/utils/translation";
import React from "react";
import { MdOutlineCelebration } from "react-icons/md";
import { useSelector, useDispatch } from "react-redux";
import { clearCartPromo } from "@/redux/slices/cartSlice";
import { useLocalizedRouter } from "@/utils/localizedNav";
import { toast } from "react-toastify";
import { getUncoveredRequiredVariantIds } from "@/utils/prescriptionGroups";

const CartCouponCard = ({
  setShowCouponCode,
  requiresPrescription,
  cartProductsData,
  setShowLogin,
}) => {
  const router = useLocalizedRouter();
  const dispatch = useDispatch();

  const cart = useSelector((state) => state.Cart);
  const user = useSelector((state) => state.User);
  const setting = useSelector((state) => state.Setting?.setting);
  const prescriptionGroups = useSelector(
    (state) => state.Checkout.prescriptionGroups
  );

  const handleClearPromo = () => {
    dispatch(clearCartPromo());
  };

  const handleToCheckOut = () => {
    const isGuestCheckout =
      Number(setting?.guest_checkout) === 1 ||
      Number(setting?.guest_cart) === 1 ||
      setting?.guest_checkout === true ||
      setting?.guest_cart === true;

    // If guest checkout is not enabled and user is not logged in, prompt login.
    if (!user?.jwtToken && !isGuestCheckout) {
      toast.info(t("login_to_access_checkout_page") || "Veuillez vous connecter pour finaliser la commande");
      if (setShowLogin) {
        setShowLogin(true);
      }
      return;
    }
    const uncovered = getUncoveredRequiredVariantIds(
      cartProductsData,
      prescriptionGroups
    );
    if (requiresPrescription && uncovered.length > 0) {
      toast.error(t("prescription_required_message"));
      return;
    }
    router.push("/commande/");
  };

  const handleToProducts = () => {
    router.push("/produits/");
  };

  const cartTotlaWithDiscount =
    cart?.cartSubTotal?.toFixed(
      setting?.decimal_point ? setting?.decimal_point : 0
    ) -
    cart?.promo_code?.discount?.toFixed(
      setting?.decimal_point ? setting?.decimal_point : 0
    );

  return (
    <div className="bg-white p-5 sm:p-6 border border-stone-200/80 rounded-2xl shadow-2xs">
      {user?.jwtToken && (
        <div className="flex justify-between items-center mb-4 pb-3 border-b border-stone-100">
          <h3 className="text-sm font-bold text-stone-800">{t("have_coupon")}</h3>
          <button
            className="px-3.5 py-1.5 text-xs font-bold border border-[#F68B62]/40 text-[#F68B62] rounded-full hover:bg-[#F68B62] hover:text-white transition-colors cursor-pointer"
            onClick={() => setShowCouponCode(true)}
          >
            {t("view_coupon")}
          </button>
        </div>
      )}

      {cart?.promo_code && (
        <div className="mb-4">
          <div className="flex justify-between items-center mb-4">
            <p className="text-sm ">{t("promoCodeSuccess")}</p>
            <button
              onClick={handleClearPromo}
              className=" text-xs font-medium text-red-500 hover:primaryBackColor hover:text-white p-2 rounded-sm"
            >
              {t("delete")}
            </button>
          </div>
          <div className="flex items-center justify-between p-2 mt-2 bg-[#F68B620A] primaryBorder  rounded-md">
            <div className="flex items-center space-x-2">
              <span className="primaryColor">
                <MdOutlineCelebration className="primaryColor" size={20} />
              </span>
              <p className="text-base font-bold primaryColor">
                {cart?.promo_code?.promo_code}
              </p>
            </div>
            <p className="text-base font-bold primaryColor">
              {setting?.currency}
              {cart?.promo_code?.discount?.toFixed(
                setting?.decimal_point ? setting?.decimal_point : 0
              )}
            </p>
          </div>
        </div>
      )}

      {/* Pricing Details */}
      <div className="mb-4  ">
        <div className="flex justify-between  mt-3 font-bold text-base">
          <p className="">{t("sub_total")}</p>
          <p>
            {setting?.currency}
            {cart?.cartSubTotal?.toFixed(
              setting?.decimal_point ? setting?.decimal_point : 0
            )}
          </p>
        </div>
        {cart?.promo_code && (
          <div className="flex justify-between  mt-3 font-bold text-base">
            <p className="">{t("promoDiscount")}</p>
            <p className="">
              {setting?.currency}
              {cart?.promo_code?.discount?.toFixed(
                setting?.decimal_point ? setting?.decimal_point : 0
              )}
            </p>
          </div>
        )}
      </div>

      <hr className="mb-4 border-gray-300" />

      <div className="flex flex-wrap justify-between gap-2 items-center mb-5 bg-[#FCEFEA]/70 border border-[#F68B62]/15 px-4 py-3.5 rounded-xl">
        <p className="text-base sm:text-lg font-black text-[#141a1f]">{t("total")}</p>
        <p className="text-lg sm:text-xl font-black text-[#F68B62]">
          {setting?.currency}{" "}
          {cart?.promo_code
            ? cartTotlaWithDiscount?.toFixed(
                setting?.decimal_point ? setting?.decimal_point : 0
              )
            : cart?.cartSubTotal?.toFixed(
                setting?.decimal_point ? setting?.decimal_point : 0
              )}
        </p>
      </div>
              
      <button
        className="w-full py-3 mb-2.5 text-sm font-bold text-white bg-[#F68B62] hover:bg-[#e07750] rounded-full shadow-md shadow-[#F68B62]/20 transition-all cursor-pointer"
        onClick={handleToCheckOut}
      >
        {t("proceed_to_checkout")}
      </button>
      <button
        className="w-full py-2.5 rounded-full text-sm font-bold text-stone-700 hover:text-[#F68B62] border border-stone-200 hover:border-[#F68B62]/40 transition-all cursor-pointer"
        onClick={handleToProducts}
      >
        {t("continue_shopping")}
      </button>
    </div>
  );
};

export default CartCouponCard;
