import { createClient } from '@/lib/supabase/client';

/**
 * Generate a unique token for a table
 * Format: {branchId_short}-{table_number}-{random_string}
 */
export function generateTableToken(branchId: string, tableNumber: string): string {
  // Take first 8 chars of branch ID
  const branchShort = branchId.substring(0, 8);
  // Generate random 6-character string
  const random = Math.random().toString(36).substring(2, 8);
  return `${branchShort}-${tableNumber}-${random}`.toUpperCase();
}

/**
 * Validate a table token and return branch and table info
 */
export async function validateTableToken(token: string): Promise<{
  valid: boolean;
  branchId?: string;
  tableId?: string;
  tableNumber?: string;
  error?: string;
}> {
  try {
    const supabase = createClient();

    if (!token || token.trim() === '') {
      return { valid: false, error: 'Invalid token format' };
    }

    // Query directly by unique qr_token (avoids invalid UUID ILIKE queries)
    const { data: table, error } = await supabase
      .from('tables')
      .select('id, branch_id, table_number, qr_token, is_active, branches!inner(id, slug)')
      .eq('qr_token', token)
      .eq('is_active', true)
      .maybeSingle();

    if (error || !table) {
      return { valid: false, error: 'Table not found' };
    }

    return {
      valid: true,
      branchId: table.branch_id,
      tableId: table.id,
      tableNumber: table.table_number,
    };
  } catch (error) {
    console.error('Token validation error:', error);
    return { valid: false, error: 'Validation failed' };
  }
}

/**
 * Generate and assign a token to a table
 */
export async function assignTableToken(tableId: string): Promise<{
  success: boolean;
  token?: string;
  error?: string;
}> {
  try {
    const supabase = createClient();
    
    // Get table info
    const { data: table, error: fetchError } = await supabase
      .from('tables')
      .select('*, branches!inner(id)')
      .eq('id', tableId)
      .single();
    
    if (fetchError || !table) {
      return { success: false, error: 'Table not found' };
    }
    
    // Generate token
    const token = generateTableToken(table.branch_id, table.table_number);
    
    // Update table with token
    const { error: updateError } = await supabase
      .from('tables')
      .update({ qr_token: token })
      .eq('id', tableId);
    
    if (updateError) {
      return { success: false, error: updateError.message };
    }
    
    return { success: true, token };
  } catch (error) {
    console.error('Token assignment error:', error);
    return { success: false, error: 'Assignment failed' };
  }
}
