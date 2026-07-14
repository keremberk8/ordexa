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
