import { createClient } from '@/lib/supabase/client';
import { ServiceResult, ServiceError } from '../types';

export interface BranchAdminSelect {
  id: string;
  name: string;
  slug: string;
  is_active: boolean;
  is_paid: boolean;
  created_at: string;
}

export interface CreateBranchInput {
  slug: string;
  name: string;
  initialPassword: string;
}

export async function getAllBranches(): Promise<ServiceResult<BranchAdminSelect[]>> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from('branches')
    .select('id, name, slug, is_active, is_paid, created_at')
    .order('created_at', { ascending: false });

  if (error) {
    return { ok: false, error: { code: 'DATABASE_ERROR', message: 'Şubeler getirilemedi', details: error.message } };
  }
  return { ok: true, data: data || [] };
}

export async function createBranch(input: CreateBranchInput): Promise<ServiceResult<BranchAdminSelect>> {
  const supabase = createClient();
  
  // First, get or create a default organization
  const { data: orgs } = await supabase
    .from('organizations')
    .select('id')
    .limit(1);
  
  let organizationId: string;
  
  if (orgs && orgs.length > 0) {
    organizationId = orgs[0].id;
  } else {
    // Create a default organization
    const { data: newOrg } = await supabase
      .from('organizations')
      .insert({ name: 'Default Organization' })
      .select()
      .single();
    
    if (!newOrg) {
      return { ok: false, error: { code: 'DATABASE_ERROR', message: 'Organizasyon oluşturulamadı', details: 'Failed to create default organization' } };
    }
    organizationId = newOrg.id;
  }
  
  // Create the branch
  const { data: branch, error: branchError } = await supabase
    .from('branches')
    .insert({
      organization_id: organizationId,
      name: input.name,
      slug: input.slug,
      is_active: true,
      is_paid: true,
    })
    .select()
    .single();

  if (branchError) {
    return { ok: false, error: { code: 'DATABASE_ERROR', message: 'Şube oluşturulamadı', details: branchError.message } };
  }

  // Create admin profile for the branch
  const { error: profileError } = await supabase.auth.admin.createUser({
    email: `${input.slug}@admin.com`,
    password: input.initialPassword,
    email_confirm: true,
    user_metadata: {
      role: 'branch_admin',
      branch_id: branch.id,
    },
  });

  if (profileError) {
    console.error('Admin profile creation failed:', profileError);
    // Continue anyway - branch was created successfully
  }

  return { ok: true, data: branch };
}

export async function toggleBranchStatus(branchId: string, newStatus: boolean): Promise<ServiceResult<void>> {
  const supabase = createClient();
  const { error } = await supabase
    .from('branches')
    .update({ is_active: newStatus })
    .eq('id', branchId);

  if (error) {
    return { ok: false, error: { code: 'DATABASE_ERROR', message: 'Şube durumu güncellenemedi', details: error.message } };
  }
  return { ok: true, data: undefined };
}

export async function deleteBranch(branchId: string): Promise<ServiceResult<void>> {
  const supabase = createClient();
  const { error } = await supabase
    .from('branches')
    .delete()
    .eq('id', branchId);

  if (error) {
    return { ok: false, error: { code: 'DATABASE_ERROR', message: 'Şube silinemedi', details: error.message } };
  }
  return { ok: true, data: undefined };
}
