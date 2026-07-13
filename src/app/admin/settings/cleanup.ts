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
