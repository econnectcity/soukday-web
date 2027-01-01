import { useEffect, useState } from "react";
import Header from "./Header";
import Footer from "./Footer";
import { ToastContainer } from "react-toastify";
import { useDispatch, useSelector } from "react-redux";
import * as api from "@/api/apiRoutes";
import {
  setAvailableLanguages,
  setSelectedLanguage,
} from "@/redux/slices/languageSlice";
import { setPaymentSetting, setSetting } from "@/redux/slices/settingSlice";
import { setFavoriteProductIds } from "@/redux/slices/FavoriteSlice";
import { useRouter } from "next/router";
import Loader from "../loader/Loader";
import dynamic from "next/dynamic";
import { setModules, setActiveModule } from "@/redux/slices/moduleSlice";
import { setCity } from "@/redux/slices/citySlice";

const PushNotification = dynamic(
  () => import("../firebasenotification/PushNotification"),
  { ssr: false }
);

const MaintanceMode = dynamic(
  () => import("../error/MaintanceMode"),
  { ssr: false }
);

const CartDrawer = dynamic(
  () => import("../soukday/CartDrawer"),
  { ssr: false }
);

const AddressModal = dynamic(
  () => import("../soukday/AddressModal"),
  { ssr: false }
);

const Layout = ({ children, hideHeader = false, hideFooter = false }) => {
  const router = useRouter();
  const dispatch = useDispatch();
  const theme = useSelector((state) => state.Theme.theme);
  const language = useSelector((state) => state.Language.selectedLanguage);
  const setting = useSelector((state) => state.Setting);

  const modules = useSelector((state) => state.Module.modules);
  const activeModuleId = useSelector((state) => state.Module.activeModuleId);
  const city = useSelector((state) => state.City.city);

  useEffect(() => {
    if (typeof window === "undefined" || !navigator?.geolocation) return;
    if (city?.latitude && city?.longitude) return;
    if (sessionStorage.getItem("soukday_geo_attempted")) return;
    sessionStorage.setItem("soukday_geo_attempted", "1");

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          const lat = position.coords.latitude;
          const lng = position.coords.longitude;
          const result = await api.getCity({ latitude: lat, longitude: lng });
          if (result?.status == 1 && result?.data) {
            dispatch(
              setCity({
                data: {
                  id: result.data.id,
                  name: result.data.name || "",
                  state: result.data.state || "",
                  formatted_address: result.data.formatted_address || result.data.name || "",
                  latitude: result.data.latitude ?? lat,
                  longitude: result.data.longitude ?? lng,
                  min_amount_for_free_delivery: result.data.min_amount_for_free_delivery,
                  delivery_charge_method: result.data.delivery_charge_method,
                  fixed_charge: result.data.fixed_charge,
                  per_km_charge: result.data.per_km_charge,
                  time_to_travel: result.data.time_to_travel,
                  max_deliverable_distance: result.data.max_deliverable_distance,
                  distance: result.data.distance,
                },
              })
            );
          }
        } catch (err) {
          console.log("Auto geolocation getCity error:", err);
        }
      },
      (error) => {
        console.log("Auto geolocation permission/error:", error);
      },
      {
        enableHighAccuracy: false,
        timeout: 15000,
        maximumAge: 300000,
      }
    );
  }, []);

  useEffect(() => {
    if (!modules?.length || !activeModuleId) return;
    const stillEnabled = modules.some(
      (m) => String(m?.id) === String(activeModuleId)
    );
    if (!stillEnabled) {
      dispatch(setActiveModule({ data: modules[0].id }));
    }
  }, [modules, activeModuleId]);

  const availableLanguages = useSelector(
    (state) => state.Language.availableLanguages,
  );

  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!language?.type) return;
    document.documentElement.dir = language.type.toLowerCase();
    document.documentElement.lang = language.code || "fr";
  }, [language?.type, language?.code]);

  useEffect(() => {
    // Enforce Grocery-only platform scope cleanly without blocking startup on /modules
    if (String(activeModuleId) !== "1") {
      dispatch(setModules({ data: [{ id: 1, slug: "grocery", name: "Épicerie" }] }));
      dispatch(setActiveModule({ data: 1 }));
    }
    if (typeof window !== "undefined") {
      if (!window.__sdSettingFetched) {
        window.__sdSettingFetched = true;
        fetchSetting();
      }
      if (!availableLanguages?.length && !window.__sdLangFetched) {
        window.__sdLangFetched = true;
        fetchLanguage();
      }
    }
  }, []);

  useEffect(() => {
    const p = router?.pathname || "";
    if (
      typeof window !== "undefined" &&
      !window.__sdPaymentFetched &&
      (p.startsWith("/checkout") || p.startsWith("/commande") || p.startsWith("/profile"))
    ) {
      window.__sdPaymentFetched = true;
      fetchPaymentSetting();
    }
  }, [router?.pathname]);

  const fetchModules = async () => {
    try {
      const res = await api.getModules();
      if (res && res.data && res.data.length > 0) {
        // Enforce grocery-only module
        const groceryModules = res.data.filter(
          (m) => m.slug === "grocery" || m.id == 1
        );
        const finalList = groceryModules.length > 0 ? groceryModules : [res.data[0]];
        dispatch(setModules({ data: finalList }));
        dispatch(setActiveModule({ data: finalList[0].id }));
      } else {
        dispatch(setModules({ data: [{ id: 1, slug: "grocery", name: "Épicerie" }] }));
        dispatch(setActiveModule({ data: 1 }));
      }
    } catch (e) {
      dispatch(setActiveModule({ data: 1 }));
    }
  };

  const fetchLanguage = async () => {
    try {
      const response = await api.getSystemLanguages({
        id: 0,
        isDefault: 0,
        systemType: 3,
      });
      if (response.status == 1 && response.data) {
        dispatch(setAvailableLanguages({ data: response.data }));
        // Default to Canadian French (code: 'fr')
        const frLang = response.data.find(
          (l) => (l.code || "").toLowerCase() === "fr"
        ) || response.data.find((l) => l.is_default == 1) || response.data[0];

        if (frLang) {
          if (!language || language.code !== "en") {
            dispatch(setSelectedLanguage({ data: frLang }));
          }
        }
      }
    } catch (error) {
      console.log("Error fetching languages", error);
    }
  };

  const fetchSetting = async () => {
    try {
      const res = await api.getSetting();
      if (res && res.data) {
        const decoded = JSON.parse(atob(res.data));
        decoded.currency = "$";
        decoded.currency_code = "CAD";
        dispatch(setSetting({ data: decoded }));
        dispatch(setFavoriteProductIds({ data: decoded?.favorite_product_ids }));

        const themeColor = decoded?.web_settings?.color || "#F68B62";
        document.documentElement.style.setProperty("--primary-color", themeColor);
        document.documentElement.style.setProperty(
          "--light-primary-color",
          decoded?.web_settings?.light_color || "#FCEFEA"
        );
      }
    } catch (error) {
      console.log("Error fetching settings", error);
    }
  };

  const fetchPaymentSetting = async () => {
    try {
      const res = await api.getPaymentSetting();
      if (res && res.data) {
        dispatch(setPaymentSetting({ data: JSON.parse(atob(res.data)) }));
      }
    } catch (error) {
      console.log("Error fetching payment settings", error);
    }
  };

  return (
    <section>
      {loading ? (
        <Loader screen="full" />
      ) : setting?.setting?.web_settings?.website_mode == 1 ? (
        <MaintanceMode message={setting?.setting?.web_settings?.website_mode_remark} />
      ) : (
        <PushNotification>
          {!hideHeader && <Header />}
          <main className="min-h-[70vh] bg-stone-50">
            {children}
          </main>
          {!hideFooter && <Footer />}
          <CartDrawer />
          <AddressModal />
          <ToastContainer
            theme={theme}
            key="toastContainer"
            bodyClassName={"toast-body"}
            toastClassName="toast-container-className"
          />
        </PushNotification>
      )}
    </section>
  );
};

export default Layout;
