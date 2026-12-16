'use server';

import { createClient } from '@/lib/supabase/server';
import { Database } from '@/types/supabase';
import { ServiceResult, ServiceError } from '../types';

// Types
type BranchRow = Database['public']['Tables']['branches']['Row'];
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
  initialPassword?: string;
}

export interface LoginResult {
  success: boolean;
  role: 'super_admin' | 'branch_admin' | null;
  branchId?: string;
  branchSlug?: string;
  firstLogin?: boolean;
  profileId?: string;
}

/**
 * Login using Supabase Auth
 */
export async function login(input: LoginInput): Promise<ServiceResult<LoginResult>> {
  const supabase = createClient();

  const rawUsername = input.username.trim();
  const candidates = rawUsername.includes('@')
    ? [rawUsername]
    : [`${rawUsername.toLowerCase()}@cafe.local`, `${rawUsername.toLowerCase()}@admin.com`];

  try {
    let authData: { user: any } | null = null;
    let authError: { message?: string } | null = null;

    for (const email of candidates) {
      const res = await supabase.auth.signInWithPassword({
        email,
        password: input.password,
      });
      if (!res.error && res.data.user) {
        authData = res.data;
        authError = null;
        break;
      }
      authError = res.error;
    }

    if (authError || !authData?.user) {
      const serviceError: ServiceError = {
        code: 'INVALID_CREDENTIALS',
        message: 'Geçersiz kullanıcı adı veya şifre',
        details: authError?.message || '',
      };
      return { ok: false, error: serviceError };
    }

    // Retrieve user profile
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', authData.user.id)
      .single();

    if (profileError || !profile) {
      const serviceError: ServiceError = {
        code: 'NOT_FOUND',
        message: 'Kullanıcı profili bulunamadı',
        details: profileError?.message || '',
      };
      return { ok: false, error: serviceError };
    }

    if (profile.role === 'super_admin' || profile.is_platform_admin) {
      return {
        ok: true,
        data: {
          success: true,
          role: 'super_admin',
          profileId: profile.id,
        },
      };
    }

    // Fetch user memberships to determine branch
    const { data: memberships } = await supabase
      .from('branch_memberships')
      .select('branch_id, branches(slug)')
      .eq('profile_id', profile.id)
      .limit(1);

    const membership = memberships?.[0];
    const branchId = membership?.branch_id;
    // @ts-ignore
    const branchSlug = membership?.branches?.slug || '';

    return {
      ok: true,
      data: {
        success: true,
        role: 'branch_admin',
        branchId: branchId,
        branchSlug: branchSlug,
        firstLogin: false,
        profileId: profile.id,
      },
    };
  } catch (error) {
    console.error('Login error:', error);
    const serviceError: ServiceError = {
      code: 'DATABASE_ERROR',
      message: error instanceof Error ? error.message : 'Giriş yapılamadı',
      details: String(error),
    };
    return { ok: false, error: serviceError };
  }
}

/**
 * Logout current admin user and clear Supabase session cookies
 */
export async function logout(): Promise<ServiceResult<void>> {
  try {
    const supabase = createClient();
    const { error } = await supabase.auth.signOut();
    if (error) {
      return {
        ok: false,
        error: {
          code: 'UNKNOWN_ERROR',
          message: error.message,
        },
      };
    }
    return { ok: true, data: undefined };
  } catch (error) {
    return {
      ok: false,
      error: {
        code: 'DATABASE_ERROR',
        message: error instanceof Error ? error.message : 'Çıkış yapılamadı',
        details: String(error),
      },
    };
  }
}

/**
 * Change password for authenticated admin
 */
export async function changePassword(input: ChangePasswordInput): Promise<ServiceResult<void>> {
  const supabase = createClient();

  try {
    const { data: sessionData } = await supabase.auth.getSession();
    if (!sessionData?.session?.user) {
      return {
        ok: false,
        error: {
          code: 'UNAUTHORIZED',
          message: 'Yetkisiz işlem',
        },
      };
    }

    const { error: updateError } = await supabase.auth.updateUser({
      password: input.newPassword
    });

    if (updateError) {
      return {
        ok: false,
        error: {
          code: 'PASSWORD_UPDATE_FAILED',
          message: updateError.message,
        },
      };
    }

    return { ok: true, data: undefined };
  } catch (error) {
    const serviceError: ServiceError = {
      code: 'DATABASE_ERROR',
      message: error instanceof Error ? error.message : 'Şifre güncellenemedi',
      details: String(error),
    };
    return { ok: false, error: serviceError };
  }
}

/**
 * Get all branches (mapped to cafes for legacy super admin)
 */
export async function getAllCafes(): Promise<ServiceResult<BranchRow[]>> {
  const supabase = createClient();

  try {
    const { data, error } = await supabase
      .from('branches')
      .select('*')
      .is('settings->deleted_at', null) // Soft-delete check inside settings or regular column
      .order('created_at', { ascending: false });

    if (error) {
      throw error;
    }

    return { ok: true, data: data || [] };
  } catch (error) {
    const serviceError: ServiceError = {
      code: 'DATABASE_ERROR',
      message: error instanceof Error ? error.message : 'Şubeler getirilemedi',
      details: String(error),
    };
    return { ok: false, error: serviceError };
  }
}

/**
 * Create a new organization and branch (mapped to cafes for legacy admin)
 */
export async function createCafe(input: CreateCafeInput): Promise<ServiceResult<BranchRow>> {
  const supabase = createClient();

  try {
    // 1. Create a default organization
    const { data: org, error: orgError } = await supabase
      .from('organizations')
      .insert({ name: `${input.name} Org` })
      .select('id')
      .single();

    if (orgError || !org) {
      throw new Error(`Failed to create organization: ${orgError?.message || ''}`);
    }

    // 2. Create the branch linked to organization
    const { data: branch, error: branchError } = await supabase
      .from('branches')
      .insert({
        organization_id: org.id,
        name: input.name,
        slug: input.slug,
        is_active: true,
        is_paid: true
      })
      .select()
      .single();

    if (branchError || !branch) {
      throw new Error(`Failed to create branch: ${branchError?.message || ''}`);
    }

    return { ok: true, data: branch };
  } catch (error) {
    const serviceError: ServiceError = {
      code: 'DATABASE_ERROR',
      message: error instanceof Error ? error.message : 'Şube oluşturulamadı',
      details: String(error),
    };
    return { ok: false, error: serviceError };
  }
}

/**
 * Toggle branch status (active/inactive)
 */
export async function toggleCafeStatus(branchId: string, isActive: boolean): Promise<ServiceResult<void>> {
  const supabase = createClient();

  try {
    const { error } = await supabase
      .from('branches')
      .update({ is_active: isActive })
      .eq('id', branchId);

    if (error) throw error;

    return { ok: true, data: undefined };
  } catch (error) {
    const serviceError: ServiceError = {
      code: 'DATABASE_ERROR',
      message: error instanceof Error ? error.message : 'Şube durumu güncellenemedi',
      details: String(error),
    };
    return { ok: false, error: serviceError };
  }
}

/**
 * Delete a branch
 */
export async function deleteCafe(branchId: string): Promise<ServiceResult<void>> {
  const supabase = createClient();

  try {
    const { error } = await supabase
      .from('branches')
      .update({ is_active: false })
      .eq('id', branchId);

    if (error) throw error;

    return { ok: true, data: undefined };
  } catch (error) {
    const serviceError: ServiceError = {
      code: 'DATABASE_ERROR',
      message: error instanceof Error ? error.message : 'Şube silinemedi',
      details: String(error),
    };
    return { ok: false, error: serviceError };
  }
}

/**
 * Get branch by slug
 */
export async function getCafeBySlug(slug: string): Promise<ServiceResult<BranchRow>> {
  const supabase = createClient();

  try {
    const { data, error } = await supabase
      .from('branches')
      .select('*')
      .eq('slug', slug)
      .single();

    if (error || !data) throw error || new Error('Not found');

    return { ok: true, data };
  } catch (error) {
    const serviceError: ServiceError = {
      code: 'NOT_FOUND',
      message: error instanceof Error ? error.message : 'Şube bulunamadı',
      details: String(error),
    };
    return { ok: false, error: serviceError };
  }
}

/**
 * Create branch and link profile
 */
export async function createCafeAndLinkProfile(
  userId: string,
  cafeName: string
): Promise<ServiceResult<string>> {
  try {
    // Execute directly in JS since it's a server action
    const supabase = createClient();
    
    const { data: org, error: orgError } = await supabase
      .from('organizations')
      .insert({ name: `${cafeName} Org` })
      .select('id')
      .single();

    if (orgError || !org) throw orgError || new Error('Org create failed');

    const slug = cafeName.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const { data: branch, error: branchError } = await supabase
      .from('branches')
      .insert({
        organization_id: org.id,
        name: cafeName,
        slug: slug,
        is_active: true,
        is_paid: true
      })
      .select('id')
      .single();

    if (branchError || !branch) throw branchError || new Error('Branch create failed');

    // Create memberships
    await supabase.from('organization_memberships').insert({
      organization_id: org.id,
      profile_id: userId,
      role: 'owner'
    });

    await supabase.from('branch_memberships').insert({
      branch_id: branch.id,
      profile_id: userId,
      role: 'manager'
    });

    return { ok: true, data: branch.id };
  } catch (error) {
    const serviceError: ServiceError = {
      code: 'DATABASE_ERROR',
      message: error instanceof Error ? error.message : 'Failed to create branch and link profile',
      details: String(error),
    };
    return { ok: false, error: serviceError };
  }
}
