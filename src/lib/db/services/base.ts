/**
 * Base database query wrapper for consistent error handling
 * Wraps Supabase queries and throws errors instead of returning null/error objects
 */

export async function executeQuery<T>(
  queryPromise: PromiseLike<{ data: T | null; error: any }>
): Promise<T> {
  const { data, error } = await queryPromise;
  if (error) {
    console.error('[Supabase Error]', error.message, error.details);
    throw new Error(`DB operation failed: ${error.message}`);
  }
  if (data === null) {
    throw new Error('DB operation returned null — check RLS policies');
  }
  return data;
}
