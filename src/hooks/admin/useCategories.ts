import { useQuery, UseQueryResult } from '@tanstack/react-query';
import { getCategoriesByCafe, CategoryAdminSelect } from '@/lib/db/services/categoryService';
import { ServiceResult } from '@/lib/db/types';

/**
 * Hook to fetch categories for a specific branch
 * @param branchId - The UUID of the branch
 * @returns React Query result with categories data
 */
export function useCategories(branchId: string): UseQueryResult<CategoryAdminSelect[], Error> {
  return useQuery({
    queryKey: ['categories', branchId],
    queryFn: async () => {
      const result = await getCategoriesByCafe(branchId);
      
      if (!result.ok) {
        throw new Error(result.error.message);
      }
      
      return result.data;
    },
    enabled: !!branchId,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
}
