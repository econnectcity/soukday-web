import { t } from "@/utils/translation";
import { LocalizedLink } from "@/utils/localizedNav";
import React, { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { setCheckoutTotal } from "@/redux/slices/checkoutSlice";
import { useDispatch } from "react-redux";
import { CgInfo } from "react-icons/cg";
import ChargesInfoPopup from "./ChargesInfoPopup";

const OrderSummaryCard = ({
  step,
  checkoutData,
  handlePlaceOrder,
  checkOutError,
  checkOutErrorMsg,
  checkoutLoading,
  handleSummaryAction,
}) => {
  const dispatch = useDispatch();
  const setting = useSelector((state) => state.Setting.setting);
  const user = useSelector((state) => state.User);
  const checkout = useSelector((state) => state.Checkout);
  const cart = useSelector((state) => state.Cart);
  const [activeTooltip, setActiveTooltip] = useState(null);
  const [message, setMessage] = useState("");

  const getButtonLabel = () => {
    return t("place_order") || "Place Order";
  };

  useEffect(() => {
    // Calculate new total amount based on wallet balance usage
    if (checkout?.isWalletChecked) {
      const updatedTotal = Math.max(
        (checkoutData?.total_amount || 0) - (user?.user?.balance || 0),
        0 // Ensure total doesn't go below 0
      );
      dispatch(setCheckoutTotal({ data: updatedTotal }));
    } else {
      dispatch(setCheckoutTotal({ data: checkoutData?.total_amount || 0 }));
      // setCheckoutTotal(checkoutData?.total_amount || 0); // Reset to original total
    }
  }, [
    checkout?.isWalletChecked,
    checkoutData?.total_amount,
    user?.user?.balance,
  ]);

  return (
    <div className="w-full mx-auto cardBorder rounded-xl p-5 md:p-6 bg-white dark:bg-zinc-900 shadow-md shadow-[#F68B62]/10 border border-[#F68B62]/20">
      <div className="flex justify-between items-center mb-2">
        <span className="font-bold ">{t("sub_total")}</span>
        {checkOutError == false ? (
          <span className="font-semibold ">
            {setting?.currency}{" "}
            {checkoutData?.sub_total?.toFixed(
              setting?.decimal_point ? setting?.decimal_point : 0
            )}
          </span>
        ) : (
          <span className="font-semibold ">
            {setting?.currency}{" "}
            {cart?.cartSubTotal?.toFixed(
              setting?.decimal_point ? setting?.decimal_point : 0
            )}
          </span>
        )}
      </div>

      {checkoutData?.additional_charges?.length > 0
        ? checkoutData?.additional_charges?.map((charge, index) => {
            return (
              <div
                className="flex justify-between items-center my-2"
                key={index}
              >
                <span className="flex items-center relative">{charge?.title} <span className="ml-1 subTextColor cursor-pointer" onClick={() => {
                  setMessage(charge?.is_refundable ? t("refundable_message") : t("non_refundable_message"));
                  setActiveTooltip(index);
                }}><CgInfo /></span>
                  {activeTooltip === index && (
                    <ChargesInfoPopup message={message} onClose={() => setActiveTooltip(null)} />
                  )}
                </span>
                <span className="font-semibold">
                  {setting?.currency}
                  {charge?.amount}
                </span>
              </div>
            );
          })
        : null}
      {checkOutError == false && checkout?.orderType == "doorstep" && (
        <div className="flex justify-between items-center mb-2">

          <span className="flex items-center wrap relative"><span className="flex flex-wrap">{t("delivery_charge")}</span>  <span className="ml-1 subTextColor cursor-pointer" onClick={()=>{
            setMessage(
              <div className="flex flex-col gap-2">
                <span className="font-semibold">{t("delivery_charge_details")}</span>
                {checkoutData?.delivery_charge?.sellers_info?.map((seller, i) => (
                  <div key={i} className="flex justify-between items-center text-xs gap-4">
                    <span className="">{seller.seller_name}</span>
                    <span className="font-medium whitespace-nowrap">{setting?.currency} {seller.delivery_charge}</span>
                  </div>
                ))}
                <span className={`text-xs mt-1`}>
                  {checkoutData?.delivery_charge?.is_delivery_charges_refundable == 1 ? t("refundable_message") : t("non_refundable_message")}
                </span>
              </div>
            );
            setActiveTooltip('delivery');
          }}><CgInfo /></span>
            {activeTooltip === 'delivery' && (
              <ChargesInfoPopup message={message} onClose={() => setActiveTooltip(null)} />
            )}
          </span>
          <span className=" flex flex-nowrap">
            <span>{setting?.currency}{" "}</span>
            <span>
            {checkoutData?.delivery_charge?.total_delivery_charge}
            </span>
          </span>
        </div>
      )}
      {checkOutError == false && checkout?.orderType == "doorstep" && Array.isArray(checkoutData?.delivery_charge?.sellers_info) && checkoutData.delivery_charge.sellers_info.length > 0 && (
        <div className="mb-2 pl-2 border-l-2 border-stone-200 space-y-1">
          {checkoutData.delivery_charge.sellers_info.map((s, idx) => (
            <div key={idx} className="flex justify-between items-start gap-2 text-[11px] text-gray-500">
              <div className="min-w-0">
                <div className="font-medium text-gray-700 dark:text-gray-300 truncate">{s.seller_name}</div>
                <div className="text-[10px] text-gray-500">
                  {["easypost", "purolator", "fedex", "ups"].includes(s.shipping_provider) && (s.carrier || s.service)
                    ? `${[s.carrier, s.service].filter(Boolean).join(" - ")}${s.distance ? ` · ${s.distance}` : ""}`
                    : `Livraison locale${s.distance ? ` · ${s.distance}` : ""}`}
                </div>
              </div>
              <span className="font-semibold text-gray-700 dark:text-gray-300 whitespace-nowrap">
                {setting?.currency} {Number(s.delivery_charge || 0).toFixed(2)}
              </span>
            </div>
          ))}
        </div>
      )}

      {checkoutData?.promocode_details && checkOutError == false && (
        <div className="flex justify-between items-center mb-2">
          <a href="#" className="">
            {t("promoDiscount")}
          </a>
          <span className="">
            - {setting?.currency} {checkoutData?.promocode_details?.discount}
          </span>
        </div>
      )}
      {checkout?.isWalletChecked && (
        <div className="flex justify-between items-center mb-2">
          {t("wallet_balance_used")}

          <span className="">
            - {setting?.currency}{" "}
            {checkout?.usedWalletBalance?.toFixed(
              setting?.decimal_point ? setting?.decimal_point : 0
            )}
          </span>
        </div>
      )}
      <hr className="border-gray-300 mb-4" />
      <div className="flex justify-between items-center mb-6 backgroundColor p-3 rounded-sm">
        <span className="text-lg font-bold ">{t("total")}</span>
        {checkOutError == false ? (
          <span className="font-semibold ">
            {setting?.currency}{" "}
            {checkout?.isWalletChecked
              ? (
                  Number(checkoutData?.total_amount) -
                  Number(checkout?.usedWalletBalance)
                ).toFixed(setting?.decimal_point ? setting?.decimal_point : 0)
              : checkoutData?.total_amount?.toFixed(
                  setting?.decimal_point ? setting?.decimal_point : 0
                )}
          </span>
        ) : (
          <span className="font-semibold ">
            {setting?.currency}{" "}
            {cart?.cartSubTotal?.toFixed(
              setting?.decimal_point ? setting?.decimal_point : 0
            )}
          </span>
        )}
      </div>
      {checkOutError ? (
        <div
          id="checkout-delivery-error-banner"
          className="mb-4 rounded-md border border-red-200 bg-red-50 p-3 text-xs text-red-700 leading-relaxed"
          role="alert"
        >
          <p className="font-semibold mb-1">
            {t("delivery_unavailable_title") && t("delivery_unavailable_title") !== "delivery_unavailable_title"
              ? t("delivery_unavailable_title")
              : "Livraison indisponible à cette adresse"}
          </p>
          <p>
            {checkOutErrorMsg ||
              t("sorry_we_are_not_delivering_on_selected_address") ||
              "Un ou plusieurs articles de votre panier ne peuvent pas être livrés à cette adresse."}
          </p>
        </div>
      ) : null}
      <button
        type="button"
        id="order-summary-action-btn"
        className="w-full primaryBackColor text-white font-semibold py-3 rounded-md shadow disabled:iconBackgroundColor disabled:cursor-not-allowed disabled:fontColor flex items-center justify-center gap-2 transition-all hover:opacity-95"
        disabled={checkoutLoading || Boolean(checkOutError)}
        onClick={handleSummaryAction || handlePlaceOrder}
      >
        {checkoutLoading ? (
          <>
            <span className="inline-block animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></span>
            <span>{t("placing_order") || "Placing Order..."}</span>
          </>
        ) : (
          <span>{getButtonLabel()}</span>
        )}
      </button>
      <div className="text-center rounded w-full hover:primaryBackColor hover:text-white p-2 mt-2">
        <LocalizedLink href="/panier/" className=" underline font-medium  w-full ">
          {t("backToCart")}
        </LocalizedLink>
      </div>
      {/* Global popup removed since we render tooltips inline */}
    </div>

  );
};

export default OrderSummaryCard;
