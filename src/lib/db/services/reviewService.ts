import { createClient } from '@/lib/supabase/client';
import { Database } from '@/types/supabase';
import { ServiceResult, ServiceError } from '../types';

type ReviewRow = Database['public']['Tables']['reviews']['Row'];

export interface CreateReviewInput {
  cafeId: string;
  orderId?: string;
  tableId?: string;
  rating: number;
  comment?: string;
}

/**
 * Get reviews for a cafe
 */
export async function getReviewsByCafe(cafeId: string): Promise<ServiceResult<ReviewRow[]>> {
  const supabase = createClient();

  const { data, error } = await supabase
    .from('reviews')
    .select('*')
    .eq('cafe_id', cafeId)
    .order('created_at', { ascending: false });

  if (error) {
    const serviceError: ServiceError = {
      code: 'DATABASE_ERROR',
      message: 'Değerlendirmeler getirilemedi',
      details: error.message,
    };
    return { ok: false, error: serviceError };
  }

  return { ok: true, data: data || [] };
}

/**
 * Create a new review
 */
export async function createReview(input: CreateReviewInput): Promise<ServiceResult<ReviewRow>> {
  const supabase = createClient();

  const { data, error } = await supabase
    .from('reviews')
    .insert({
      cafe_id: input.cafeId,
      order_id: input.orderId || null,
      table_id: input.tableId || null,
      rating: input.rating,
      comment: input.comment || null,
    })
    .select()
    .single();

  if (error) {
    const serviceError: ServiceError = {
      code: 'DATABASE_ERROR',
      message: 'Değerlendirme oluşturulamadı',
      details: error.message,
    };
    return { ok: false, error: serviceError };
  }

  return { ok: true, data };
}

/**
 * Get average rating for a cafe
 */
export async function getAverageRating(cafeId: string): Promise<ServiceResult<{ average: number; count: number }>> {
  const supabase = createClient();

  const { data, error } = await supabase
    .from('reviews')
    .select('rating')
    .eq('cafe_id', cafeId);

  if (error) {
    const serviceError: ServiceError = {
      code: 'DATABASE_ERROR',
      message: 'Ortalama puan hesaplanamadı',
      details: error.message,
    };
    return { ok: false, error: serviceError };
  }

  if (!data || data.length === 0) {
    return { ok: true, data: { average: 0, count: 0 } };
  }

  const total = data.reduce((sum, review) => sum + review.rating, 0);
  const average = total / data.length;

  return { ok: true, data: { average, count: data.length } };
}
