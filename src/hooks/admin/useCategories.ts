import { useQuery, UseQueryResult } from '@tanstack/react-query';
import { getCategoriesByCafe } from '@/lib/db/services/categoryService';
import { ServiceResult } from '@/lib/db/types';

type CategoryAdminSelect = {
  id: string;
  name: string;
  description: string | null;
  icon: string | null;
  color: string | null;
  sort_order: number | null;
  is_active: boolean | null;
  deleted_at: string | null;
  created_at: string | null;
  updated_at: string | null;
};

/**
 * Hook to fetch categories for a specific cafe
 * @param cafeId - The UUID of the cafe
 * @returns React Query result with categories data
 */
export function useCategories(cafeId: string): UseQueryResult<CategoryAdminSelect[], Error> {
  return useQuery({
    queryKey: ['categories', cafeId],
    queryFn: async () => {
      const result: ServiceResult<CategoryAdminSelect[]> = await getCategoriesByCafe(cafeId);
      
      if (!result.ok) {
        throw new Error(result.error.message);
      }
      
      return result.data;
    },
    enabled: !!cafeId, // Only run query if cafeId is provided
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
}
