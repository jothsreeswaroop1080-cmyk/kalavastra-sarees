import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api } from '../services/api.js';

const StoreContext = createContext(null);

const DEFAULT_SETTINGS = {
  storeName: 'KalaVastra',
  tagline: 'Handcrafted Indian Heritage Sarees',
  announcementText: 'Complimentary Pan-India Delivery Above ₹4,999  •  Cash on Delivery Available',
  whatsappNumber: '919876543210',
  supportEmail: 'care@kalavastra.in',
  supportPhone: '+91 98765 43210',
  storeAddress: '24 Heritage Loom House, Johari Bazaar Road, Jaipur, Rajasthan 302003, India',
  shippingCharge: 199,
  freeShippingThreshold: 4999,
  taxRatePercent: 5,
  estimatedDeliveryDaysMin: 4,
  estimatedDeliveryDaysMax: 7,
  allowGuestCheckout: true,
};

export function StoreProvider({ children }) {
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [categories, setCategories] = useState([]);

  const refreshStore = useCallback(async () => {
    try {
      const { data } = await api.get('/storefront/bootstrap');
      if (data.settings) setSettings(data.settings);
      if (data.categories) setCategories(data.categories);
    } catch {
      // Keep default fallback values if bootstrap fails temporarily
    }
  }, []);

  useEffect(() => {
    refreshStore();
  }, [refreshStore]);

  return (
    <StoreContext.Provider value={{ settings, categories, refreshStore }}>
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  return useContext(StoreContext);
}
