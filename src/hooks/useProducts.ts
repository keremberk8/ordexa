'use client';

import { useEffect, useState } from 'react';
import { getPublicProductsByCafe, getProductsByCafe } from '@/lib/db/services/productService';
import type { ProductPublicSelect } from '@/lib/db/services/productService';

type UseProductsResult = {
  products: ProductPublicSelect[];
  loading: boolean;
  error: string | null;
};

export function useProducts(branchId: string, categoryId: string | null): UseProductsResult {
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
        
        // If categoryId is null, fetch all products for the branch
        if (!categoryId) {
          result = await getProductsByCafe(branchId);
        } else {
          result = await getPublicProductsByCafe(branchId, categoryId);
        }

        if (!isMounted) return;

        if (!result.ok) {
          console.error('Product service error:', result.error);
          setProducts([]);
          setError(null);
          return;
        }

        if (!Array.isArray(result.data)) {
          console.error('Unexpected products response:', result.data);
          setProducts([]);
          setError(null);
          return;
        }

        setProducts(result.data);
      } catch (err: unknown) {
        if (!isMounted) return;
        console.error('Unknown error while fetching products:', err);
        setProducts([]);
        setError(null);
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    if (!branchId) {
      setProducts([]);
      setLoading(false);
      setError('Şube bilgisi bulunamadı.');
      return;
    }

    void fetchProducts();

    return () => {
      isMounted = false;
    };
  }, [branchId, categoryId]);

  return {
    products,
    loading,
    error: loading ? null : error,
  };
}

// Client-side only hook
export function useProductsClient(branchId: string, categoryId: string | null): UseProductsResult {
  if (typeof window === 'undefined') {
    return { products: [], loading: true, error: null };
  }
  return useProducts(branchId, categoryId);
}
