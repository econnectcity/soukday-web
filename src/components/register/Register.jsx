import React, { useEffect, useState, useRef } from "react"; // Added useRef
import { Dialog, DialogContent, DialogHeader } from "@/components/ui/dialog";
import { t } from "@/utils/translation";
import PhoneInput from "react-phone-input-2";
import "react-phone-input-2/lib/style.css";
import Image from "next/image";
import GoogleLogo from "@/assets/googleLogin.svg";
import { LocalizedLink } from "@/utils/localizedNav";
import { FaEye, FaEyeSlash, FaRegEnvelope, FaLock, FaRegUser } from "react-icons/fa";
import { FiPhone, FiArrowLeft } from "react-icons/fi";
import { RiCameraLine } from "react-icons/ri";
import * as api from "@/api/apiRoutes";
import { toast } from "react-toastify";
import { useDispatch, useSelector } from "react-redux";
import { setAuthType } from "@/redux/slices/userSlice";
import { auth, getFirebaseAuthErrorMessage } from "@/utils/firebase";
import { signInWithPhoneNumber } from "firebase/auth";

const Register = ({
  showRegister,
  setShowRegister,
  setIsOTP,
  email,
  setEmail,
  inputType,
  setInputType,
  setTimer,
  setShowLogin,
  onGoogleLogin,
}) => {
  const dispatch = useDispatch();
  const fileInputRef = useRef(null); // Ref for image input
  const fcmToken = useSelector((state) => state.User?.fcm_token);
  const setting = useSelector((state) => state.Setting.setting);
  const language = useSelector((state) => state.Language.selectedLanguage);

  useEffect(() => {
    const dialCode = setting?.country_code || process.env.NEXT_PUBLIC_COUNTRY_DIAL_CODE;
    setCountryCode(dialCode);
  }, []);

  const [name, setName] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [phoneNumberWithoutCountryCode, setPhoneNumberWithoutCountryCode] = useState(null);
  const [password, setPassword] = useState("");
  const [countryCode, setCountryCode] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPass, setShowConfirmPass] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [errorType, setErrorType] = useState("");
  const [isPhoneOtp, setIsPhoneOtp] = useState(false);
  const [otp, setOtp] = useState(null);
  const [friendCode, setFriendCode] = useState(null);

  // New states for Image
  const [profileImage, setProfileImage] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);

  const handleShowPassword = () => setShowPassword(!showPassword);
  const handleFriendCodeChange = (e) => setFriendCode(e.target.value);
  const handleShowConfirmPassword = () => setShowConfirmPass(!showConfirmPass);
  const handleUsernameChange = (e) => setName(e.target.value);
  const handleEmailChange = (e) => setEmail(e.target.value);
  const handlePasswordChange = (e) => setPassword(e.target.value);
  const handleConfirmPasswordChange = (e) => setConfirmPassword(e.target.value);

  // Handle Image Selection
  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setProfileImage(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handlePhoneNumberChange = (value, data) => {
    const phoneWithoutDialCode = value.startsWith(data?.dialCode)
      ? value.slice(data.dialCode.length)
      : value;
    setPhoneNumber(`+${value}`);
    setPhoneNumberWithoutCountryCode(phoneWithoutDialCode);
    // Store WITHOUT "+" so `+${countryCode}` in API calls = "+1"
    setCountryCode(data?.dialCode || "");
  };

  const handleMobileRegister = async (e) => {
    const otpRes = await handleOtpVerification(e);
    if (!otpRes) {
      toast.error(t("invalid_otp"));
      return;
    }
    setIsLoading(true);
    e.preventDefault();
    try {
      const res = await api.registerUser({
        id: phoneNumberWithoutCountryCode,
        name: name,
        email: email,
        mobile: phoneNumberWithoutCountryCode,
        type: "phone",
        country_code: countryCode,
        password: password,
        fcm: fcmToken,
        phoneAuthType: true,
        profile: profileImage, // Pass image
      });
      if (res?.status == 1) {
        toast.success(t("succesfull_register_message"));
        handleCloseRegister();
        setIsLoading(false);
      } else {
        setIsLoading(false);
        toast.error(t(res?.message));
        // Reset Logic...
        setShowRegister(false);
        setIsPhoneOtp(false);
        setOtp(null);
        setPassword("");
        setConfirmPassword("");
        setPhoneNumber("");
        setPhoneNumberWithoutCountryCode("");
        setName("");
        setEmail("");
        setImagePreview(null);
        setProfileImage(null);
      }
    } catch (error) {
      console.log("error", error);
      setIsLoading(false);
    }
  };

  const handleEmailRegister = async (e) => {
    e.preventDefault();
    try {
      setIsLoading(true);
      const res = await api.registerUser({
        id: email,
        name: name,
        email: email,
        mobile: phoneNumberWithoutCountryCode,
        type: "email",
        country_code: countryCode,
        password: password,
        fcm: fcmToken,
        friend_code: friendCode,
        profile: profileImage, // Pass image
      });
      if (res.status == 1) {
        setIsLoading(false);
        dispatch(setAuthType({ data: "email" }));
        setShowRegister(false);
        toast.success(t(res?.message));
        setIsOTP(true);
        setOtp("");
        setPassword("");
        setName("");
        setPhoneNumberWithoutCountryCode("");
        setConfirmPassword("");
        setPhoneNumber("");
        setFriendCode("");
        setImagePreview(null);
        setProfileImage(null);
      } else {
        handleResponseError(res.message);
      }
    } catch (error) {
      console.log("error", error);
      setIsLoading(false);
    }
  };

  // ... (keeping handleUserRegister, handleSendOTP, handleOtpVerification, handleResponseError, handleOtpChange as they were)
  const handleUserRegister = async (e) => {
    const emailRegexPattern =
      /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    e.preventDefault();

    try {
      if (!name) {
        setError(t("please_enter_name"));
        setErrorType("name");
        return;
      } else if (inputType == "email" && !emailRegexPattern.test(email)) {
        setError(t("please_enter_email"));
        setErrorType("email");
        return;
      } else if (!password) {
        setError(t("please_enter_password"));
        setErrorType("password");
        return;
      } else if (password.length < 6) {
        setError(t("password_length_msg"));
        setErrorType("password");
        return;
      } else if (!confirmPassword) {
        setError(t("please_enter_confirm_password"));
        setErrorType("confirmpassword");
        return;
      } else if (confirmPassword !== password) {
        setError(t("confirm_password_message"));
        setErrorType("confirmpassword");
        return;
      } else {
        if (inputType == "number") {
          await handleSendOTP(e);
          setError("");
          setErrorType("");
        } else {
          await handleEmailRegister(e);
        }
      }
    } catch (error) {
      console.log("error", error);
    }
  };

  const handleSendOTP = async (e) => {
    setIsLoading(true);
    e.preventDefault();
    if (
      phoneNumber?.length < countryCode.length ||
      phoneNumber?.slice(1) === countryCode
    ) {
      setError(t("please_enter_phone_number"));
      setErrorType("phone");
      setIsLoading(false);
    } else {
      const phoneNumberWithoutSpaces = `${phoneNumber}`.replace(/\s+/g, "");
      if (setting?.firebase_authentication == 1) {
        try {
          const confirmationResult = await signInWithPhoneNumber(
            auth,
            phoneNumberWithoutSpaces,
            window.recaptchaVerifier
          );
          window.confirmationResult = confirmationResult;
          setIsLoading(false);
          setIsPhoneOtp(true);
          setShowLogin(false);
        } catch (error) {
          setError(getFirebaseAuthErrorMessage(error));
          console.log("error", error);
          setIsLoading(false);
          setIsPhoneOtp(false);
        }
      } else if (setting?.custom_sms_gateway_otp_based == 1) {
        try {
          const res = await api.sendSms({
            mobile: phoneNumberWithoutSpaces,
          });
          if (res?.status == 1) {
            // setTimer(90);
            setIsPhoneOtp(true);
            setIsLoading(false);
            setShowRegister(false);
          } else {
            setError(t("custom_send_sms_error_message"));
            setIsLoading(false);
          }
        } catch (error) {
          setPhoneNumber();
          setError(t("custom_send_sms_error_message"));
          setIsLoading(false);
        }
      } else {
        toast.error(t("Something went wrong"));
        setIsLoading(false);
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
      setIsLoading(true);
      try {
        const user = await window.confirmationResult.confirm(otp);
        setIsLoading(false);
        return true;
      } catch (error) {
        setIsLoading(false);
        return false;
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
          response?.message ==
          "OTP is valid, but no user found with this phone number."
        ) {
          return false;
        } else if (response?.status == 1) {
          return true;
        } else {
          return false;
        }
      } catch (error) {
        console.log("error", error);
      }
    }
  };

  const handleResponseError = (errorMessage) => {
    toast.error(t(errorMessage));
    setShowRegister(false);
    setIsLoading(false);
    setPassword("");
    setName("");
    setConfirmPassword("");
    setFriendCode("");
    setPhoneNumber("");
    setPhoneNumberWithoutCountryCode("");
    setImagePreview(null);
    setProfileImage(null);
  };

  const handleOtpChange = (e) => {
    const input = e.target.value;
    const cleanedInput = input.replace(/[^0-9]/g, "").slice(0, 6);
    setOtp(cleanedInput);
  };

  const handleCloseRegister = (e) => {
    setName("");
    setEmail("");
    setPhoneNumber("");
    setOtp(null);
    setIsPhoneOtp(false);
    setPassword("");
    setConfirmPassword("");
    setFriendCode("");
    setShowRegister(false);
    if (setShowLogin) {
      setShowLogin(false);
    }
    setIsLoading(false);
    setImagePreview(null);
    setProfileImage(null);
  };

  const isFrench = (language?.code || language?.short_code || "fr")
    .toString()
    .toLowerCase()
    .startsWith("fr");
  const activeTab = inputType === "number" ? "number" : "email";
  const switchTab = (tab) => {
    setError("");
    setErrorType("");
    if (setInputType) {
      setInputType(tab);
    }
  };

  return (
    <Dialog 
      open={showRegister}
      onOpenChange={(open) => {
        if (!open) handleCloseRegister();
      }}
    >
      <DialogContent className="overflow-y-auto overflow-x-hidden max-h-[92vh] max-w-[440px] rounded-3xl p-6 sm:p-7 bg-white border-0 shadow-2xl">
        <DialogHeader className="flex flex-row items-center justify-between space-y-0 pb-1">
          <button
            type="button"
            onClick={handleCloseRegister}
            aria-label="Back"
            className="h-10 w-10 rounded-full bg-[#F3F4F6] hover:bg-[#E5E7EB] flex items-center justify-center text-[#111827] transition-colors cursor-pointer"
          >
            <FiArrowLeft size={20} />
          </button>
        </DialogHeader>
        <div>
          <div className="mt-2 mb-4 flex flex-col">
            <h5 className="text-[32px] font-bold text-[#111827] leading-tight">
              {isFrench ? "S’inscrire" : t("register")}
            </h5>
            <span className="text-[#6B7280] text-[14px] mt-1.5">
              {isFrench
                ? "Veuillez saisir une adresse courriel ou un numéro de téléphone valide pour vous inscrire."
                : t("signupMessage")}
            </span>
          </div>

          {/* Segmented Pill Toggle: Courriel / Téléphone */}
          {!isPhoneOtp && (
            <div className="bg-[#F1F3F5] p-1 rounded-xl grid grid-cols-2 gap-1 mb-4">
              <button
                type="button"
                onClick={() => switchTab("email")}
                className={`h-10 rounded-lg text-[14px] font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                  activeTab === "email"
                    ? "bg-[#EE7E52] text-white shadow-sm"
                    : "text-[#4B5563] hover:text-[#111827]"
                }`}
              >
                <FaRegEnvelope size={14} />
                <span>{isFrench ? "Courriel" : "Email"}</span>
              </button>
              <button
                type="button"
                onClick={() => switchTab("number")}
                className={`h-10 rounded-lg text-[14px] font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                  activeTab === "number"
                    ? "bg-[#EE7E52] text-white shadow-sm"
                    : "text-[#4B5563] hover:text-[#111827]"
                }`}
              >
                <FiPhone size={14} />
                <span>{isFrench ? "Téléphone" : "Phone"}</span>
              </button>
            </div>
          )}

          {/* Profile Image Preview & Input (only show on registration step, not OTP step) */}
          {!isPhoneOtp && (
            <div className="flex flex-col items-center my-3">
              <div
                className="relative w-16 h-16 rounded-full overflow-hidden border border-gray-200 cursor-pointer flex items-center justify-center bg-[#F1F3F5] group"
                onClick={() => fileInputRef.current.click()}
              >
                {imagePreview ? (
                  <img src={imagePreview} alt="Preview" className="w-full h-full object-cover" />
                ) : (
                  <RiCameraLine size={22} className="text-[#6B7280]" />
                )}
                <div className="absolute bottom-0 w-full bg-black/40 py-0.5 flex justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                  <span className="text-[9px] text-white font-medium">{t("edit")}</span>
                </div>
              </div>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                ref={fileInputRef}
                onChange={handleImageChange}
              />
            </div>
          )}

          {isPhoneOtp ? (
            <div className="flex flex-col gap-2 mt-4">
              <span className="font-semibold text-sm text-[#111827]">
                {t("otp")}
                <span className="text-red-500">*</span>
              </span>
              <input
                type="text"
                className="h-12 px-4 bg-[#F1F3F5] border-0 outline-none rounded-xl w-full focus:ring-2 focus:ring-[#EE7E52]/40"
                placeholder={t("otpPlaceholder")}
                value={otp}
                onChange={handleOtpChange}
                pattern="[0-9]*"
                inputMode="numeric"
                maxLength="6"
              />
            </div>
          ) : (
            <div className="mt-2 flex flex-col gap-3">
              {/* Name */}
              <div>
                <div className={`relative flex items-center bg-[#F1F3F5] rounded-xl h-12 px-4 ${error && errorType == "name" ? "ring-1 ring-red-500" : "focus-within:ring-2 focus-within:ring-[#EE7E52]/40"}`}>
                  <FaRegUser className="text-[#6B7280] mr-3 shrink-0" size={14} />
                  <input
                    type="text"
                    className="bg-transparent border-0 outline-none w-full text-[15px] text-[#111827] placeholder-[#6B7280]"
                    placeholder={isFrench ? "Nom complet" : t("please_enter_name")}
                    value={name}
                    onChange={handleUsernameChange}
                  />
                </div>
                {error && errorType == "name" && (
                  <span className="text-xs text-red-500 mt-1 block">{error}</span>
                )}
              </div>

              {/* Email */}
              {activeTab === "email" && (
                <div>
                  <div className={`relative flex items-center bg-[#F1F3F5] rounded-xl h-12 px-4 ${error && errorType == "email" ? "ring-1 ring-red-500" : "focus-within:ring-2 focus-within:ring-[#EE7E52]/40"}`}>
                    <FaRegEnvelope className="text-[#6B7280] mr-3 shrink-0" size={15} />
                    <input
                      type="email"
                      className="bg-transparent border-0 outline-none w-full text-[15px] text-[#111827] placeholder-[#6B7280]"
                      placeholder={isFrench ? "Courriel" : t("please_enter_email")}
                      value={email}
                      onChange={handleEmailChange}
                    />
                  </div>
                  {error && errorType == "email" && (
                    <span className="text-xs text-red-500 mt-1 block">{error}</span>
                  )}
                </div>
              )}

              {/* Phone */}
              <div>
                <div className={`soukday-phone-pill rounded-xl overflow-hidden ${error && errorType == "phone" ? "ring-1 ring-red-500" : "focus-within:ring-2 focus-within:ring-[#EE7E52]/40"}`}>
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
                    country={setting?.nation_code?.toLowerCase() || process.env.NEXT_PUBLIC_DEFAULT_COUNTRY_CODE}
                    value={phoneNumber}
                    onChange={(phone, data) => handlePhoneNumberChange(phone, data)}
                    onCountryChange={(code) => setCountryCode(code)}
                    className="w-full"
                  />
                </div>
                {error && errorType == "phone" && (
                  <span className="text-xs text-red-500 mt-1 block">{isFrench ? "Saisissez un numéro de téléphone valide." : error}</span>
                )}
              </div>

              {/* Password */}
              <div>
                <div className={`relative flex items-center bg-[#F1F3F5] rounded-xl h-12 px-4 ${error && errorType == "password" ? "ring-1 ring-red-500" : "focus-within:ring-2 focus-within:ring-[#EE7E52]/40"}`}>
                  <FaLock className="text-[#6B7280] mr-3 shrink-0" size={14} />
                  <input
                    type={showPassword ? "text" : "password"}
                    className="bg-transparent border-0 outline-none w-full text-[15px] text-[#111827] placeholder-[#6B7280]"
                    placeholder={isFrench ? "Mot de passe" : t("please_enter_password")}
                    value={password}
                    onChange={handlePasswordChange}
                  />
                  <button
                    type="button"
                    className="text-[#6B7280] hover:text-[#111827] ml-2"
                    onClick={handleShowPassword}
                    aria-label="Toggle password visibility"
                  >
                    {showPassword ? <FaEyeSlash size={15} /> : <FaEye size={15} />}
                  </button>
                </div>
                {error && errorType == "password" && (
                  <span className="text-xs text-red-500 mt-1 block">{error}</span>
                )}
              </div>

              {/* Confirm Password */}
              <div>
                <div className={`relative flex items-center bg-[#F1F3F5] rounded-xl h-12 px-4 ${error && errorType == "confirmpassword" ? "ring-1 ring-red-500" : "focus-within:ring-2 focus-within:ring-[#EE7E52]/40"}`}>
                  <FaLock className="text-[#6B7280] mr-3 shrink-0" size={14} />
                  <input
                    type={showConfirmPass ? "text" : "password"}
                    className="bg-transparent border-0 outline-none w-full text-[15px] text-[#111827] placeholder-[#6B7280]"
                    placeholder={isFrench ? "Confirmer le mot de passe" : t("please_enter_confirm_password")}
                    value={confirmPassword}
                    onChange={handleConfirmPasswordChange}
                  />
                  <button
                    type="button"
                    className="text-[#6B7280] hover:text-[#111827] ml-2"
                    onClick={handleShowConfirmPassword}
                    aria-label="Toggle confirm password visibility"
                  >
                    {showConfirmPass ? <FaEyeSlash size={15} /> : <FaEye size={15} />}
                  </button>
                </div>
                {error && errorType == "confirmpassword" && (
                  <span className="text-xs text-red-500 mt-1 block">{error}</span>
                )}
              </div>

              {/* Referral Code (optional) */}
              <div className="relative flex items-center bg-[#F1F3F5] rounded-xl h-12 px-4 focus-within:ring-2 focus-within:ring-[#EE7E52]/40">
                <input
                  type="text"
                  className="bg-transparent border-0 outline-none w-full text-[15px] text-[#111827] placeholder-[#6B7280]"
                  placeholder={isFrench ? "Code de parrainage (optionnel)" : t("friend_code")}
                  value={friendCode || ""}
                  onChange={handleFriendCodeChange}
                />
              </div>
            </div>
          )}

          <div className="mt-5 flex flex-col justify-center text-center gap-3">
            <button
              onClick={isPhoneOtp ? handleMobileRegister : handleUserRegister}
              className="w-full h-12 bg-[#EE7E52] hover:bg-[#E06D40] px-4 text-white text-center rounded-xl text-[16px] font-semibold transition-colors disabled:opacity-60"
              disabled={isLoading}
            >
              {isLoading ? t("loading") : isPhoneOtp ? t("register") : isFrench ? "Continuer" : t("verify")}
            </button>
            <p className="text-sm text-[#111827]">
              {isFrench ? "Vous avez déjà un compte ? " : `${t("alreadyHaveAnAccount")} `}
              <button
                type="button"
                className="text-[#EE7E52] font-semibold underline hover:text-[#E06D40] cursor-pointer"
                onClick={() => {
                  setShowRegister(false);
                  if (setShowLogin) {
                    setShowLogin(true);
                  }
                }}
              >
                {isFrench ? "Se connecter" : t("signIn")}
              </button>
            </p>
          </div>

          {!isPhoneOtp && setting?.google_login == 1 && onGoogleLogin && (
            <>
              <div className="flex items-center my-4 gap-3">
                <hr className="flex-grow border-t border-gray-200" />
                <span className="text-[#4B5563] text-sm font-medium whitespace-nowrap">
                  {isFrench ? "OU" : t("or")}
                </span>
                <hr className="flex-grow border-t border-gray-200" />
              </div>
              <button
                type="button"
                onClick={onGoogleLogin}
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
            </>
          )}

          <div className="mt-4 text-center">
            <button
              type="button"
              onClick={handleCloseRegister}
              className="text-[#EE7E52] hover:text-[#E06D40] text-[15px] font-medium cursor-pointer"
            >
              {isFrench ? "Ignorer pour l’instant" : "Skip for now"}
            </button>
          </div>

          <div className="pt-4 pb-1 flex items-center justify-center">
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
        </div>
        <div id="recaptcha-container" style={{ display: "none" }}></div>
      </DialogContent>
    </Dialog>
  );
};

export default Register;