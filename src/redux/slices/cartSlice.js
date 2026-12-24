// import { ActionTypes } from "../action-type";
import { createSlice } from "@reduxjs/toolkit";

const initialState = {
  status: "loading",
  cart: null,
  checkout: null,
  promo_code: null,
  is_wallet_checked: 0,
  same_seller_flag: 0,
  cartProducts: [],
  cartSubTotal: 0,
  guestCart: [],
  isGuest: true,
  guestCartTotal: 0,
  self_pickup_mode: 0,
  doorstep_delivery_mode: 1,
};

export const cartReducer = createSlice({
  name: "cart",
  initialState,
  reducers: {
    setCart: (state, action) => {
      state.status = "fulfill";
      state.cart = action.payload.data;
    },
    setCartCheckout: (state, action) => {
      state.status = "fulfill";
      state.checkout = action.payload.data;
    },
    setCartPromo: (state, action) => {
      state.status = "fulfill";
      state.promo_code = action.payload.data;
    },
    clearCartPromo: (state) => {
      // state.cart.promo_code = [];
      state.promo_code = null;
    },
    setWallet: (state, action) => {
      state.status = "fulfill";
      state.is_wallet_checked = action.payload.data;
    },
    setSellerFlag: (state, action) => {
      state.status = "fulfill";
      state.same_seller_flag = action.payload.data;
    },
    setCartProducts: (state, action) => {
      state.cartProducts = action.payload.data;
    },
    setCartSubTotal: (state, action) => {
      state.cartSubTotal = action.payload.data;
    },
    setIsGuest: (state, action) => {
      state.isGuest = action.payload.data;
    },
    addtoGuestCart: (state, action) => {
      const incoming = action.payload?.data;
      if (Array.isArray(incoming) && incoming.length > 1) {
        const keyOf = (item) =>
          String(item?.seller_id || item?.sellerId || item?.storeName || item?.store_name || "")
            .trim()
            .toLowerCase();
        const firstKey = keyOf(incoming[0]);
        const allSame =
          !firstKey ||
          incoming.every((item) => {
            const k = keyOf(item);
            return !k || k === firstKey;
          });
        if (!allSame) {
          return; // Restrict guest cart to a single store (by seller_id or storeName)
        }
      }
      state.guestCart = incoming;
    },
    setGuestCartTotal: (state, action) => {
      state.guestCartTotal = action.payload.data;
    },
    addGuestCartTotal: (state, action) => {
      state.guestCartTotal += action.payload.data;
    },
    subGuestCartTotal: (state, action) => {
      state.guestCartTotal -= action.payload.data;
    },
    setSelfPickupMode: (state, action) => {
      state.self_pickup_mode = action.payload.data;
    },
    setDoorStepDeliveryMode: (state, action) => {
      state.doorstep_delivery_mode = action.payload.data;
    },
  },
});

export const {
  setCart,
  setCartCheckout,
  setCartPromo,
  clearCartPromo,
  setWallet,
  setSellerFlag,
  setCartProducts,
  setCartSubTotal,
  setIsGuest,
  addtoGuestCart,
  setTotalCartValue,
  setGuestCartTotal,
  addGuestCartTotal,
  subGuestCartTotal,
  setSelfPickupMode,
  setDoorStepDeliveryMode,
} = cartReducer.actions;
export default cartReducer.reducer;
