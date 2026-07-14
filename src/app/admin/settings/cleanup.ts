import { createClient } from '@/lib/supabase/client';

export async function cleanupOldOrders(cafeId: string) {
  const supabase = createClient();
  
  // Delete orders with status 'cancelled' or 'completed' older than 7 days
  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
  
  const { error } = await supabase
    .from('orders')
    .delete()
    .eq('cafe_id', cafeId)
    .in('status', ['cancelled', 'completed'])
    .lt('created_at', sevenDaysAgo.toISOString());
  
  if (error) {
    console.error('Error cleaning up old orders:', error);
    return { ok: false, error: error.message };
  }
  
  return { ok: true };
}

export async function cleanupOldServiceCalls(cafeId: string) {
  const supabase = createClient();
  
  // Delete service calls older than 7 days
  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
  
  const { error } = await supabase
    .from('service_calls')
    .delete()
    .eq('cafe_id', cafeId)
    .lt('created_at', sevenDaysAgo.toISOString());
  
  if (error) {
    console.error('Error cleaning up old service calls:', error);
    return { ok: false, error: error.message };
  }
  
  return { ok: true };
}

export async function cleanupAllTestData(cafeId: string) {
  const ordersResult = await cleanupOldOrders(cafeId);
  const serviceCallsResult = await cleanupOldServiceCalls(cafeId);
  
  return {
    orders: ordersResult,
    serviceCalls: serviceCallsResult,
  };
}

export async function cleanupCafeCompletely(cafeId: string) {
  const supabase = createClient();
  
  try {
    // Fetch order IDs first for foreign key dependency
    const { data: orders } = await supabase
      .from('orders')
      .select('id')
      .eq('cafe_id', cafeId);
    
    if (orders && orders.length > 0) {
      const orderIds = orders.map(o => o.id);
      // Delete order items
      await supabase.from('order_items').delete().in('order_id', orderIds);
    }
    
    // Delete orders
    await supabase.from('orders').delete().eq('cafe_id', cafeId);
    
    // Delete service calls
    await supabase.from('service_calls').delete().eq('cafe_id', cafeId);
    
    // Delete products
    await supabase.from('products').delete().eq('cafe_id', cafeId);
    
    // Delete categories
    await supabase.from('categories').delete().eq('cafe_id', cafeId);
    
    // Delete tables
    await supabase.from('tables').delete().eq('cafe_id', cafeId);
    
    // Delete cafe
    await supabase.from('cafes').delete().eq('id', cafeId);
    
    // Update profiles to remove cafe_id reference
    await supabase.from('profiles').update({ cafe_id: null }).eq('cafe_id', cafeId);
    
    return { ok: true, message: 'Cafe and all related data deleted successfully' };
  } catch (error) {
    console.error('Error cleaning up cafe:', error);
    return { ok: false, error: error instanceof Error ? error.message : 'Unknown error' };
  }
}

export async function cleanupTestCafe() {
  const supabase = createClient();
  
  try {
    // Find test cafe by slug
    const { data: testCafe } = await supabase
      .from('cafes')
      .select('id')
      .eq('slug', 'test')
      .single();
    
    if (testCafe) {
      return await cleanupCafeCompletely(testCafe.id);
    }
    
    return { ok: true, message: 'No test cafe found' };
  } catch (error) {
    console.error('Error cleaning up test cafe:', error);
    return { ok: false, error: error instanceof Error ? error.message : 'Unknown error' };
  }
}

export async function cleanDatabaseCompletely() {
  const supabase = createClient();
  
  try {
    console.log('Starting complete database cleanup (preserving admin/auth)...');
    
    // Step 1: Delete order_items first (foreign key dependency)
    const { error: orderItemsError } = await supabase
      .from('order_items')
      .delete()
      .neq('id', '00000000-0000-0000-0000-000000000000');
    
    if (orderItemsError) {
      console.error('Error deleting order_items:', orderItemsError);
    } else {
      console.log('✓ order_items deleted');
    }
    
    // Step 2: Delete orders
    const { error: ordersError } = await supabase
      .from('orders')
      .delete()
      .neq('id', '00000000-0000-0000-0000-000000000000');
    
    if (ordersError) {
      console.error('Error deleting orders:', ordersError);
    } else {
      console.log('✓ orders deleted');
    }
    
    // Step 3: Delete service_calls
    const { error: serviceCallsError } = await supabase
      .from('service_calls')
      .delete()
      .neq('id', '00000000-0000-0000-0000-000000000000');
    
    if (serviceCallsError) {
      console.error('Error deleting service_calls:', serviceCallsError);
    } else {
      console.log('✓ service_calls deleted');
    }
    
    // Step 4: Delete products
    const { error: productsError } = await supabase
      .from('products')
      .delete()
      .neq('id', '00000000-0000-0000-0000-000000000000');
    
    if (productsError) {
      console.error('Error deleting products:', productsError);
    } else {
      console.log('✓ products deleted');
    }
    
    // Step 5: Delete categories
    const { error: categoriesError } = await supabase
      .from('categories')
      .delete()
      .neq('id', '00000000-0000-0000-0000-000000000000');
    
    if (categoriesError) {
      console.error('Error deleting categories:', categoriesError);
    } else {
      console.log('✓ categories deleted');
    }
    
    // Step 6: Delete tables
    const { error: tablesError } = await supabase
      .from('tables')
      .delete()
      .neq('id', '00000000-0000-0000-0000-000000000000');
    
    if (tablesError) {
      console.error('Error deleting tables:', tablesError);
    } else {
      console.log('✓ tables deleted');
    }
    
    // Step 7: Delete cafes
    const { error: cafesError } = await supabase
      .from('cafes')
      .delete()
      .neq('id', '00000000-0000-0000-0000-000000000000');
    
    if (cafesError) {
      console.error('Error deleting cafes:', cafesError);
    } else {
      console.log('✓ cafes deleted');
    }
    
    // Step 8: Update profiles to remove cafe_id references (preserve admin profiles)
    const { error: profilesError } = await supabase
      .from('profiles')
      .update({ cafe_id: null })
      .neq('id', '00000000-0000-0000-0000-000000000000');
    
    if (profilesError) {
      console.error('Error updating profiles:', profilesError);
    } else {
      console.log('✓ profiles updated (cafe_id references removed)');
    }
    
    console.log('✓ Database cleanup completed successfully');
    
    return { 
      ok: true, 
      message: 'Database cleaned completely (admin/auth tables preserved)' 
    };
  } catch (error) {
    console.error('Error during complete database cleanup:', error);
    return { 
      ok: false, 
      error: error instanceof Error ? error.message : 'Unknown error' 
    };
  }
}
