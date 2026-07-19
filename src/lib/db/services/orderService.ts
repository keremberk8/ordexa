import { z } from 'zod';
import { createClient } from '@/lib/supabase/client';
import { Database } from '@/types/supabase';
import { ServiceResult, ServiceError } from '../types';
import { executeQuery } from './base';
import { ORDER_STATUSES, PAYMENT_STATUSES } from '../validators/order.schema';

// Zod schemas
const BranchIdSchema = z.string().uuid('Invalid branch ID format');
const OrderIdSchema = z.string().uuid('Invalid order ID format');

// Types
type OrderRow = Database['public']['Tables']['orders']['Row'];
type OrderItemRow = Database['public']['Tables']['order_items']['Row'];

export type OrderPublicSelect = Pick<
  OrderRow,
  'id' | 'order_number' | 'status' | 'total_amount' | 'tax_amount' | 'final_amount' | 'created_at'
>;

export type OrderAdminSelect = Pick<
  OrderRow,
  'id' | 'order_number' | 'status' | 'total_amount' | 'tax_amount' | 'final_amount' | 'payment_status' | 'payment_method' | 'customer_name' | 'customer_phone' | 'special_requests' | 'is_takeaway' | 'table_id' | 'created_at' | 'updated_at'
> & {
  items?: OrderItemDisplay[];
};

export type OrderItemInsert = Pick<
  OrderItemRow,
  'order_id' | 'product_id' | 'quantity' | 'unit_price' | 'total_price' | 'options' | 'special_instructions' | 'status'
>;

export type OrderItemDisplay = Pick<
  OrderItemRow,
  'id' | 'quantity' | 'unit_price' | 'total_price' | 'product_id'
> & {
  product_name: string;
};

export interface CreateOrderInput {
  cafeId?: string; // support legacy key name
  branchId?: string;
  publicToken?: string; // token-based checkout
  items: Array<{
    product_id: string;
    quantity: number;
    unit_price: number; // will be verified/re-fetched on server
    total_price: number;
    options?: Record<string, unknown>;
    special_instructions?: string | null;
  }>;
  tableId?: string | null;
  customerName?: string | null;
  customerPhone?: string | null;
  specialRequests?: string | null;
  isTakeaway?: boolean;
  paymentMethod?: string | null;
}

/**
 * Get active orders for a branch
 */
export async function getOrdersByCafe(branchId: string): Promise<ServiceResult<OrderAdminSelect[]>> {
  const validation = BranchIdSchema.safeParse(branchId);
  if (!validation.success) {
    return { ok: false, error: { code: 'VALIDATION_ERROR', message: 'Invalid branch ID' } };
  }

  try {
    const supabase = createClient();
    const data = await executeQuery<any[]>(
      supabase
        .from('orders')
        .select(`
          id, order_number, status, total_amount, tax_amount, final_amount, 
          payment_status, payment_method, customer_name, customer_phone, 
          special_requests, is_takeaway, table_id, created_at, updated_at,
          order_items (
            id, quantity, unit_price, total_price, product_id,
            products (name)
          )
        `)
        .eq('branch_id', branchId)
        .is('deleted_at', null)
        .order('created_at', { ascending: false })
    );

    const formatted: OrderAdminSelect[] = data.map((order: any) => ({
      id: order.id,
      order_number: order.order_number,
      status: order.status,
      total_amount: order.total_amount,
      tax_amount: order.tax_amount,
      final_amount: order.final_amount,
      payment_status: order.payment_status,
      payment_method: order.payment_method,
      customer_name: order.customer_name,
      customer_phone: order.customer_phone,
      special_requests: order.special_requests,
      is_takeaway: order.is_takeaway,
      table_id: order.table_id,
      created_at: order.created_at,
      updated_at: order.updated_at,
      items: order.order_items?.map((item: any) => ({
        id: item.id,
        quantity: item.quantity,
        unit_price: item.unit_price,
        total_price: item.total_price,
        product_id: item.product_id,
        product_name: item.products?.name || 'Ürün'
      }))
    }));

    return { ok: true, data: formatted };
  } catch (error) {
    return { ok: false, error: { code: 'DATABASE_ERROR', message: 'Failed to fetch orders' } };
  }
}

/**
 * Create order securely
 */
export async function createOrder(input: CreateOrderInput): Promise<ServiceResult<OrderPublicSelect>> {
  if (!input.items || input.items.length === 0) {
    return { ok: false, error: { code: 'VALIDATION_ERROR', message: 'Order must contain at least one item' } };
  }

  try {
    const supabase = createClient();
    let resolvedBranchId = input.branchId || input.cafeId;
    let resolvedTableId = input.tableId;

    // 1. If publicToken is provided (secure QR ordering), resolve everything server-side
    if (input.publicToken) {
      const { data: table, error: tableError } = await supabase
        .from('tables')
        .select('id, branch_id, is_active, branches(is_active, is_paid)')
        .eq('public_token', input.publicToken)
        .is('archived_at', null)
        .single();

      if (tableError || !table) {
        return { ok: false, error: { code: 'INVALID_TOKEN', message: 'Geçersiz veya kullanım dışı QR kod' } };
      }

      if (!table.is_active) {
        return { ok: false, error: { code: 'INACTIVE_TABLE', message: 'Masa siparişe kapalı durumdadır' } };
      }

      // @ts-ignore
      const branchDetails = table.branches;
      if (!branchDetails || !branchDetails.is_active || !branchDetails.is_paid) {
        return { ok: false, error: { code: 'INACTIVE_BRANCH', message: 'İşletme geçici olarak sipariş kabul etmemektedir' } };
      }

      resolvedBranchId = table.branch_id;
      resolvedTableId = table.id;
    } else {
      // For staff orders, must have branch ID
      if (!resolvedBranchId) {
        return { ok: false, error: { code: 'VALIDATION_ERROR', message: 'Branch ID is required for manual orders' } };
      }
    }

    // 2. Fetch and verify products from database (strict server-side price check)
    const productIds = input.items.map(item => item.product_id);
    const { data: dbProducts, error: dbProductsError } = await supabase
      .from('products')
      .select('id, name, price, stock, is_available, branch_id, department')
      .in('id', productIds)
      .eq('branch_id', resolvedBranchId); // STRICT tenant isolation

    if (dbProductsError || !dbProducts || dbProducts.length !== productIds.length) {
      return { ok: false, error: { code: 'VALIDATION_ERROR', message: 'Bazı ürünler bu şubeye ait değil veya bulunamadı' } };
    }

    const productMap = new Map(dbProducts.map(p => [p.id, p]));
    const outOfStockItems: string[] = [];
    let serverTotalAmount = 0;

    // Verify stock and calculate server-side totals
    for (const item of input.items) {
      const dbProduct = productMap.get(item.product_id);
      if (!dbProduct) {
        return { ok: false, error: { code: 'NOT_FOUND', message: 'Product not found' } };
      }

      if (!dbProduct.is_available) {
        outOfStockItems.push(`${dbProduct.name} (Tükendi)`);
        continue;
      }

      if (dbProduct.stock !== null && dbProduct.stock < item.quantity) {
        outOfStockItems.push(`${dbProduct.name} (Yetersiz stok: kalan ${dbProduct.stock})`);
        continue;
      }

      // Override client price with database price
      const productPrice = Number(dbProduct.price);
      serverTotalAmount += productPrice * item.quantity;
    }

    if (outOfStockItems.length > 0) {
      return {
        ok: false,
        error: { code: 'INSUFFICIENT_STOCK', message: 'Stok yetersiz', details: outOfStockItems }
      };
    }

    // Get tax settings from branch
    const branchSettings = await executeQuery<{ tax_rate: number; show_tax: boolean }>(
      supabase.from('branches').select('tax_rate, show_tax').eq('id', resolvedBranchId).single()
    );

    const taxRate = branchSettings.show_tax ? Number(branchSettings.tax_rate) / 100 : 0;
    const taxAmount = serverTotalAmount * taxRate;
    const finalAmount = serverTotalAmount + taxAmount;

    // Generate branch-specific order number
    const { count } = await supabase
      .from('orders')
      .select('*', { count: 'exact', head: true })
      .eq('branch_id', resolvedBranchId);

    const orderIndex = (count || 0) + 1;
    const orderNumber = `ORD-${resolvedBranchId.substring(0, 8)}-${String(orderIndex).padStart(4, '0')}`;

    // 3. Create Order
    const orderData = await executeQuery<OrderPublicSelect>(
      supabase
        .from('orders')
        .insert({
          branch_id: resolvedBranchId,
          order_number: orderNumber,
          total_amount: serverTotalAmount,
          tax_amount: taxAmount,
          discount_amount: 0,
          final_amount: finalAmount,
          status: ORDER_STATUSES.PENDING,
          payment_status: PAYMENT_STATUSES.UNPAID,
          table_id: resolvedTableId,
          customer_name: input.customerName || null,
          customer_phone: input.customerPhone || null,
          special_requests: input.specialRequests || null,
          is_takeaway: input.isTakeaway || false,
          payment_method: input.paymentMethod || null
        })
        .select('id, order_number, status, total_amount, tax_amount, final_amount, created_at')
        .single()
    );

    // 4. Create Order Items
    const orderItemsInsert = input.items.map(item => {
      const dbProduct = productMap.get(item.product_id)!;
      return {
        branch_id: resolvedBranchId,
        order_id: orderData.id,
        product_id: item.product_id,
        quantity: item.quantity,
        unit_price: Number(dbProduct.price),
        total_price: Number(dbProduct.price) * item.quantity,
        options: (item.options || {}) as any,
        special_instructions: item.special_instructions || null,
        status: ORDER_STATUSES.PENDING,
        product_department: dbProduct.department || 'kitchen'
      };
    });

    const { error: itemsError } = await supabase
      .from('order_items')
      .insert(orderItemsInsert);

    if (itemsError) {
      // rollback order
      await supabase.from('orders').delete().eq('id', orderData.id);
      throw new Error(`Order items insert failed: ${itemsError.message}`);
    }

    // 5. Decrement Stock
    for (const item of input.items) {
      const dbProduct = productMap.get(item.product_id)!;
      if (dbProduct.stock !== null) {
        const newStock = Math.max(0, dbProduct.stock - item.quantity);
        await supabase
          .from('products')
          .update({ stock: newStock })
          .eq('id', item.product_id);
      }
    }

    return { ok: true, data: orderData };
  } catch (error) {
    console.error('Order create error:', error);
    return {
      ok: false,
      error: { code: 'DATABASE_ERROR', message: error instanceof Error ? error.message : 'Sipariş oluşturulamadı' }
    };
  }
}

/**
 * Update order status
 */
export async function updateOrderStatusForCafe(branchId: string, orderId: string, updates: { status: string }): Promise<ServiceResult<void>> {
  try {
    const supabase = createClient();
    const { error } = await supabase
      .from('orders')
      .update({ status: updates.status, updated_at: new Date().toISOString() })
      .eq('branch_id', branchId)
      .eq('id', orderId);

    if (error) throw error;
    return { ok: true, data: undefined };
  } catch (error) {
    return { ok: false, error: { code: 'DATABASE_ERROR', message: 'Failed to update order status' } };
  }
}

/**
 * Update payment status
 */
export async function updatePaymentStatusForCafe(
  branchId: string,
  orderId: string,
  updates: { payment_status: string; payment_method: string }
): Promise<ServiceResult<void>> {
  try {
    const supabase = createClient();
    const { error } = await supabase
      .from('orders')
      .update({
        payment_status: updates.payment_status,
        payment_method: updates.payment_method,
        updated_at: new Date().toISOString()
      })
      .eq('branch_id', branchId)
      .eq('id', orderId);

    if (error) throw error;
    return { ok: true, data: undefined };
  } catch (error) {
    return { ok: false, error: { code: 'DATABASE_ERROR', message: 'Failed to update payment status' } };
  }
}

/**
 * Archive order to history
 */
export async function archiveOrderToHistory(orderId: string, status: string, paymentMethod?: string, paymentStatus?: string): Promise<ServiceResult<void>> {
  try {
    const supabase = createClient();

    // Fetch order details
    const order = await executeQuery<any>(
      supabase
        .from('orders')
        .select('*')
        .eq('id', orderId)
        .single()
    );

    // Create history
    await executeQuery<any>(
      supabase
        .from('order_history')
        .insert({
          branch_id: order.branch_id,
          order_id: order.id,
          table_id: order.table_id,
          status: status,
          total_amount: order.total_amount,
          payment_method: paymentMethod || order.payment_method,
          payment_status: paymentStatus || order.payment_status
        })
        .select()
        .single()
    );

    // Delete active order and items
    await supabase.from('order_items').delete().eq('order_id', orderId);
    await supabase.from('orders').delete().eq('id', orderId);

    return { ok: true, data: undefined };
  } catch (error) {
    return { ok: false, error: { code: 'DATABASE_ERROR', message: 'Failed to archive order' } };
  }
}

/**
 * Update monthly statistics
 */
export async function updateMonthlyRevenue(branchId: string, orderAmount: number): Promise<ServiceResult<void>> {
  try {
    const supabase = createClient();
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth() + 1;

    let existingRecord: { id: string; total_revenue: number; total_orders: number } | null = null;

    try {
      existingRecord = await executeQuery<{ id: string; total_revenue: number; total_orders: number }>(
        supabase
          .from('monthly_revenue')
          .select('id, total_revenue, total_orders')
          .eq('branch_id', branchId)
          .eq('year', year)
          .eq('month', month)
          .single()
      );
    } catch (e) {
      existingRecord = null;
    }

    if (existingRecord) {
      const newTotalRevenue = Number(existingRecord.total_revenue) + orderAmount;
      const newTotalOrders = existingRecord.total_orders + 1;
      const newAverage = newTotalRevenue / newTotalOrders;

      await executeQuery<any>(
        supabase
          .from('monthly_revenue')
          .update({
            total_revenue: newTotalRevenue,
            total_orders: newTotalOrders,
            average_order_value: newAverage,
            updated_at: new Date().toISOString()
          })
          .eq('id', existingRecord.id)
          .select()
          .single()
      );
    } else {
      await executeQuery<any>(
        supabase
          .from('monthly_revenue')
          .insert({
            branch_id: branchId,
            year,
            month,
            total_revenue: orderAmount,
            total_orders: 1,
            average_order_value: orderAmount
          })
          .select()
          .single()
      );
    }

    return { ok: true, data: undefined };
  } catch (error) {
    return { ok: false, error: { code: 'DATABASE_ERROR', message: 'Failed to update monthly revenue' } };
  }
}

/**
 * Get archived history
 */
export async function getOrderHistoryByCafe(branchId: string, limitVal = 100): Promise<ServiceResult<any[]>> {
  try {
    const supabase = createClient();
    const { data, error } = await supabase
      .from('order_history')
      .select('*')
      .eq('branch_id', branchId)
      .order('completed_at', { ascending: false })
      .limit(limitVal);

    if (error) throw error;
    return { ok: true, data: data || [] };
  } catch (error) {
    return { ok: false, error: { code: 'DATABASE_ERROR', message: 'Failed to fetch order history' } };
  }
}

/**
 * Bulk delete orders
 */
export async function bulkDeleteOrders(branchId: string, orderIds: string[]): Promise<ServiceResult<void>> {
  try {
    const supabase = createClient();
    const { error } = await supabase
      .from('orders')
      .update({ deleted_at: new Date().toISOString() })
      .eq('branch_id', branchId)
      .in('id', orderIds);

    if (error) throw error;
    return { ok: true, data: undefined };
  } catch (error) {
    return { ok: false, error: { code: 'DATABASE_ERROR', message: 'Failed to bulk delete orders' } };
  }
}

export async function updateOrderItemQuantity(orderId: string, productId: string, newQuantity: number): Promise<ServiceResult<void>> {
  try {
    const supabase = createClient();
    if (newQuantity <= 0) {
      await supabase.from('order_items').delete().eq('order_id', orderId).eq('product_id', productId);
    } else {
      const { data: item } = await supabase
        .from('order_items')
        .select('unit_price')
        .eq('order_id', orderId)
        .eq('product_id', productId)
        .single();

      if (item) {
        const price = Number(item.unit_price);
        await supabase
          .from('order_items')
          .update({ quantity: newQuantity, total_price: price * newQuantity })
          .eq('order_id', orderId)
          .eq('product_id', productId);
      }
    }
    return { ok: true, data: undefined };
  } catch (error) {
    return { ok: false, error: { code: 'DATABASE_ERROR', message: 'Failed to update item quantity' } };
  }
}

/**
 * Get active tables and calculate occupancy status
 */
export async function getTablesWithOccupancyByCafe(branchId: string): Promise<ServiceResult<any[]>> {
  try {
    const supabase = createClient();
    
    // Fetch all active tables
    const { data: tables, error: tablesError } = await supabase
      .from('tables')
      .select('id, table_number, name, capacity, location, public_token, is_active')
      .eq('branch_id', branchId)
      .is('archived_at', null);

    if (tablesError) throw tablesError;

    // Fetch active/open orders for this branch
    const { data: activeOrders, error: ordersError } = await supabase
      .from('orders')
      .select('id, table_id, status')
      .eq('branch_id', branchId)
      .not('status', 'in', '("completed","cancelled")');

    if (ordersError) throw ordersError;

    const occupiedTableIds = new Set(activeOrders?.map(o => o.table_id).filter(Boolean));

    const result = tables?.map(table => ({
      ...table,
      is_occupied: occupiedTableIds.has(table.id)
    })) || [];

    return { ok: true, data: result };
  } catch (error: any) {
    return { ok: false, error: { code: 'DATABASE_ERROR', message: error.message } };
  }
}

/**
 * Get open orders for a specific table
 */
export async function getTableOpenOrdersByCafe(branchId: string, tableId: string): Promise<ServiceResult<any[]>> {
  try {
    const supabase = createClient();
    const { data, error } = await supabase
      .from('orders')
      .select(`
        id, order_number, status, total_amount, tax_amount, final_amount,
        customer_name, customer_phone, special_requests, is_takeaway, table_id, created_at,
        order_items (
          id, quantity, unit_price, total_price, product_id,
          products (name)
        )
      `)
      .eq('branch_id', branchId)
      .eq('table_id', tableId)
      .not('status', 'in', '("completed","cancelled")');

    if (error) throw error;

    const formatted = data?.map(order => ({
      ...order,
      items: order.order_items?.map((item: any) => ({
        id: item.id,
        quantity: item.quantity,
        unit_price: item.unit_price,
        total_price: item.total_price,
        product_id: item.product_id,
        product_name: item.products?.name || 'Ürün'
      }))
    })) || [];

    return { ok: true, data: formatted };
  } catch (error: any) {
    return { ok: false, error: { code: 'DATABASE_ERROR', message: error.message } };
  }
}

/**
 * Fetch monthly revenue records for a specific branch
 */
export async function getMonthlyRevenueByCafe(branchId: string, limitVal = 12): Promise<ServiceResult<any[]>> {
  try {
    const supabase = createClient();
    const { data, error } = await supabase
      .from('monthly_revenue')
      .select('*')
      .eq('branch_id', branchId)
      .order('year', { ascending: false })
      .order('month', { ascending: false })
      .limit(limitVal);

    if (error) throw error;
    return { ok: true, data: data || [] };
  } catch (error: any) {
    return { ok: false, error: { code: 'DATABASE_ERROR', message: error.message } };
  }
}
