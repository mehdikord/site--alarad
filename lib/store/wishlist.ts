'use client';

import { create } from 'zustand';
import { useEffect } from 'react';
import { api, useAuth, useUi } from '@/lib/store';

interface WishlistState {
  ids: Set<string>;
  loadedFor: string | null;
  load: (userId: string) => Promise<void>;
  toggle: (productId: string) => Promise<void>;
  reset: () => void;
}

/** product ids in the signed-in user's wishlist, shared by every product card */
export const useWishlist = create<WishlistState>()((set, get) => ({
  ids: new Set(),
  loadedFor: null,
  load: async (userId) => {
    if (get().loadedFor === userId) return;
    set({ loadedFor: userId });
    const res = await api<{ items: { productId: number }[] }>('/api/wishlist');
    if (res.ok) set({ ids: new Set(res.items.map((i) => String(i.productId))) });
  },
  toggle: async (productId) => {
    const notify = useUi.getState().notify;
    if (!useAuth.getState().user) {
      notify('برای ذخیرهٔ علاقه‌مندی‌ها ابتدا وارد حساب شوید.');
      return;
    }
    const flip = (on: boolean) =>
      set((s) => {
        const ids = new Set(s.ids);
        if (on) ids.add(productId);
        else ids.delete(productId);
        return { ids };
      });
    const was = get().ids.has(productId);
    flip(!was);
    const res = await api<{ wishlisted: boolean }>('/api/wishlist', { productId });
    if (res.ok) {
      flip(res.wishlisted);
      notify(res.wishlisted ? 'به علاقه‌مندی‌ها اضافه شد.' : 'از علاقه‌مندی‌ها حذف شد.', 'success');
    } else {
      flip(was);
      notify(res.message ?? 'دوباره تلاش کنید.', 'error');
    }
  },
  reset: () => set({ ids: new Set(), loadedFor: null }),
}));

/** loads the wishlist once a user is known; returns whether a product is wishlisted */
export function useIsWishlisted(productId: string) {
  const userId = useAuth((s) => s.user?.id);
  const load = useWishlist((s) => s.load);
  const reset = useWishlist((s) => s.reset);
  useEffect(() => {
    if (userId) void load(String(userId));
    else reset();
  }, [userId, load, reset]);
  return useWishlist((s) => s.ids.has(productId));
}
