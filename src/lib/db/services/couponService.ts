import { createClient } from '@/lib/supabase/client';
import { Database } from '@/types/supabase';
import { ServiceResult, ServiceError } from '../types';

type CouponRow = Database['public']['Tables']['coupons']['Row'];

export interface CreateCouponInput {
  cafeId?: string; // support legacy key name
  branchId?: string;
  code: string;
  discountAmount: number;
  minOrderAmount?: number;
  maxUsages?: number;
  expiryDate?: string;
}

export interface ValidateCouponInput {
  cafeId?: string;
  branchId?: string;
  code: string;
  orderAmount: number;
}

export interface CouponDiscount {
  discountAmount: number;
  finalAmount: number;
  coupon: CouponRow;
}

/**
 * Get coupons for a branch
 */
export async function getCouponsByCafe(branchId: string): Promise<ServiceResult<CouponRow[]>> {
  const supabase = createClient();

  const { data, error } = await supabase
    .from('coupons')
    .select('*')
    .eq('branch_id', branchId)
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
  const targetBranchId = input.branchId || input.cafeId;

  if (!targetBranchId) {
    return { ok: false, error: { code: 'VALIDATION_ERROR', message: 'Branch ID is required' } };
  }

  const { data, error } = await supabase
    .from('coupons')
    .insert({
      branch_id: targetBranchId,
      code: input.code.toUpperCase(),
      discount_amount: input.discountAmount,
      min_order_amount: input.minOrderAmount || 0,
      max_usages: input.maxUsages || 100,
      expiry_date: input.expiryDate || null,
      is_active: true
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
  const targetBranchId = input.branchId || input.cafeId;

  if (!targetBranchId) {
    return { ok: false, error: { code: 'VALIDATION_ERROR', message: 'Branch ID is required' } };
  }

  const { data: coupon, error } = await supabase
    .from('coupons')
    .select('*')
    .eq('branch_id', targetBranchId)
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

  // Check if coupon is expired
  const now = new Date();
  if (coupon.expiry_date && new Date(coupon.expiry_date) < now) {
    const serviceError: ServiceError = {
      code: 'COUPON_EXPIRED',
      message: 'Kupon süresi dolmuş',
    };
    return { ok: false, error: serviceError };
  }

  // Check usage limit
  const usagesCount = coupon.usages_count || 0;
  const maxUsages = coupon.max_usages || 0;
  if (maxUsages > 0 && usagesCount >= maxUsages) {
    const serviceError: ServiceError = {
      code: 'USAGE_LIMIT_EXCEEDED',
      message: 'Kupon kullanım limiti dolmuş',
    };
    return { ok: false, error: serviceError };
  }

  // Calculate discount
  let discountAmount = Number(coupon.discount_amount);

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

  const { data: currentData } = await supabase
    .from('coupons')
    .select('usages_count')
    .eq('id', couponId)
    .single();

  const currentCount = currentData?.usages_count || 0;

  const { error } = await supabase
    .from('coupons')
    .update({ usages_count: currentCount + 1 })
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
 * Delete a coupon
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
