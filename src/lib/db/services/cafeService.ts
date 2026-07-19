import { z } from 'zod';
import { createClient } from '@/lib/supabase/client';
import { Database } from '@/types/supabase';
import { ServiceResult, ServiceError } from '../types';
import { executeQuery } from './base';

// Zod schema for cafeId validation
const CafeIdSchema = z.string().uuid('Invalid branch ID format');

// Cafe type from database (linked to branches table)
type BranchRow = Database['public']['Tables']['branches']['Row'];

// Selected fields for public queries
export type CafePublicSelect = Pick<
  BranchRow,
  'id' | 'name' | 'slug' | 'description' | 'address' | 'phone' | 'email' | 'logo_url' | 'cover_image_url' | 'currency' | 'tax_rate' | 'show_tax' | 'is_active' | 'settings'
>;

// Selected fields for admin queries
export type CafeAdminSelect = Pick<
  BranchRow,
  'id' | 'name' | 'slug' | 'description' | 'address' | 'phone' | 'email' | 'logo_url' | 'cover_image_url' | 'currency' | 'tax_rate' | 'show_tax' | 'is_active' | 'is_paid' | 'created_at' | 'updated_at'
>;

/**
 * Get branch by slug (for dynamic routing)
 */
export async function getCafeBySlug(slug: string): Promise<ServiceResult<CafePublicSelect>> {
  if (!slug || slug.trim() === '') {
    const error: ServiceError = {
      code: 'VALIDATION_ERROR',
      message: 'Branch slug is required',
      details: null,
    };
    return { ok: false, error };
  }

  try {
    const supabase = createClient();

    const data = await executeQuery<CafePublicSelect>(
      supabase
        .from('branches')
        .select('id, name, slug, description, address, phone, email, logo_url, cover_image_url, currency, tax_rate, show_tax, is_active, settings')
        .eq('slug', slug)
        .eq('is_active', true)
        .single()
    );

    return { ok: true, data };
  } catch (error) {
    const serviceError: ServiceError = {
      code: 'DATABASE_ERROR',
      message: error instanceof Error ? error.message : 'Failed to fetch branch',
      details: error instanceof Error ? error.message : String(error),
    };
    return { ok: false, error: serviceError };
  }
}

/**
 * Get branch by ID
 */
export async function getCafeById(cafeId: string): Promise<ServiceResult<CafePublicSelect>> {
  const validationResult = CafeIdSchema.safeParse(cafeId);
  
  if (!validationResult.success) {
    const error: ServiceError = {
      code: 'VALIDATION_ERROR',
      message: 'Invalid branch ID format',
      details: validationResult.error.errors,
    };
    return { ok: false, error };
  }

  try {
    const supabase = createClient();

    const data = await executeQuery<CafePublicSelect>(
      supabase
        .from('branches')
        .select('id, name, slug, description, address, phone, email, logo_url, cover_image_url, currency, tax_rate, show_tax, is_active, settings')
        .eq('id', cafeId)
        .eq('is_active', true)
        .single()
    );

    return { ok: true, data };
  } catch (error) {
    const serviceError: ServiceError = {
      code: 'DATABASE_ERROR',
      message: error instanceof Error ? error.message : 'Failed to fetch branch',
      details: error instanceof Error ? error.message : String(error),
    };
    return { ok: false, error: serviceError };
  }
}

/**
 * Get branch by ID or slug (smart detection)
 */
export async function getCafeByIdOrSlug(identifier: string): Promise<ServiceResult<CafePublicSelect>> {
  if (!identifier || identifier.trim() === '') {
    const error: ServiceError = {
      code: 'VALIDATION_ERROR',
      message: 'Branch identifier is required',
      details: null,
    };
    return { ok: false, error };
  }

  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  const isUUID = uuidRegex.test(identifier);

  try {
    const supabase = createClient();
    let data: CafePublicSelect;

    if (isUUID) {
      data = await executeQuery<CafePublicSelect>(
        supabase
          .from('branches')
          .select('id, name, slug, description, address, phone, email, logo_url, cover_image_url, currency, tax_rate, show_tax, is_active, settings')
          .eq('id', identifier)
          .single()
      );
    } else {
      data = await executeQuery<CafePublicSelect>(
        supabase
          .from('branches')
          .select('id, name, slug, description, address, phone, email, logo_url, cover_image_url, currency, tax_rate, show_tax, is_active, settings')
          .eq('slug', identifier)
          .single()
      );
    }

    return { ok: true, data };
  } catch (error) {
    const serviceError: ServiceError = {
      code: 'DATABASE_ERROR',
      message: isUUID ? 'Branch not found by ID' : 'Branch not found by slug',
      details: error instanceof Error ? error.message : String(error),
    };
    return { ok: false, error: serviceError };
  }
}

/**
 * Update branch by ID
 */
export async function updateCafe(cafeId: string, updates: {
  name?: string;
  description?: string | null;
  address?: string | null;
  phone?: string | null;
  email?: string | null;
  logo_url?: string | null;
  cover_image_url?: string | null;
  currency?: string;
  tax_rate?: number;
  show_tax?: boolean;
  is_active?: boolean;
  settings?: any;
}): Promise<ServiceResult<CafePublicSelect>> {
  const validationResult = CafeIdSchema.safeParse(cafeId);
  
  if (!validationResult.success) {
    const error: ServiceError = {
      code: 'VALIDATION_ERROR',
      message: 'Invalid branch ID format',
      details: validationResult.error.errors,
    };
    return { ok: false, error };
  }

  try {
    const supabase = createClient();

    const data = await executeQuery<CafePublicSelect>(
      supabase
        .from('branches')
        .update(updates)
        .eq('id', cafeId)
        .select('id, name, slug, description, address, phone, email, logo_url, cover_image_url, currency, tax_rate, show_tax, is_active, settings')
        .single()
    );

    return { ok: true, data };
  } catch (error) {
    const serviceError: ServiceError = {
      code: 'DATABASE_ERROR',
      message: error instanceof Error ? error.message : 'Failed to update branch',
      details: error instanceof Error ? error.message : String(error),
    };
    return { ok: false, error: serviceError };
  }
}

interface TableFetchResult {
  id: string;
  table_number: string;
  name: string | null;
  capacity: number | null;
  location: string | null;
  branch_id: string;
  public_token: string;
}

/**
 * Get table by branch slug and table number
 */
export async function getTableByCafeSlugAndTableNumber(cafeSlug: string, tableNumber: string): Promise<ServiceResult<TableFetchResult>> {
  if (!cafeSlug || cafeSlug.trim() === '') {
    const error: ServiceError = {
      code: 'VALIDATION_ERROR',
      message: 'Branch slug is required',
      details: null,
    };
    return { ok: false, error };
  }

  if (!tableNumber || tableNumber.trim() === '') {
    const error: ServiceError = {
      code: 'VALIDATION_ERROR',
      message: 'Table number is required',
      details: null,
    };
    return { ok: false, error };
  }

  try {
    const supabase = createClient();

    const branchData = await executeQuery<{ id: string }>(
      supabase
        .from('branches')
        .select('id')
        .eq('slug', cafeSlug)
        .eq('is_active', true)
        .single()
    );

    if (!branchData) {
      throw new Error('Branch not found');
    }

    const tableData = await executeQuery<TableFetchResult>(
      supabase
        .from('tables')
        .select('id, table_number, name, capacity, location, branch_id, public_token')
        .eq('branch_id', branchData.id)
        .eq('table_number', tableNumber)
        .eq('is_active', true)
        .single()
    );

    return { ok: true, data: tableData };
  } catch (error) {
    const serviceError: ServiceError = {
      code: 'DATABASE_ERROR',
      message: error instanceof Error ? error.message : 'Failed to fetch table',
      details: error instanceof Error ? error.message : String(error),
    };
    return { ok: false, error: serviceError };
  }
}
