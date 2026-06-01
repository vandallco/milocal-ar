import { create } from 'zustand';
import { persist } from 'zustand/middleware';

// Definición de tipos para los elementos del carrito
export interface CartItem {
  id: string; // ID del producto (MasterProduct o Inventory)
  wholesalerId: string;
  wholesalerName: string;
  name: string;
  price: number;
  quantity: number;
  moq?: number;
  tierPrices?: { minQty: number; price: number }[];
  delivery?: 'DOMICILIO' | 'RETIRO';
  payment?: string;
  image?: string; 
  isFlash?: boolean;
  flashDealId?: string;
  groupingKey?: string; // Para comparación de precios
}

interface CartStore {
  items: CartItem[];
  wholesalerCoupons: Record<string, string>; // { wholesalerId: couponCode }
  couponCode: string | null; // deprecated or used for platform global
  couponInfo: any | null; 
  addItem: (item: Omit<CartItem, 'quantity'> & { quantity?: number }) => void;
  removeItem: (id: string, wholesalerId: string) => void;
  updateQuantity: (id: string, wholesalerId: string, quantity: number) => void;
  clearCart: () => void;
  getTotalItems: () => number;
  getTotalPrice: () => number;
  getWholesalerSubtotal: (wholesalerId: string) => number;
  getItemsByWholesaler: () => Record<string, CartItem[]>;
  setWholesalerCoupon: (wholesalerId: string, code: string) => void;
  removeWholesalerCoupon: (wholesalerId: string) => void;
  setCoupon: (code: string | null, info?: any) => void;
  clearCoupon: () => void;
  getDiscountedTotal: () => number;
}

export const useCartStore = create<CartStore>()(
  persist(
    (set, get) => ({
      items: [],
      wholesalerCoupons: {},
      couponCode: null,
      couponInfo: null,
      
      addItem: (item) => {
        set((state) => {
          const existingItem = state.items.find(
            (i) => i.id === item.id && i.wholesalerId === item.wholesalerId && i.isFlash === item.isFlash
          );
          if (existingItem) {
            return {
              items: state.items.map((i) => 
                i.id === item.id && i.wholesalerId === item.wholesalerId && i.isFlash === item.isFlash
                  ? { ...i, quantity: i.quantity + (item.quantity || 1) } 
                  : i
              )
            };
          }
          return {
            items: [...state.items, { ...item, quantity: item.quantity || 1 }]
          };
        });
      },

      removeItem: (id, wholesalerId) => {
        set((state) => ({
          items: state.items.filter((i) => !(i.id === id && i.wholesalerId === wholesalerId))
        }));
      },

      updateQuantity: (id, wholesalerId, quantity) => {
        if (quantity <= 0) {
          get().removeItem(id, wholesalerId);
          return;
        }
        
        set((state) => ({
          items: state.items.map((i) => {
            if (i.id === id && i.wholesalerId === wholesalerId) {
              // Calcular precio basado en tiers si existen
              let effectivePrice = i.price;
              if (i.tierPrices && i.tierPrices.length > 0) {
                const applicableTier = [...i.tierPrices]
                  .sort((a, b) => b.minQty - a.minQty)
                  .find(t => quantity >= t.minQty);
                if (applicableTier) effectivePrice = applicableTier.price;
              }
              return { ...i, quantity, price: effectivePrice };
            }
            return i;
          })
        }));
      },

      clearCart: () => {
        set({ items: [], wholesalerCoupons: {}, couponCode: null, couponInfo: null });
      },

      getTotalItems: () => {
        return get().items.reduce((total, item) => total + item.quantity, 0);
      },

      getTotalPrice: () => {
        return get().items.reduce((total, item) => total + (item.price * item.quantity), 0);
      },

      getWholesalerSubtotal: (wholesalerId: string) => {
        return get().items
          .filter(i => i.wholesalerId === wholesalerId)
          .reduce((total, item) => total + (item.price * item.quantity), 0);
      },

      getItemsByWholesaler: () => {
        const grouped: Record<string, CartItem[]> = {};
        get().items.forEach(item => {
          if (!grouped[item.wholesalerId]) grouped[item.wholesalerId] = [];
          grouped[item.wholesalerId].push(item);
        });
        return grouped;
      },

      setWholesalerCoupon: (wholesalerId, code) => {
        set((state) => ({
          wholesalerCoupons: { ...state.wholesalerCoupons, [wholesalerId]: code }
        }));
      },

      removeWholesalerCoupon: (wholesalerId) => {
        set((state) => {
          const { [wholesalerId]: removed, ...rest } = state.wholesalerCoupons;
          return { wholesalerCoupons: rest };
        });
      },

      setCoupon: (code, info) => {
        set({ couponCode: code, couponInfo: info || null });
      },

      clearCoupon: () => {
        set({ couponCode: null, couponInfo: null });
      },

      getDiscountedTotal: () => {
        const state = get();
        const subtotal = state.getTotalPrice();
        if (!state.couponInfo) return subtotal;
        
        const { type, value, maxDiscount } = state.couponInfo;
        let discount = 0;
        
        if (type === 'PERCENTAGE') {
          discount = Math.round(subtotal * (value / 100) * 100) / 100;
          if (maxDiscount && discount > maxDiscount) discount = maxDiscount;
        } else if (type === 'FIXED_AMOUNT') {
          discount = Math.min(value, subtotal);
        }
        
        return Math.round((subtotal - discount) * 100) / 100;
      }
    }),
    {
      name: 'milocal-cart', // Clave para localStorage
      version: 1,
    }
  )
);

