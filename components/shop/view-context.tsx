'use client';

import * as React from 'react';

type Cols = 3 | 4;
const KEY = 'alarad:shop-cols';

const Ctx = React.createContext<{ cols: Cols; setCols: (c: Cols) => void } | null>(null);

/** desktop grid density shared by the toolbar toggle and the product grid (persisted locally) */
export function ShopViewProvider({ children }: { children: React.ReactNode }) {
  const [cols, setColsState] = React.useState<Cols>(4);

  React.useEffect(() => {
    try {
      if (localStorage.getItem(KEY) === '3') setColsState(3);
    } catch {}
  }, []);

  const setCols = React.useCallback((c: Cols) => {
    setColsState(c);
    try {
      localStorage.setItem(KEY, String(c));
    } catch {}
  }, []);

  const value = React.useMemo(() => ({ cols, setCols }), [cols, setCols]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useShopView = () => React.useContext(Ctx);
