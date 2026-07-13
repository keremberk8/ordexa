import { createClient } from '@/lib/supabase/client';
import { Database } from '@/types/supabase';
import { ServiceResult, ServiceError } from '../types';

// Types
type CafeRow = Database['public']['Tables']['cafes']['Row'];
type ProfileRow = Database['public']['Tables']['profiles']['Row'];

export interface LoginInput {
  username: string;
  password: string;
}

export interface ChangePasswordInput {
  cafeId: string;
  currentPassword: string;
  newPassword: string;
}

export interface CreateCafeInput {
  slug: string;
  name: string;
  initialPassword: string;
}

export interface LoginResult {
  success: boolean;
  role: 'super_admin' | 'cafe_admin' | null;
  cafeId?: string;
  cafeSlug?: string;
  firstLogin?: boolean;
  profileId?: string;
}

// Super admin credentials (hardcoded for demo)
const SUPER_ADMIN_USERNAME = 'admin';
const SUPER_ADMIN_PASSWORD = 'admin';

/**
 * Login with username and password
 */
export async function login(input: LoginInput): Promise<ServiceResult<LoginResult>> {
  const supabase = createClient();

  // Check for super admin
  if (input.username === SUPER_ADMIN_USERNAME && input.password === SUPER_ADMIN_PASSWORD) {
    return {
      ok: true,
      data: {
        success: true,
        role: 'super_admin',
      },
    };
  }

  // For cafe login, we need to find the cafe by slug (username)
  const { data: cafe, error: cafeError } = await supabase
    .from('cafes')
    .select('id, slug, initial_password, is_paid')
    .eq('slug', input.username)
    .single();

  if (cafeError || !cafe) {
    console.error('Cafe lookup error:', cafeError);
    const serviceError: ServiceError = {
      code: 'INVALID_CREDENTIALS',
      message: 'Geçersiz kullanıcı adı veya şifre',
    };
    return { ok: false, error: serviceError };
  }

  // Check if password matches initial password
  if (input.password !== cafe.initial_password) {
    console.error('Password mismatch');
    const serviceError: ServiceError = {
      code: 'INVALID_CREDENTIALS',
      message: 'Geçersiz kullanıcı adı veya şifre',
    };
    return { ok: false, error: serviceError };
  }

  // Check if cafe is paid
  if (!cafe.is_paid) {
    const serviceError: ServiceError = {
      code: 'PAYMENT_REQUIRED',
      message: 'Lütfen ödeme yapın',
    };
    return { ok: false, error: serviceError };
  }

  // Find or create profile for this cafe
  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('*')
    .eq('cafe_id', cafe.id)
    .eq('role', 'cafe_admin')
    .single();

  if (profileError || !profile) {
    console.log('Profile not found, creating new profile');
    // Create profile if it doesn't exist
    const { data: newProfile, error: createError } = await supabase
      .from('profiles')
      .insert({
        id: crypto.randomUUID(),
        email: `${cafe.slug}@cafe.local`,
        cafe_id: cafe.id,
        role: 'cafe_admin',
        password: cafe.initial_password,
        first_login: false,
      })
      .select()
      .single();

    if (createError || !newProfile) {
      console.error('Profile creation error:', createError);
      const serviceError: ServiceError = {
        code: 'DATABASE_ERROR',
        message: 'Profil oluşturulamadı',
        details: createError?.message,
      };
      return { ok: false, error: serviceError };
    }

    return {
      ok: true,
      data: {
        success: true,
        role: 'cafe_admin',
        cafeId: cafe.id,
        cafeSlug: cafe.slug,
        firstLogin: false,
        profileId: newProfile.id,
      },
    };
  }

  return {
    ok: true,
    data: {
      success: true,
      role: 'cafe_admin',
      cafeId: cafe.id,
      cafeSlug: cafe.slug,
      firstLogin: profile.first_login,
      profileId: profile.id,
    },
  };
}

/**
 * Change password for cafe admin
 */
export async function changePassword(input: ChangePasswordInput): Promise<ServiceResult<void>> {
  const supabase = createClient();

  // Get current profile
  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('*')
    .eq('cafe_id', input.cafeId)
    .eq('role', 'admin')
    .single();

  if (profileError || !profile) {
    const serviceError: ServiceError = {
      code: 'NOT_FOUND',
      message: 'Profil bulunamadı',
    };
    return { ok: false, error: serviceError };
  }

  // Verify current password
  if (profile.password !== input.currentPassword) {
    const serviceError: ServiceError = {
      code: 'INVALID_PASSWORD',
      message: 'Mevcut şifre hatalı',
    };
    return { ok: false, error: serviceError };
  }

  // Update password in profile
  const { error: updateError } = await supabase
    .from('profiles')
    .update({
      password: input.newPassword,
      first_login: false,
    })
    .eq('id', profile.id);

  if (updateError) {
    const serviceError: ServiceError = {
      code: 'DATABASE_ERROR',
      message: 'Şifre güncellenemedi',
      details: updateError.message,
    };
    return { ok: false, error: serviceError };
  }

  // Update cafe initial password as well
  const { error: cafeUpdateError } = await supabase
    .from('cafes')
    .update({
      initial_password: input.newPassword,
    })
    .eq('id', input.cafeId);

  if (cafeUpdateError) {
    const serviceError: ServiceError = {
      code: 'DATABASE_ERROR',
      message: 'Kafe şifresi güncellenemedi',
      details: cafeUpdateError.message,
    };
    return { ok: false, error: serviceError };
  }

  return { ok: true, data: undefined };
}

/**
 * Get all cafes (for super admin)
 */
export async function getAllCafes(): Promise<ServiceResult<CafeRow[]>> {
  const supabase = createClient();

  const { data, error } = await supabase
    .from('cafes')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    const serviceError: ServiceError = {
      code: 'DATABASE_ERROR',
      message: 'Kafeler getirilemedi',
      details: error.message,
    };
    return { ok: false, error: serviceError };
  }

  return { ok: true, data: data || [] };
}

/**
 * Create new cafe (for super admin)
 */
export async function createCafe(input: CreateCafeInput): Promise<ServiceResult<CafeRow>> {
  const supabase = createClient();

  const { data, error } = await supabase
    .from('cafes')
    .insert({
      slug: input.slug,
      name: input.name,
      initial_password: input.initialPassword,
      is_paid: true,
    })
    .select()
    .single();

  if (error) {
    const serviceError: ServiceError = {
      code: 'DATABASE_ERROR',
      message: 'Kafe oluşturulamadı',
      details: error.message,
    };
    return { ok: false, error: serviceError };
  }

  return { ok: true, data };
}

/**
 * Toggle cafe status (active/inactive)
 */
export async function toggleCafeStatus(cafeId: string, isActive: boolean): Promise<ServiceResult<void>> {
  const supabase = createClient();

  const { error } = await supabase
    .from('cafes')
    .update({ is_active: isActive })
    .eq('id', cafeId);

  if (error) {
    const serviceError: ServiceError = {
      code: 'DATABASE_ERROR',
      message: 'Kafe durumu güncellenemedi',
      details: error.message,
    };
    return { ok: false, error: serviceError };
  }

  return { ok: true, data: undefined };
}

/**
 * Get cafe by slug
 */
export async function getCafeBySlug(slug: string): Promise<ServiceResult<CafeRow>> {
  const supabase = createClient();

  const { data, error } = await supabase
    .from('cafes')
    .select('*')
    .eq('slug', slug)
    .single();

  if (error) {
    const serviceError: ServiceError = {
      code: 'NOT_FOUND',
      message: 'Kafe bulunamadı',
    };
    return { ok: false, error: serviceError };
  }

  return { ok: true, data };
}
