import { createClient } from '@/lib/supabase/client';
import { Database } from '@/types/supabase';
import { ServiceResult, ServiceError } from '../types';

type ServiceCallRow = Database['public']['Tables']['service_calls']['Row'];

export interface CreateServiceCallInput {
  cafeId?: string; // support legacy key name
  branchId?: string;
  tableId: string;
  callType: 'garson' | 'hesap_nakit' | 'hesap_kart' | 'waiter' | 'bill_cash' | 'bill_card';
}

export interface UpdateServiceCallInput {
  id: string;
  status: 'pending' | 'active' | 'completed' | 'cancelled';
}

/**
 * Create a new service call
 */
export async function createServiceCall(input: CreateServiceCallInput): Promise<ServiceResult<ServiceCallRow>> {
  const supabase = createClient();
  const targetBranchId = input.branchId || input.cafeId;

  if (!targetBranchId) {
    return { ok: false, error: { code: 'VALIDATION_ERROR', message: 'Branch ID is required' } };
  }

  // Map frontend input values to backend schema values
  let mappedType = input.callType;
  if (mappedType === 'garson') mappedType = 'waiter';
  if (mappedType === 'hesap_nakit') mappedType = 'bill_cash';
  if (mappedType === 'hesap_kart') mappedType = 'bill_card';

  try {
    const { data, error } = await supabase
      .from('service_calls')
      .insert({
        branch_id: targetBranchId,
        table_id: input.tableId,
        type: mappedType,
        status: 'pending',
      })
      .select()
      .single();

    if (error) {
      throw error;
    }

    return { ok: true, data };
  } catch (error: any) {
    const serviceError: ServiceError = {
      code: 'DATABASE_ERROR',
      message: 'Servis çağrısı oluşturulamadı',
      details: error.message,
    };
    return { ok: false, error: serviceError };
  }
}

/**
 * Get pending service calls for a branch
 */
export async function getPendingServiceCalls(branchId: string): Promise<ServiceResult<any[]>> {
  const supabase = createClient();

  try {
    const { data, error } = await supabase
      .from('service_calls')
      .select('id, branch_id, table_id, type, status, created_at, tables(table_number, name)')
      .eq('branch_id', branchId)
      .eq('status', 'pending')
      .order('created_at', { ascending: false });

    if (error) {
      throw error;
    }

    return { ok: true, data: data || [] };
  } catch (error: any) {
    const serviceError: ServiceError = {
      code: 'DATABASE_ERROR',
      message: 'Servis çağrıları getirilemedi',
      details: error.message,
    };
    return { ok: false, error: serviceError };
  }
}

/**
 * Update service call status
 */
export async function updateServiceCall(input: UpdateServiceCallInput): Promise<ServiceResult<void>> {
  const supabase = createClient();

  try {
    const { error } = await supabase
      .from('service_calls')
      .update({ status: input.status, updated_at: new Date().toISOString() })
      .eq('id', input.id);

    if (error) {
      throw error;
    }

    return { ok: true, data: undefined };
  } catch (error: any) {
    const serviceError: ServiceError = {
      code: 'DATABASE_ERROR',
      message: 'Servis çağrısı güncellenemedi',
      details: error.message,
    };
    return { ok: false, error: serviceError };
  }
}

/**
 * Get call type label
 */
export function getCallTypeLabel(callType: string): string {
  switch (callType) {
    case 'garson':
    case 'waiter':
      return 'Garson Çağır';
    case 'hesap_nakit':
    case 'bill_cash':
      return 'Hesap İste (Nakit)';
    case 'hesap_kart':
    case 'bill_card':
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
    case 'waiter':
      return '🔔';
    case 'hesap_nakit':
    case 'bill_cash':
      return '💵';
    case 'hesap_kart':
    case 'bill_card':
      return '💳';
    default:
      return '📞';
  }
}
