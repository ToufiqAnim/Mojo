import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import toast from 'react-hot-toast';

export const useCartStore = create(
  persist(
    (set, get) => ({
      items: [],
      
      addItem: (product, quantity = 1) => {
        const items = get().items;
        const existingIndex = items.findIndex(
          (item) => item.product._id === product._id
        );

        if (existingIndex >= 0) {
          const updated = [...items];
          updated[existingIndex].quantity += quantity;
          set({ items: updated });
          toast.success('Cart updated');
        } else {
          set({
            items: [
              ...items,
              {
                product,
                quantity,
                price: product.isOnSale && product.salePrice != null
                  ? product.salePrice
                  : product.price,
              },
            ],
          });
          toast.success('Added to cart');
        }
      },

      updateQuantity: (productId, quantity) => {
        if (quantity < 1) return;
        set({
          items: get().items.map((item) =>
            item.product._id === productId
              ? { ...item, quantity }
              : item
          ),
        });
      },

      removeItem: (productId) => {
        set({
          items: get().items.filter(
            (item) => item.product._id !== productId
          ),
        });
        toast.success('Removed from cart');
      },

      clearCart: () => set({ items: [] }),

      getItemCount: () =>
        get().items.reduce((total, item) => total + item.quantity, 0),

      getSubtotal: () =>
        get().items.reduce(
          (total, item) => total + item.price * item.quantity,
          0
        ),

      getShippingCost: () => {
        const subtotal = get().getSubtotal();
        return subtotal > 0 ? 6.99 : 0;
      },

      getTotal: () => get().getSubtotal() + get().getShippingCost(),

      meetsMinimumOrder: () => get().getSubtotal() >= 25.80,
    }),
    {
      name: 'mojo-cart',
    }
  )
);
