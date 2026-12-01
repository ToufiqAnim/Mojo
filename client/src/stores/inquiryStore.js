import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import toast from 'react-hot-toast';

/**
 * Inquiry list (replaces the shopping cart).
 * Each item: { product: { _id, name, slug, image, packSize, sku, minOrderCartons }, cartons }
 */
export const useInquiryStore = create(
  persist(
    (set, get) => ({
      items: [], // the list of whoever is active right now
      activeUser: 'guest', // 'guest' or a user id
      lists: {}, // saved lists of users who are logged out: { [userId]: items }

      addItem: (product, cartons = 1) => {
        const min = product.minOrderCartons || 1;
        const max = product.isPreorder ? 100000 : Math.max(0, product.stock ?? 100000);
        if (max < min) {
          toast.error('This product is out of stock');
          return;
        }
        const qty = Math.min(max, Math.max(min, cartons));
        const snapshot = {
          _id: product._id,
          name: product.name,
          slug: product.slug,
          image: product.images?.[0]?.url || product.primaryImage || null,
          packSize: product.packSize || '',
          sku: product.sku || '',
          minOrderCartons: min,
          maxCartons: max,
        };

        const items = get().items;
        const existing = items.find((i) => i.product._id === product._id);
        if (existing) {
          set({
            items: items.map((i) =>
              i.product._id === product._id
                ? { ...i, product: snapshot, cartons: Math.min(max, i.cartons + qty) }
                : i
            ),
          });
          toast.success('Inquiry list updated');
        } else {
          set({ items: [...items, { product: snapshot, cartons: qty }] });
          toast.success('Added to inquiry list');
        }
      },

      updateCartons: (productId, cartons) => {
        set({
          items: get().items.map((i) =>
            i.product._id === productId
              ? {
                  ...i,
                  cartons: Math.min(
                    i.product.maxCartons || 100000,
                    Math.max(i.product.minOrderCartons || 1, cartons)
                  ),
                }
              : i
          ),
        });
      },

      removeItem: (productId) =>
        set({ items: get().items.filter((i) => i.product._id !== productId) }),

      clear: () => set({ items: [] }),

      /**
       * Switch whose list is active (called on login / logout).
       * - The outgoing user's list is saved under their id.
       * - A guest's list is merged into the account they log in to.
       * - Logging out ('guest') shows an empty list; the user's list returns on next login.
       */
      switchUser: (userId) => {
        const { activeUser, items, lists } = get();
        const next = userId || 'guest';
        if (next === activeUser) return;

        const saved = { ...lists };
        if (activeUser !== 'guest') saved[activeUser] = items;

        let nextItems = [];
        if (next !== 'guest') {
          nextItems = [...(saved[next] || [])];
          if (activeUser === 'guest') {
            for (const g of items) {
              const i = nextItems.findIndex((x) => x.product._id === g.product._id);
              if (i >= 0) {
                const max = g.product.maxCartons || 100000;
                nextItems[i] = { ...nextItems[i], cartons: Math.min(max, nextItems[i].cartons + g.cartons) };
              } else {
                nextItems.push(g);
              }
            }
          }
        }
        set({ activeUser: next, items: nextItems, lists: saved });
      },

      getItemCount: () => get().items.length,
    }),
    { name: 'mojo-inquiry' }
  )
);
