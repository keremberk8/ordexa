import { createClient } from '@/lib/supabase/client';
import { Database } from '@/types/supabase';
import { ServiceResult, ServiceError } from '../types';

type CouponRow = Database['public']['Tables']['coupons']['Row'];

export interface CreateCouponInput {
  cafeId: string;
  code: string;
  discountType: 'fixed' | 'percentage';
  discountValue: number;
  minOrderAmount?: number;
  maxDiscountAmount?: number;
  usageLimit?: number;
  validFrom?: string;
  validUntil?: string;
}

export interface ValidateCouponInput {
  cafeId: string;
  code: string;
  orderAmount: number;
}

export interface CouponDiscount {
  discountAmount: number;
  finalAmount: number;
  coupon: CouponRow;
}

/**
 * Get coupons for a cafe
 */
export async function getCouponsByCafe(cafeId: string): Promise<ServiceResult<CouponRow[]>> {
  const supabase = createClient();

  const { data, error } = await supabase
    .from('coupons')
    .select('*')
    .eq('cafe_id', cafeId)
    .order('created_at', { ascending: false });

  if (error) {
    const serviceError: ServiceError = {
      code: 'DATABASE_ERROR',
      message: 'Kuponlar getirilemedi',
      details: error.message,
    };
    return { ok: false, error: serviceError };
  }

  return { ok: true, data: data || [] };
}

/**
 * Create a new coupon
 */
export async function createCoupon(input: CreateCouponInput): Promise<ServiceResult<CouponRow>> {
  const supabase = createClient();

  const { data, error } = await supabase
    .from('coupons')
    .insert({
      cafe_id: input.cafeId,
      code: input.code.toUpperCase(),
      discount_type: input.discountType,
      discount_value: input.discountValue,
      min_order_amount: input.minOrderAmount || 0,
      max_discount_amount: input.maxDiscountAmount || null,
      usage_limit: input.usageLimit || null,
      valid_from: input.validFrom || null,
      valid_until: input.validUntil || null,
    })
    .select()
    .single();

  if (error) {
    const serviceError: ServiceError = {
      code: 'DATABASE_ERROR',
      message: 'Kupon oluşturulamadı',
      details: error.message,
    };
    return { ok: false, error: serviceError };
  }

  return { ok: true, data };
}

/**
 * Validate and calculate coupon discount
 */
export async function validateCoupon(input: ValidateCouponInput): Promise<ServiceResult<CouponDiscount>> {
  const supabase = createClient();

  const { data: coupon, error } = await supabase
    .from('coupons')
    .select('*')
    .eq('cafe_id', input.cafeId)
    .eq('code', input.code.toUpperCase())
    .eq('is_active', true)
    .single();

  if (error || !coupon) {
    const serviceError: ServiceError = {
      code: 'INVALID_COUPON',
      message: 'Geçersiz kupon kodu',
    };
    return { ok: false, error: serviceError };
  }

  // Check if order meets minimum amount
  if (coupon.min_order_amount && input.orderAmount < coupon.min_order_amount) {
    const serviceError: ServiceError = {
      code: 'MIN_ORDER_NOT_MET',
      message: `Minimum sipariş tutarı: ${coupon.min_order_amount} ₺`,
    };
    return { ok: false, error: serviceError };
  }

  // Check if coupon is within valid date range
  const now = new Date();
  if (coupon.valid_from && new Date(coupon.valid_from) > now) {
    const serviceError: ServiceError = {
      code: 'COUPON_NOT_STARTED',
      message: 'Kupon henüz geçerli değil',
    };
    return { ok: false, error: serviceError };
  }

  if (coupon.valid_until && new Date(coupon.valid_until) < now) {
    const serviceError: ServiceError = {
      code: 'COUPON_EXPIRED',
      message: 'Kupon süresi dolmuş',
    };
    return { ok: false, error: serviceError };
  }

  // Check usage limit
  if (coupon.usage_limit && coupon.used_count >= coupon.usage_limit) {
    const serviceError: ServiceError = {
      code: 'USAGE_LIMIT_EXCEEDED',
      message: 'Kupon kullanım limiti dolmuş',
    };
    return { ok: false, error: serviceError };
  }

  // Calculate discount
  let discountAmount = 0;
  if (coupon.discount_type === 'fixed') {
    discountAmount = coupon.discount_value;
  } else {
    discountAmount = (input.orderAmount * coupon.discount_value) / 100;
  }

  // Apply max discount limit
  if (coupon.max_discount_amount && discountAmount > coupon.max_discount_amount) {
    discountAmount = coupon.max_discount_amount;
  }

  // Ensure discount doesn't exceed order amount
  if (discountAmount > input.orderAmount) {
    discountAmount = input.orderAmount;
  }

  const finalAmount = input.orderAmount - discountAmount;

  return {
    ok: true,
    data: {
      discountAmount,
      finalAmount,
      coupon,
    },
  };
}

/**
 * Increment coupon usage count
 */
export async function incrementCouponUsage(couponId: string): Promise<ServiceResult<void>> {
  const supabase = createClient();

  // First get current count
  const { data: currentData } = await supabase
    .from('coupons')
    .select('used_count')
    .eq('id', couponId)
    .single();

  const currentCount = currentData?.used_count || 0;

  const { error } = await supabase
    .from('coupons')
    .update({ used_count: currentCount + 1 })
    .eq('id', couponId);

  if (error) {
    const serviceError: ServiceError = {
      code: 'DATABASE_ERROR',
      message: 'Kupon kullanımı güncellenemedi',
      details: error.message,
    };
    return { ok: false, error: serviceError };
  }

  return { ok: true, data: undefined };
}

/**
 * Delete a coupon (soft delete by setting is_active to false)
 */
export async function deleteCoupon(couponId: string): Promise<ServiceResult<void>> {
  const supabase = createClient();

  const { error } = await supabase
    .from('coupons')
    .update({ is_active: false })
    .eq('id', couponId);

  if (error) {
    const serviceError: ServiceError = {
      code: 'DATABASE_ERROR',
      message: 'Kupon silinemedi',
      details: error.message,
    };
    return { ok: false, error: serviceError };
  }

  return { ok: true, data: undefined };
}
