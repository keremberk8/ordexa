import { createClient } from '@/lib/supabase/client';
import { Database } from '@/types/supabase';
import { ServiceResult, ServiceError } from '../types';

type ServiceCallRow = Database['public']['Tables']['service_calls']['Row'];

export interface CreateServiceCallInput {
  cafeId: string;
  tableId: string;
  callType: 'garson' | 'hesap_nakit' | 'hesap_kart';
}

export interface UpdateServiceCallInput {
  id: string;
  status: 'pending' | 'acknowledged' | 'completed';
}

/**
 * Create a new service call
 */
export async function createServiceCall(input: CreateServiceCallInput): Promise<ServiceResult<ServiceCallRow>> {
  const supabase = createClient();

  const { data, error } = await supabase
    .from('service_calls')
    .insert({
      cafe_id: input.cafeId,
      table_id: input.tableId,
      call_type: input.callType,
      status: 'pending',
    })
    .select()
    .single();

  if (error) {
    const serviceError: ServiceError = {
      code: 'DATABASE_ERROR',
      message: 'Servis çağrısı oluşturulamadı',
      details: error.message,
    };
    return { ok: false, error: serviceError };
  }

  return { ok: true, data };
}

/**
 * Get pending service calls for a cafe
 */
export async function getPendingServiceCalls(cafeId: string): Promise<ServiceResult<ServiceCallRow[]>> {
  const supabase = createClient();

  const { data, error } = await supabase
    .from('service_calls')
    .select('*, tables(table_number, name)')
    .eq('cafe_id', cafeId)
    .eq('status', 'pending')
    .eq('is_resolved', false)
    .order('created_at', { ascending: false });

  if (error) {
    const serviceError: ServiceError = {
      code: 'DATABASE_ERROR',
      message: 'Servis çağrıları getirilemedi',
      details: error.message,
    };
    return { ok: false, error: serviceError };
  }

  return { ok: true, data: data || [] };
}

/**
 * Update service call status
 */
export async function updateServiceCall(input: UpdateServiceCallInput): Promise<ServiceResult<void>> {
  const supabase = createClient();

  const updateData: any = { status: input.status };
  if (input.status === 'acknowledged') {
    updateData.acknowledged_at = new Date().toISOString();
  } else if (input.status === 'completed') {
    updateData.completed_at = new Date().toISOString();
  }

  const { error } = await supabase
    .from('service_calls')
    .update(updateData)
    .eq('id', input.id);

  if (error) {
    const serviceError: ServiceError = {
      code: 'DATABASE_ERROR',
      message: 'Servis çağrısı güncellenemedi',
      details: error.message,
    };
    return { ok: false, error: serviceError };
  }

  return { ok: true, data: undefined };
}

/**
 * Get call type label
 */
export function getCallTypeLabel(callType: string): string {
  switch (callType) {
    case 'garson':
      return 'Garson Çağır';
    case 'hesap_nakit':
      return 'Hesap İste (Nakit)';
    case 'hesap_kart':
      return 'Hesap İste (Kredi Kartı)';
    default:
      return 'Bilinmiyor';
  }
}

/**
 * Get call type icon
 */
export function getCallTypeIcon(callType: string): string {
  switch (callType) {
    case 'garson':
      return '🔔';
    case 'hesap_nakit':
      return '💵';
    case 'hesap_kart':
      return '💳';
    default:
      return '📞';
  }
}
