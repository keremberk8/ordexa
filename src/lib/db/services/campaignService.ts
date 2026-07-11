import { createClient } from '@/lib/supabase/client';
import { Database } from '@/types/supabase';
import { ServiceResult, ServiceError } from '../types';

type CampaignRow = Database['public']['Tables']['campaigns']['Row'];

export interface CreateCampaignInput {
  cafeId: string;
  title: string;
  description?: string | null;
  image_url?: string | null;
  icon?: string;
  discount_percentage?: number;
  discount_price?: number;
  is_active?: boolean;
  sort_order?: number;
  products?: Array<{
    product_id: string;
    discount_percentage?: number;
    discount_price?: number;
  }>;
}

export interface UpdateCampaignInput {
  title?: string;
  description?: string | null;
  image_url?: string | null;
  icon?: string;
  is_active?: boolean;
  sort_order?: number;
  products?: Array<{
    product_id: string;
    discount_percentage?: number;
    discount_price?: number;
  }>;
}

/**
 * Get campaigns for a cafe
 */
export async function getCampaignsByCafe(cafeId: string): Promise<ServiceResult<CampaignRow[]>> {
  const supabase = createClient();

  const { data, error } = await supabase
    .from('campaigns')
    .select('*')
    .eq('cafe_id', cafeId)
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: false });

  if (error) {
    const serviceError: ServiceError = {
      code: 'DATABASE_ERROR',
      message: 'Kampanyalar getirilemedi',
      details: error.message,
    };
    return { ok: false, error: serviceError };
  }

  return { ok: true, data: data || [] };
}

/**
 * Create a new campaign
 */
export async function createCampaign(input: CreateCampaignInput): Promise<ServiceResult<CampaignRow>> {
  const supabase = createClient();

  const { data, error } = await supabase
    .from('campaigns')
    .insert({
      cafe_id: input.cafeId,
      title: input.title,
      description: input.description || null,
      image_url: input.image_url || null,
      icon: input.icon || '🎉',
      is_active: input.is_active !== undefined ? input.is_active : true,
      sort_order: input.sort_order || 0,
      // @ts-ignore - products field exists in DB but not in types yet
      products: input.products || [],
    })
    .select()
    .single();

  if (error) {
    const serviceError: ServiceError = {
      code: 'DATABASE_ERROR',
      message: 'Kampanya oluşturulamadı',
      details: error.message,
    };
    return { ok: false, error: serviceError };
  }

  return { ok: true, data };
}

/**
 * Update a campaign
 */
export async function updateCampaign(campaignId: string, input: UpdateCampaignInput): Promise<ServiceResult<CampaignRow>> {
  const supabase = createClient();

  const { data, error } = await supabase
    .from('campaigns')
    .update(input as any)
    .eq('id', campaignId)
    .select()
    .single();

  if (error) {
    const serviceError: ServiceError = {
      code: 'DATABASE_ERROR',
      message: 'Kampanya güncellenemedi',
      details: error.message,
    };
    return { ok: false, error: serviceError };
  }

  return { ok: true, data };
}

/**
 * Delete a campaign (soft delete by setting is_active to false)
 */
export async function deleteCampaign(campaignId: string): Promise<ServiceResult<void>> {
  const supabase = createClient();

  const { error } = await supabase
    .from('campaigns')
    .update({ is_active: false })
    .eq('id', campaignId);

  if (error) {
    const serviceError: ServiceError = {
      code: 'DATABASE_ERROR',
      message: 'Kampanya silinemedi',
      details: error.message,
    };
    return { ok: false, error: serviceError };
  }

  return { ok: true, data: undefined };
}
