"use client";
import react, { useEffect, useRef, useState } from "react";
import { Dialog, DialogContent, DialogHeader } from "@/components/ui/dialog";
import Image from "next/image";
import { t } from "@/utils/translation";
import PhoneInput from "react-phone-input-2";
import "react-phone-input-2/lib/style.css";
import GoogleLogo from "@/assets/googleLogin.svg";
import OtpInput from "react-otp-input";
import { useDispatch, useSelector } from "react-redux";
import {
  addtoGuestCart,
  setCart,
  setCartProducts,
  setCartSubTotal,
  setDoorStepDeliveryMode,
  setGuestCartTotal,
  setIsGuest,
  setSelfPickupMode,
} from "@/redux/slices/cartSlice";
import {
  setAuthId,
  setAuthType,
  setCurrentUser,
} from "@/redux/slices/userSlice";
import { FaRegEye, FaRegEyeSlash, FaRegEnvelope, FaLock } from "react-icons/fa";
import { FiPhone, FiArrowLeft } from "react-icons/fi";
import { toast } from "react-toastify";
import {
  signInWithPhoneNumber,
  GoogleAuthProvider,
  signInWithPopup,
  RecaptchaVerifier,
} from "firebase/auth";
import { app, auth, getFirebaseAuthErrorMessage } from "@/utils/firebase";
import * as api from "@/api/apiRoutes";
import { setTokenThunk } from "@/redux/thunk/loginthunk";
import NewUserModal from "../newusermodal/NewUserModal";
import { RiCloseFill } from "react-icons/ri";
import Register from "../register/Register";
import { setSetting } from "@/redux/slices/settingSlice";
import ForgetPasswordModal from "../forgetpasswordmodal/ForgetPasswordModal";
import { LocalizedLink } from "@/utils/localizedNav";

export function Login({ showLogin, setShowLogin, setMobileActiveKey, initialRegister = false }) {
  const city = useSelector((state) => state.City.city);
  const cart = useSelector((state) => state.Cart);
  const setting = useSelector((state) => state.Setting.setting);
  const language = useSelector((state) => state.Language.selectedLanguage);
  const fcmToken = useSelector((state) => state.User?.fcm_token);
  const dispatch = useDispatch();
  const inputRef = useRef(null);

  const defaultCountry = setting?.nation_code?.toLowerCase() || process.env.NEXT_PUBLIC_DEFAULT_COUNTRY_CODE;

  const [userName, setUserName] = useState("");
  const [showNewUser, setShowNewUser] = useState(false);
  const [isOTP, setIsOTP] = useState(false);
  const [phoneNumber, setPhoneNumber] = useState(null);
  const [otp, setOtp] = useState(null);
  const [email, setEmail] = useState("");
  const [countryCode, setCountryCode] = useState(null);
  const [inputValue, setInputValue] = useState(null);
  const [inputType, setInputType] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState("");
  const [phoneNumberWithoutCountryCode, setPhoneNumberWithoutCountryCode] =
    useState("");
  const [Uid, setUid] = useState("");
  const [loading, setLoading] = useState(false);
  const [timer, setTimer] = useState(90);
  const [otpDisabled, setOtpDisabled] = useState(true);
  const [error, setError] = useState("");
  const [userAuthType, setUserAuthType] = useState("");
  const [showRegister, setShowRegister] = useState(initialRegister || false);
  const [showForgetPassword, setShowForgetPassword] = useState(false);
  const [phonePassword, setPhonePassword] = useState("");
  const [forgotPasswordType, setForgotPasswordType] = useState("");
  const [isErrorMessage, setIsErrorMessage] = useState(false);

  useEffect(() => {
    if (initialRegister) {
      setShowRegister(true);
    }
  }, [initialRegister]);

  useEffect(() => {
    if (inputRef.current) {
      inputRef.current.focus();
    }
  }, [inputType]);

  useEffect(() => {
    const dialCode = setting?.country_code || process.env.NEXT_PUBLIC_COUNTRY_DIAL_CODE;
    setCountryCode(dialCode);
  }, []);

  useEffect(() => {
    if (showLogin === true && showRegister === false) {
      if (process.env.NEXT_PUBLIC_DEMO_MODE == "true") {
        setInputType("number");
        dispatch(setAuthType({ data: "number" }));
        setPhoneNumber(`+15145550199`);
        const dialCode = setting?.country_code || process.env.NEXT_PUBLIC_COUNTRY_DIAL_CODE;
        setCountryCode(dialCode);
        setPhoneNumberWithoutCountryCode("5145550199");
        if (inputType != "email") {
          setOtp("123456");
        }
      }
    }
    if (setting?.email_login == 1) {
      setInputType("email");
    } else if (setting?.phone_login == 1) {
      setInputType("number");
    }
  }, [showLogin]);

  useEffect(() => {
    let interval;
    if (timer > 0) {
      interval = setInterval(() => {
        setTimer((prevTimer) => prevTimer - 1);
      }, 1000);
    } else if (timer === 0) {
      setOtpDisabled(false);
    }

    return () => clearInterval(interval);
  }, [timer]);

  const formatTime = (time) => {
    const minutes = Math.floor(time / 60);
    const seconds = time % 60;
    return `${minutes.toString().padStart(2, "0")}:${seconds
      .toString()
      .padStart(2, "0")}`;
  };

  useEffect(() => {
    if (showLogin) {
      generateRecaptcha();
    }
    return () => {
      recaptchaClear();
    };
  }, [showLogin]);

  const recaptchaClear = async () => {
    const recaptchaContainer = document.getElementById("recaptcha-container");
    if (window.recaptchaVerifier) {
      try {
        window.recaptchaVerifier.clear();
        window.recaptchaVerifier = undefined;
      } catch (error) {
        console.error("Error clearing ReCAPTCHA verifier:", error);
      }
    }
    if (recaptchaContainer) {
      recaptchaContainer.innerHTML = "";
      console.log("ReCAPTCHA container cleared");
    }
  };

  const generateRecaptcha = async () => {
    await recaptchaClear();
    const recaptchaContainer = document.getElementById("recaptcha-container");
    if (!recaptchaContainer) {
      console.error("Container element 'recaptcha-container' not found.");
      return null;
    }
    try {
      window.recaptchaVerifier = new RecaptchaVerifier(
        auth,
        recaptchaContainer,
        {
          size: "invisible",
        },
      );
      return window.recaptchaVerifier;
    } catch (error) {
      console.error("Error initializing RecaptchaVerifier:", error.message);
      return null;
    }
  };

  const handleShowRegister = (type) => {
    setShowRegister(true);
    setInputType(type);

    setError("");
  };

  const handleEmailChange = (value, data) => {
    setInputType("email");
    setEmail(value);
    setOtp("");
    setPhoneNumber("");
    setCountryCode("");
  };

  const handlePhoneNoChange = (value, data) => {
    setInputValue(value);
    setInputType("number");
    dispatch(setAuthType({ data: "phone" }));
    const dialCode = data?.dialCode || "";
    const phoneWithoutDialCode = value.startsWith(dialCode)
      ? value.slice(dialCode.length)
      : value;
    setPhoneNumber(`+${value}`);
    setPhoneNumberWithoutCountryCode(phoneWithoutDialCode);
    setCountryCode(dialCode);
    setOtp("");
  };
  const handleSendOTP = async (e) => {
    setLoading(true);
    setOtpDisabled(true);
    e.preventDefault();
    if (
      phoneNumber?.length < countryCode.length ||
      phoneNumber?.slice(1) === countryCode
    ) {
      setError(t("please_enter_phone_number"));
      setLoading(false);
    } else {
      const phoneNumberWithoutSpaces = `${phoneNumber}`.replace(/\s+/g, "");
      if (setting?.firebase_authentication == 1) {
        try {
          const confirmationResult = await signInWithPhoneNumber(
            auth,
            phoneNumberWithoutSpaces,
            window.recaptchaVerifier,
          );
          window.confirmationResult = confirmationResult;
          setTimer(90);
          setIsOTP(true);
          setLoading(false);
        } catch (error) {
          console.log("error", error);
          setPhoneNumber();
          setError(getFirebaseAuthErrorMessage(error));
          setLoading(false);
          setIsOTP(false);
        }
      } else if (setting?.custom_sms_gateway_otp_based == 1) {
        try {
          const res = await api.sendSms({
            mobile: phoneNumberWithoutSpaces,
          });
          if (res?.status == 1) {
            setTimer(90);
            setIsOTP(true);
            setLoading(false);
          } else {
            setError(t("custom_send_sms_error_message"));
            setLoading(false);
          }
        } catch (error) {
          setPhoneNumber();
          setError(t("custom_send_sms_error_message"));
          setLoading(false);
        }
      } else {
        toast.error(t("Something went wrong"));
        setLoading(false);
      }
    }
  };

  const handleOtpVerification = async (e) => {
    e.preventDefault();
    if (otp == "") {
      toast.error(t("otp_required"));
      return;
    }
    if (setting?.firebase_authentication == 1) {
      setLoading(true);
      try {
        const user = await window.confirmationResult.confirm(otp);
        dispatch(setAuthId({ data: user.user.id }));
        setUid(user.user.id);
        const loginResponse = await loginApiCall(
          user.user,
          phoneNumberWithoutCountryCode,
          fcmToken,
          "phone",
          `+${countryCode}`,
        );
        setLoading(false);
      } catch (error) {
        setLoading(false);
        toast.error(t("invalid_otp"));
      }
    } else if (setting?.custom_sms_gateway_otp_based == 1) {
      const mobileNo = phoneNumber?.split(" ")?.[1];
      try {
        const response = await api.verifyOTP({
          mobile: phoneNumberWithoutCountryCode,
          country_code: `+${countryCode}`,
          otp: otp,
        });
        if (
          response?.status == 1 &&
          response?.message == "otp_valid_but_user_invalid"
        ) {
          setShowNewUser(true);
          setShowLogin(false);
          setIsOTP(false);
          dispatch(setAuthType({ data: "phone" }));
          setPhoneNumber(mobileNo);
          setUserName("");
          setEmail("");
        } else if (response?.status == 1) {
          const tokenSet = await dispatch(
            setTokenThunk(response?.data?.access_token),
          );
          await getCurrentUser();
          dispatch(setAuthType({ data: "phone" }));
          if (response?.data?.user?.status == 1) {
            dispatch(setIsGuest({ data: false }));
          }
          await handleFetchSetting();
          if (
            cart?.isGuest === true &&
            cart?.guestCart?.length !== 0 &&
            response?.data?.user?.status == 1
          ) {
            await addToBulkCart(response?.data.access_token);
          }
          await fetchCart();
          setError("");
          setOtp("");
          setPhoneNumber("");
          setLoading(false);
          setIsOTP(false);
          setShowLogin(false);
        } else {
          toast.error();
        }
      } catch (error) {
        console.log("error", error);
      }
    }
  };

  const handleFetchSetting = async () => {
    try {
      const res = await api.getSetting();
      const parsedSetting = JSON.parse(atob(res.data));
      dispatch(setSetting({ data: parsedSetting }));
    } catch (error) {
      console.log("error", error);
    }
  };

  const getProductData = (cartData) => {
    const cartProducts = cartData?.cart?.map((product) => {
      return {
        product_id: product?.product_id,
        product_variant_id: product?.product_variant_id,
        qty: product?.qty,
      };
    });
    return cartProducts;
  };

  const fetchCart = async () => {
    const latitude = city?.latitude || setting?.default_city?.latitude;
    const longitude = city?.longitude || setting?.default_city?.longitude;
    try {
      const response = await api.getCart({
        latitude: latitude,
        longitude: longitude,
      });
      if (response.status === 1) {
        dispatch(setCart({ data: response.data }));
        dispatch(setSelfPickupMode({ data: response?.data?.self_pickup_mode }));
        dispatch(
          setDoorStepDeliveryMode({
            data: response?.data?.doorstep_delivery_mode,
          }),
        );
        const productsData = getProductData(response.data);
        dispatch(setCartProducts({ data: productsData }));
        dispatch(setCartSubTotal({ data: response?.data?.sub_total }));
      } else {
        dispatch(setCart({ data: null }));
      }
    } catch (error) {
      console.log("error", error);
    }
  };

  const loginApiCall = async (user, id, fcm, type, country_code) => {
    setLoading(true);
    try {
      dispatch(setAuthId({ data: Uid, type }));
      const isPhoneAuthPassword =
        setting?.phone_auth_password == 1 ? true : false;
      const res = await api.login({
        id: id,
        fcm,
        type,
        phoneAuthType: isPhoneAuthPassword,
        password: phonePassword,
        country_code: country_code,
      });
      if (res.status === 1) {
        if (res?.status == 1 && res?.message == "user_deactivated") {
          toast.error(t("user_deactivated"));
          setLoading(false);
          setShowLogin(false);
          return;
        } else {
          const tokenSet = await dispatch(
            setTokenThunk(res?.data?.access_token),
          );
          await getCurrentUser();
          dispatch(setAuthType({ data: type }));
          if (res?.data?.user?.status == 1) {
            dispatch(setIsGuest({ data: false }));
          }
          await handleFetchSetting();
          if (
            cart?.isGuest === true &&
            cart?.guestCart?.length !== 0 &&
            res?.data?.user?.status == 1
          ) {
            await addToBulkCart(res?.data.access_token);
          }
          await fetchCart();
          setError("");
          setOtp("");
          setPhoneNumber("");
          setLoading(false);
          setIsOTP(false);
          setShowLogin(false);
          setShowRegister(false);
        }
      } else if (res.message == "user_exist_with_email") {
        toast.error(t("user_exist_with_email"));
        setLoading(false);
      } else if (res.message == "user_exist_password_blank") {
        setIsErrorMessage(t("forget_password_note"));
        handleShowForgotPassword("phone");
        setLoading(false);
      } else if (res.message == "invalid_password") {
        setError(t("password_not_valid"));
        setPhonePassword("");
        setLoading(false);
      } else if (
        res.message == "user_not_exist" &&
        isPhoneAuthPassword == true
      ) {
        setError(t("user_not_exist"));
        setLoading(false);
      } else if (res?.message == "user_exist_with_google") {
        setError(t("user_exist_with_google"));
        setLoading(false);
      } else {
        setUserAuthType(type);
        setEmail(user?.providerData?.[0]?.email);
        setUserName(user?.providerData?.[0]?.displayName);
        setPhoneNumber(user?.providerData?.[0]?.phoneNumber);
        setShowNewUser(true);
        setShowLogin(false);
        setLoading(false);
      }
    } catch (error) {
      console.error("error", error);
      setLoading(false);
    }
  };

  const getCurrentUser = async () => {
    try {
      const response = await api.getUser();
      dispatch(setCurrentUser({ data: response.user }));
      toast.success(t('login_success'));
    } catch (error) {
      console.log("error", error);
    }
  };

  const handlePasswordShow = () => {
    setShowPassword(!showPassword);
  };

  const handleShowForgotPassword = (type) => {
    setPhonePassword("");
    // setShowLogin(false);
    setForgotPasswordType(type);
    setShowForgetPassword(true);
  };

  const handleHideLogin = async () => {
    await recaptchaClear();
    setIsOTP(false);
    setShowLogin(false);
    setError("");
    setInputValue("");
    setInputType("");
    setLoading(false);
    if (setMobileActiveKey) {
      setMobileActiveKey(1);
    }
    setEmail("");
    setPassword("");
  };

  const handleGoogleLogin = async () => {
    try {
      const provider = new GoogleAuthProvider();
      const result = await signInWithPopup(auth, provider);
      const credentials = GoogleAuthProvider.credentialFromResult(result);
      const user = result?.user;
      dispatch(setAuthType({ data: "google" }));
      const response = await loginApiCall(
        user,
        user?.providerData[0].email,
        fcmToken,
        "google",
        null
      );
    } catch (error) {
      if (error?.message?.includes("auth/popup-closed-by-user")) {
        toast.error(t("popup_closed_by_user"));
      }
    }
  };

  const handleEmailLogin = async (e) => {
    setLoading(true);

    if (e != undefined) {
      e.preventDefault();
    }
    if (!email || !password) {
      setError(t("email_password_mandatory"));
      setLoading(false);
      return;
    }
    try {
      const res = await api.login({
        id: email,
        type: "email",
        password: password,
        fcm: fcmToken,
      });
      if (res.status === 1) {
        if (res?.status == 1 && res?.message == "user_deactivated") {
          toast.error(t("user_deactivated"));
          setLoading(false);
          setShowLogin(false);
          return;
        } else {
          const tokenSet = await dispatch(
            setTokenThunk(res?.data?.access_token),
          );
          await getCurrentUser();
          dispatch(setAuthType({ data: "email" }));
          if (res?.data?.user?.status == 1) {
            dispatch(setIsGuest({ data: false }));
          }
          await handleFetchSetting();
          if (
            cart?.isGuest === true &&
            cart?.guestCart?.length !== 0 &&
            res?.data?.user?.status == 1
          ) {
            await addToBulkCart(res?.data.access_token);
          }
          await fetchCart();
          setError("");
          setOtp("");
          setPhoneNumber("");
          setLoading(false);
          setIsOTP(false);
          setShowRegister(false);
          setShowLogin(false);
        }
      } else {
        setLoading(false);
        if (res.message == "email_not_verified") {
          setIsOTP(true);
          toast.error(t("email_not_verified"));
          setOtp("");
        } else if (res.message == "user_does_not_exist") {
          setError(t("user_does_not_exist"));
          // setInputValue("")
          setPassword("");
        } else if (res.message == "user_exist_with_email") {
          toast.error(t("user_exist_with_email"));
        } else if (res.message == "user_exist_with_google") {
          toast.error(t("user_exist_with_google"));
          setError(t("user_exist_with_google"));
          setPassword("");
        } else {
          setError(t("password_not_valid"));
          // setInputValue("")
          setPassword("");
        }
      }
    } catch (error) {
      console.log("error", error);
    }
  };

  const handleEmailVerify = async (e) => {
    e.preventDefault();
    try {
      const res = await api.verifyEmail({ email: email, code: otp });
      if (res.status == 1) {
        const tokenSet = await dispatch(setTokenThunk(res?.data?.access_token));
        await getCurrentUser();
        dispatch(setAuthType({ data: "email" }));
        if (res?.data?.user?.status == 1) {
          dispatch(setIsGuest({ data: false }));
        }
        await handleFetchSetting();
        if (
          cart?.isGuest === true &&
          cart?.guestCart?.length !== 0 &&
          res?.data?.user?.status == 1
        ) {
          await addToBulkCart(res?.data?.access_token);
        }
        await fetchCart();
        // props.setShow(false)
        setIsOTP(false);
        setShowLogin(false);
      } else {
        setError(res.message);
        toast.error(res.message);
      }
    } catch (error) {
      console.log("error", error);
    }
  };

  const addToBulkCart = async () => {
    try {
      const variantIds = cart?.guestCart?.map((p) => p.product_variant_id);
      const quantities = cart?.guestCart?.map((p) => p.qty);
      const response = await api.addToBulkCart({
        variant_ids: variantIds.join(","),
        quantities: quantities.join(","),
      });
      if (response.status == 1) {
        dispatch(setGuestCartTotal({ data: 0 }));
        dispatch(addtoGuestCart({ data: [] }));
        dispatch(setCartSubTotal({ data: response.sub_total }));
      } else {
        console.log("Error while adding bulk products");
      }
    } catch (error) {
      console.log("Error", error);
    }
  };

  const handlePhoneLogin = async (e) => {
    e.preventDefault();
    if (setting?.phone_auth_password == 1) {
      if (
        phoneNumber?.length < countryCode.length ||
        phoneNumber?.slice(1) === countryCode
      ) {
        setError(t("please_enter_phone_number"));
        setLoading(false);
        return;
      } else if (!phonePassword) {
        setError(t("please_enter_password"));
        return;
      } else {
        loginApiCall(
          null,
          phoneNumberWithoutCountryCode,
          fcmToken,
          "phone",
          `+${countryCode}`,
        );
      }
    } else {
      handleSendOTP(e);
    }
  };

  const isEmailFormReady = Boolean(email?.trim() && password);
  const isPhoneFormReady = Boolean(
    phoneNumber &&
      phoneNumber.replace(/\s+/g, "").length > (countryCode?.length || 0) + 1 &&
      (setting?.phone_auth_password == 1 ? Boolean(phonePassword) : true)
  );
  const isFrench = (language?.code || language?.short_code || "fr")
    .toString()
    .toLowerCase()
    .startsWith("fr");

  const renderPhoneInput = () => (
    <>
      {error ? (
        <p className="text-center text-xs text-red-500 my-2 font-semibold">
          {error}
        </p>
      ) : null}
      <form onSubmit={handlePhoneLogin} className="space-y-3.5">
        <div className="flex flex-col gap-3.5">
          <div className="soukday-phone-pill w-full rounded-xl focus-within:ring-2 focus-within:ring-[#F28B5F]/40">
            <PhoneInput
              inputStyle={{
                direction: language?.type,
                width: "100%",
                backgroundColor: "#F1F3F5",
                border: "none",
                height: "48px",
                fontSize: "15px",
                boxShadow: "none",
                borderRadius: "12px",
                color: "#111827",
              }}
              buttonStyle={{
                backgroundColor: "transparent",
                border: "none",
                borderRadius: "12px 0 0 12px",
                paddingLeft: "6px",
              }}
              containerClass="!w-full"
              inputClass="!w-full !bg-[#F1F3F5] !border-0 !shadow-none !rounded-xl"
              buttonClass="!bg-transparent !border-0"
              country={defaultCountry}
              value={phoneNumber}
              onChange={(phone, data) => handlePhoneNoChange(phone, data)}
              onCountryChange={(code) => setCountryCode(code)}
              inputProps={{
                name: "phone",
                required: true,
                autoFocus: true,
              }}
            />
          </div>
          {setting?.phone_auth_password == 1 && (
            <div className="flex flex-col">
              <div className="relative flex items-center bg-[#F1F3F5] rounded-xl h-12 px-4 focus-within:ring-2 focus-within:ring-[#F28B5F]/40">
                <FaLock className="text-[#6B7280] mr-3 shrink-0" size={14} />
                <input
                  type={showPassword ? "text" : "password"}
                  value={phonePassword}
                  onChange={(e) => setPhonePassword(e.target.value)}
                  className="bg-transparent border-0 outline-none w-full text-[15px] text-[#111827] placeholder-[#6B7280]"
                  placeholder={isFrench ? "Mot de passe" : t("passwordMessage")}
                />
                <button
                  type="button"
                  className="text-[#6B7280] hover:text-[#111827] ml-2"
                  onClick={handlePasswordShow}
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? <FaRegEyeSlash size={16} /> : <FaRegEye size={16} />}
                </button>
              </div>
              <div className="text-sm font-medium mt-2 text-right">
                <button
                  type="button"
                  className="text-[#4B5563] hover:text-[#EE7E52] transition-colors"
                  onClick={() => handleShowForgotPassword("phone")}
                >
                  {isFrench ? "Mot de passe oublié ?" : t("forget_password_?")}
                </button>
              </div>
            </div>
          )}
        </div>
        <button
          disabled={loading}
          type="submit"
          className={`w-full h-12 px-4 text-white rounded-xl text-[16px] font-semibold transition-colors mt-2 ${
            isPhoneFormReady
              ? "bg-[#EE7E52] hover:bg-[#E06D40]"
              : "bg-[#F5C5B2] hover:bg-[#EE7E52]"
          } disabled:opacity-60`}
        >
          {loading
            ? t("loading")
            : isFrench
              ? "Continuer"
              : t("continue")}
        </button>
        {setting?.phone_auth_password == 1 && (
          <p className="pt-2 text-sm text-center text-[#111827]">
            {isFrench ? "Pas encore de compte ? " : `${t("registerMsg")} `}
            <button
              type="button"
              onClick={() => handleShowRegister("number")}
              className="text-[#EE7E52] font-semibold underline hover:text-[#E06D40] cursor-pointer"
            >
              {isFrench ? "Créez-en un" : t("registerNow")}
            </button>
          </p>
        )}
      </form>
    </>
  );

  const renderEmailInput = () => (
    <>
      {error ? (
        <p className="text-center text-xs text-red-500 my-2 font-semibold">
          {error}
        </p>
      ) : null}

      <form className="space-y-3.5" onSubmit={handleEmailLogin}>
        <div className="relative flex items-center bg-[#F1F3F5] rounded-xl h-12 px-4 focus-within:ring-2 focus-within:ring-[#F28B5F]/40">
          <FaRegEnvelope className="text-[#6B7280] mr-3 shrink-0" size={16} />
          <input
            type="email"
            value={email}
            onChange={(e) => handleEmailChange(e.target.value, {})}
            className="bg-transparent border-0 outline-none w-full text-[15px] text-[#111827] placeholder-[#6B7280]"
            placeholder={isFrench ? "Courriel" : t("email_placeholder")}
            ref={inputRef}
          />
        </div>
        <div>
          <div className="relative flex items-center bg-[#F1F3F5] rounded-xl h-12 px-4 focus-within:ring-2 focus-within:ring-[#F28B5F]/40">
            <FaLock className="text-[#6B7280] mr-3 shrink-0" size={14} />
            <input
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="bg-transparent border-0 outline-none w-full text-[15px] text-[#111827] placeholder-[#6B7280]"
              placeholder={isFrench ? "Mot de passe" : t("passwordMessage")}
            />
            <button
              type="button"
              className="text-[#6B7280] hover:text-[#111827] ml-2"
              onClick={handlePasswordShow}
              aria-label="Toggle password visibility"
            >
              {showPassword ? <FaRegEyeSlash size={16} /> : <FaRegEye size={16} />}
            </button>
          </div>
          <div className="text-sm font-medium mt-2 text-right">
            <button
              type="button"
              className="text-[#4B5563] hover:text-[#EE7E52] transition-colors"
              onClick={() => handleShowForgotPassword("email")}
            >
              {isFrench ? "Mot de passe oublié ?" : t("forget_password_?")}
            </button>
          </div>
        </div>
        <button
          disabled={loading}
          type="submit"
          className={`w-full h-12 px-4 text-white rounded-xl text-[16px] font-semibold transition-colors mt-1 ${
            isEmailFormReady
              ? "bg-[#EE7E52] hover:bg-[#E06D40]"
              : "bg-[#F5C5B2] hover:bg-[#EE7E52]"
          } disabled:opacity-60`}
        >
          {loading
            ? t("loading")
            : isFrench
              ? "Continuer"
              : t("continue")}
        </button>
        <p className="pt-2 text-sm text-center text-[#111827]">
          {isFrench ? "Pas encore de compte ? " : `${t("registerMsg")} `}
          <button
            type="button"
            onClick={() => handleShowRegister("email")}
            className="text-[#EE7E52] font-semibold underline hover:text-[#E06D40] cursor-pointer"
          >
            {isFrench ? "Créez-en un" : t("registerNow")}
          </button>
        </p>
      </form>
    </>
  );

  return (
    <>
      <Dialog 
        open={showLogin && !showRegister}
        onOpenChange={(open) => {
          if (!open) {
            handleHideLogin();
          }
        }}
      >
        <DialogContent className="overflow-y-auto overflow-x-hidden max-w-[440px] rounded-3xl p-6 sm:p-7 bg-white border-0 shadow-2xl">
          <DialogHeader className="flex flex-row items-center justify-between space-y-0 pb-1">
            <button
              type="button"
              onClick={() => handleHideLogin()}
              aria-label="Close"
              className="h-10 w-10 rounded-full bg-[#F3F4F6] hover:bg-[#E5E7EB] flex items-center justify-center text-[#111827] transition-colors cursor-pointer"
            >
              <FiArrowLeft size={20} />
            </button>
          </DialogHeader>
          <div className="">
            <div className="mt-3 mb-5">
              {isOTP ? (
                <>
                  <div className="flex flex-col">
                    <h5 className="text-[26px] font-bold text-[#111827]">
                      {t("enter_verification_code")}
                    </h5>
                    <span className="flex flex-col text-start text-sm text-[#6B7280] mt-1">
                      {t("otp_send_message")}
                      <span className="font-semibold text-[#111827] py-1.5">
                        {inputType == "email"
                          ? `${t("email")}: ${email}`
                          : `${t("phone")}: ${phoneNumber}`}
                      </span>
                    </span>
                  </div>
                </>
              ) : (
                <div className="flex flex-col">
                  <h5 className="text-[32px] font-bold text-[#111827] leading-tight">
                    {isFrench ? "Bonjour" : "Hello"}
                  </h5>
                  {(setting?.email_login == 1 || setting?.phone_login == 1) && (
                    <span className="text-[#6B7280] text-[14px] mt-1.5">
                      {inputType == "number"
                        ? isFrench
                          ? "Veuillez saisir votre numéro de téléphone pour vous connecter."
                          : "Please enter your phone number to sign in."
                        : isFrench
                          ? "Veuillez saisir votre courriel pour vous connecter."
                          : "Please enter your email to sign in."}
                    </span>
                  )}
                </div>
              )}
            </div>
            <div>
              {isOTP ? (
                <form
                  onSubmit={
                    inputType == "email"
                      ? handleEmailVerify
                      : handleOtpVerification
                  }
                >
                  <div className="overflow-auto p-0 flex items-center justify-center flex-col ">
                    {error ? (
                      <p className="text-center text-xs text-red-500">
                        {error}
                      </p>
                    ) : null}
                    <OtpInput
                      className="mx-auto items-center flex flex-wrap justify-center p-0"
                      value={otp}
                      onChange={setOtp}
                      numInputs={6}
                      inputType="number"
                      renderInput={(props) => (
                        <input
                          {...props}
                          className="border border-gray-200 bg-[#F1F3F5] mx-1 md:mx-1.5 rounded-xl text-center p-2 w-10 md:w-[54px] h-12 mt-4 focus:outline-none focus:ring-2 focus:ring-[#EE7E52]/40"
                          style={{
                            fontSize: "16px",
                          }}
                        />
                      )}
                    />
                  </div>
                  <div className="mt-6 flex justify-center">
                    <button
                      className="w-full h-12 bg-[#EE7E52] hover:bg-[#E06D40] text-white text-[16px] font-semibold rounded-xl transition-colors"
                      type="submit"
                    >
                      {loading == true ? t("loading") : t("login")}
                    </button>
                  </div>
                  {inputType == "number" && (
                    <div className="mt-3 text-center">
                      <button
                        type="button"
                        className="text-sm font-medium text-[#EE7E52] hover:underline disabled:text-[#6B7280]"
                        onClick={handleSendOTP}
                        disabled={otpDisabled}
                      >
                        {timer === 0 ? (
                          isFrench ? "Renvoyer le code" : "Resend OTP"
                        ) : (
                          <>
                            {t("resetOtpIn")}{" "}
                            <strong> {formatTime(timer)} </strong>
                          </>
                        )}
                      </button>
                    </div>
                  )}
                </form>
              ) : (
                <>
                  {/* Segmented Pill Toggle: Courriel / Téléphone */}
                  {setting?.email_login == 1 && setting?.phone_login == 1 && (
                    <div className="bg-[#F1F3F5] p-1 rounded-xl grid grid-cols-2 gap-1 mb-5">
                      <button
                        type="button"
                        onClick={() => {
                          setError("");
                          setInputType("email");
                          setOtp(null);
                        }}
                        className={`h-10 rounded-lg text-[14px] font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                          inputType !== "number"
                            ? "bg-[#EE7E52] text-white shadow-sm"
                            : "text-[#4B5563] hover:text-[#111827]"
                        }`}
                      >
                        <FaRegEnvelope size={14} />
                        <span>{isFrench ? "Courriel" : "Email"}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setError("");
                          setInputType("number");
                          setEmail("");
                          setPassword("");
                        }}
                        className={`h-10 rounded-lg text-[14px] font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                          inputType === "number"
                            ? "bg-[#EE7E52] text-white shadow-sm"
                            : "text-[#4B5563] hover:text-[#111827]"
                        }`}
                      >
                        <FiPhone size={14} />
                        <span>{isFrench ? "Téléphone" : "Phone"}</span>
                      </button>
                    </div>
                  )}

                  <div className="my-2 flex flex-col gap-2">
                    {setting?.email_login == 1 && setting?.phone_login == 1 ? (
                      inputType == "number" ? (
                        renderPhoneInput()
                      ) : (
                        renderEmailInput()
                      )
                    ) : setting?.phone_login == 1 ? (
                      renderPhoneInput()
                    ) : setting?.email_login == 1 ? (
                      renderEmailInput()
                    ) : null}
                  </div>

                  {setting?.google_login == 1 &&
                    (setting?.email_login == 1 || setting?.phone_login == 1) && (
                      <div className="flex items-center my-5 gap-3">
                        <hr className="flex-grow border-t border-gray-200" />
                        <span className="text-[#4B5563] text-sm font-medium whitespace-nowrap">
                          {isFrench ? "Se connecter avec" : "Or sign in with"}
                        </span>
                        <hr className="flex-grow border-t border-gray-200" />
                      </div>
                    )}

                  {setting?.google_login == 1 && (
                    <div className="my-2">
                      <button
                        type="button"
                        onClick={handleGoogleLogin}
                        className="w-full h-11 border border-gray-200 bg-white hover:bg-gray-50 px-4 rounded-xl gap-2.5 flex items-center justify-center text-[15px] font-medium text-[#111827] transition-colors shadow-sm"
                      >
                        <Image
                          src={GoogleLogo}
                          alt="Google logo"
                          height={20}
                          width={20}
                          className="h-[20px] w-[20px] object-contain"
                        />
                        <span>Google</span>
                      </button>
                    </div>
                  )}

                  <div className="mt-5 text-center">
                    <button
                      type="button"
                      onClick={() => handleHideLogin()}
                      className="text-[#EE7E52] hover:text-[#E06D40] text-[15px] font-medium cursor-pointer"
                    >
                      {isFrench ? "Ignorer pour l'instant" : "Skip for now"}
                    </button>
                  </div>

                  <div className="pt-5 pb-1 flex items-center justify-center">
                    <p className="text-center text-xs leading-5 text-[#6B7280] max-w-[340px]">
                      {isFrench ? "En continuant, vous acceptez nos " : "By continuing, you agree to our "}
                      <LocalizedLink
                        href="/terms-and-conditions"
                        className="text-[#EE7E52] font-medium hover:underline"
                      >
                        {isFrench ? "conditions d'utilisation" : t("terms_of_service")}
                      </LocalizedLink>{" "}
                      {isFrench ? "et notre " : `${t("and")} `}
                      <LocalizedLink
                        href="/privacy-policy"
                        className="text-[#EE7E52] font-medium hover:underline"
                      >
                        {isFrench ? "politique de confidentialité" : t("privacy_policy")}
                      </LocalizedLink>
                      .
                    </p>
                  </div>
                </>
              )}
            </div>
          </div>
          <div id="recaptcha-container" style={{ display: "none" }}></div>
        </DialogContent>
      </Dialog>
      <NewUserModal
        showNewUser={showNewUser}
        setShowNewUser={setShowNewUser}
        setPhoneNumberWithoutCountryCode={setPhoneNumberWithoutCountryCode}
        setCountryCode={setCountryCode}
        setEmail={setEmail}
        setUserName={setUserName}
        userName={userName}
        email={email}
        phoneNumberWithoutCountryCode={phoneNumberWithoutCountryCode}
        countryCode={countryCode}
        setIsOTP={setIsOTP}
      />
      <Register
        setShowRegister={setShowRegister}
        showRegister={showRegister}
        setIsOTP={setIsOTP}
        email={email}
        setEmail={setEmail}
        setOtp={setOtp}
        inputType={inputType}
        setInputType={setInputType}
        setTimer={setTimer}
        setShowLogin={setShowLogin}
        onGoogleLogin={handleGoogleLogin}
      />
      <ForgetPasswordModal
        showForgetPassword={showForgetPassword}
        setShowForgetPassword={setShowForgetPassword}
        forgotPasswordType={forgotPasswordType}
        isErrorMessage={isErrorMessage}
      />
    </>
  );
}

export default Login;
