import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import toast from 'react-hot-toast';

/**
 * Inquiry list (replaces the shopping cart).
 * Each item: { product: { _id, name, slug, image, packSize, sku, minOrderCartons, maxCartons, variantId?, variantLabel? }, cartons }
 * A product with sizes is one line per size, so a line is identified by the product AND the size (see lineKey).
 */

/** Identifies a line in the list: the product plus the chosen size (none for products without sizes). */
export const lineKey = (product) => `${product._id}:${product.variantId || ''}`;

export const useInquiryStore = create(
  persist(
    (set, get) => ({
      items: [], // the list of whoever is active right now
      activeUser: 'guest', // 'guest' or a user id
      lists: {}, // saved lists of users who are logged out: { [userId]: items }

      // `variant` is the chosen size of a product that has sizes (one of product.variants)
      addItem: (product, cartons = 1, variant = null) => {
        const source = variant || product; // the size's own stock, pack, SKU and minimum win over the product's
        const min = source.minOrderCartons || 1;
        const max = product.isPreorder ? 100000 : Math.max(0, source.stock ?? 100000);
        if (max < min) {
          toast.error('This product is out of stock');
          return;
        }
        const qty = Math.min(max, Math.max(min, cartons));
        const snapshot = {
          _id: product._id,
          ...(variant ? { variantId: variant._id, variantLabel: variant.label } : {}),
          name: product.name,
          slug: product.slug,
          image: product.images?.[0]?.url || product.primaryImage || null,
          packSize: source.packSize || product.packSize || '',
          sku: source.sku || product.sku || '',
          minOrderCartons: min,
          maxCartons: max,
        };
        const key = lineKey(snapshot);

        const items = get().items;
        const existing = items.find((i) => lineKey(i.product) === key);
        if (existing) {
          set({
            items: items.map((i) =>
              lineKey(i.product) === key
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

      updateCartons: (key, cartons) => {
        set({
          items: get().items.map((i) =>
            lineKey(i.product) === key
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

      removeItem: (key) =>
        set({ items: get().items.filter((i) => lineKey(i.product) !== key) }),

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
              const i = nextItems.findIndex((x) => lineKey(x.product) === lineKey(g.product));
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
