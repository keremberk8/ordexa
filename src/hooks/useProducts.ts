'use client';

import { useEffect, useState } from 'react';
import { getProductsByCategory, getProductsByCafe } from '@/lib/db/services/productService';
import type { ProductPublicSelect } from '@/lib/db/services/productService';

type UseProductsResult = {
  products: ProductPublicSelect[];
  loading: boolean;
  error: string | null;
};

export function useProducts(cafeId: string, categoryId: string | null): UseProductsResult {
  const [products, setProducts] = useState<ProductPublicSelect[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;

    async function fetchProducts(): Promise<void> {
      setLoading(true);
      setError(null);

      try {
        let result;
        
        // If categoryId is null, fetch all products for the cafe
        if (!categoryId) {
          result = await getProductsByCafe(cafeId);
        } else {
          result = await getProductsByCategory(cafeId, categoryId);
        }

        if (!isMounted) return;

        if (!result.ok) {
          console.error('Product service error:', result.error);
          setProducts([]);
          setError('Ürünler yüklenemedi, lütfen tekrar deneyin.');
          return;
        }

        if (!Array.isArray(result.data)) {
          console.error('Unexpected products response:', result.data);
          setProducts([]);
          setError('Ürünler yüklenemedi, lütfen tekrar deneyin.');
          return;
        }

        setProducts(result.data);
      } catch (err: unknown) {
        if (!isMounted) return;
        console.error('Unknown error while fetching products:', err);
        setProducts([]);
        setError('Ürünler yüklenemedi, lütfen tekrar deneyin.');
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    if (!cafeId) {
      setProducts([]);
      setLoading(false);
      setError('Kafe bilgisi bulunamadı.');
      return;
    }

    void fetchProducts();

    return () => {
      isMounted = false;
    };
  }, [cafeId, categoryId]);

  return {
    products,
    loading,
    error: loading ? null : error,
  };
}

// Client-side only hook
export function useProductsClient(cafeId: string, categoryId: string | null): UseProductsResult {
  if (typeof window === 'undefined') {
    return { products: [], loading: true, error: null };
  }
  return useProducts(cafeId, categoryId);
}
