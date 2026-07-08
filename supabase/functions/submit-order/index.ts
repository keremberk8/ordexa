import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.38.4'

// Types for the order submission
interface OrderItem {
  product_id: string
  quantity: number
  special_instructions?: string
  options?: Record<string, any>
}

interface SubmitOrderRequest {
  cafe_id: string
  table_id: string
  items: OrderItem[]
  customer_name?: string
  customer_phone?: string
  special_requests?: string
  is_takeaway?: boolean
}

serve(async (req) => {
  try {
    // CORS headers
    const corsHeaders = {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    }

    // Handle CORS preflight request
    if (req.method === 'OPTIONS') {
      return new Response('ok', { headers: corsHeaders })
    }

    // Only allow POST requests
    if (req.method !== 'POST') {
      return new Response(
        JSON.stringify({ error: 'Method not allowed' }),
        { 
          status: 405, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    // Parse request body
    const body: SubmitOrderRequest = await req.json()

    // Validate required fields
    if (!body.cafe_id || !body.table_id || !body.items || body.items.length === 0) {
      return new Response(
        JSON.stringify({ error: 'Missing required fields: cafe_id, table_id, items' }),
        { 
          status: 400, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    // Initialize Supabase client
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    
    const supabase = createClient(supabaseUrl, supabaseServiceKey)

    // Verify cafe exists and is active
    const { data: cafe, error: cafeError } = await supabase
      .from('cafes')
      .select('id, name, tax_rate, currency')
      .eq('id', body.cafe_id)
      .eq('is_active', true)
      .single()

    if (cafeError || !cafe) {
      return new Response(
        JSON.stringify({ error: 'Cafe not found or inactive' }),
        { 
          status: 404, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    // Verify table exists and belongs to the cafe
    const { data: table, error: tableError } = await supabase
      .from('tables')
      .select('id, table_number')
      .eq('id', body.table_id)
      .eq('cafe_id', body.cafe_id)
      .eq('is_active', true)
      .single()

    if (tableError || !table) {
      return new Response(
        JSON.stringify({ error: 'Table not found or inactive' }),
        { 
          status: 404, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    // Fetch product details and calculate totals
    const productIds = body.items.map(item => item.product_id)
    const { data: products, error: productsError } = await supabase
      .from('products')
      .select('id, name, price, is_available')
      .eq('cafe_id', body.cafe_id)
      .in('id', productIds)

    if (productsError || !products || products.length === 0) {
      return new Response(
        JSON.stringify({ error: 'Products not found' }),
        { 
          status: 404, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    // Check if all products are available
    const unavailableProducts = products.filter(p => !p.is_available)
    if (unavailableProducts.length > 0) {
      return new Response(
        JSON.stringify({ 
          error: 'Some products are not available',
          unavailable_products: unavailableProducts.map(p => p.name)
        }),
        { 
          status: 400, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    // Calculate order totals
    let subtotal = 0
    const orderItemsWithPrices = body.items.map(item => {
      const product = products.find(p => p.id === item.product_id)
      const unitPrice = product!.price
      const totalPrice = unitPrice * item.quantity
      subtotal += totalPrice
      
      return {
        product_id: item.product_id,
        quantity: item.quantity,
        unit_price: unitPrice,
        total_price: totalPrice,
        special_instructions: item.special_instructions,
        options: item.options || {},
        status: 'pending'
      }
    })

    const taxAmount = subtotal * (cafe.tax_rate / 100)
    const finalAmount = subtotal + taxAmount

    // Generate order number
    const { data: orderNumberData } = await supabase
      .rpc('generate_order_number', { cafe_uuid: body.cafe_id })

    const orderNumber = orderNumberData || `ORD-${Date.now()}`

    // Create order
    const { data: order, error: orderError } = await supabase
      .from('orders')
      .insert({
        cafe_id: body.cafe_id,
        table_id: body.table_id,
        order_number: orderNumber,
        status: 'pending',
        total_amount: subtotal,
        tax_amount: taxAmount,
        discount_amount: 0,
        final_amount: finalAmount,
        customer_name: body.customer_name,
        customer_phone: body.customer_phone,
        special_requests: body.special_requests,
        is_takeaway: body.is_takeaway || false,
        payment_status: 'unpaid'
      })
      .select()
      .single()

    if (orderError) {
      console.error('Order creation error:', orderError)
      return new Response(
        JSON.stringify({ error: 'Failed to create order' }),
        { 
          status: 500, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    // Create order items
    const orderItemsToInsert = orderItemsWithPrices.map(item => ({
      cafe_id: body.cafe_id,
      order_id: order.id,
      ...item
    }))

    const { error: orderItemsError } = await supabase
      .from('order_items')
      .insert(orderItemsToInsert)

    if (orderItemsError) {
      console.error('Order items creation error:', orderItemsError)
      // Rollback: delete the order if items creation failed
      await supabase.from('orders').delete().eq('id', order.id)
      
      return new Response(
        JSON.stringify({ error: 'Failed to create order items' }),
        { 
          status: 500, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    // Create notification for cafe staff
    const { data: staffProfiles } = await supabase
      .from('profiles')
      .select('id')
      .eq('cafe_id', body.cafe_id)
      .in('role', ['admin', 'manager', 'staff'])

    if (staffProfiles && staffProfiles.length > 0) {
      const notifications = staffProfiles.map(profile => ({
        cafe_id: body.cafe_id,
        user_id: profile.id,
        type: 'new_order',
        title: 'Yeni Sipariş',
        message: `Masa ${table.table_number} için yeni sipariş: ${orderNumber}`,
        data: {
          order_id: order.id,
          table_number: table.table_number,
          order_number: orderNumber
        }
      }))

      await supabase.from('notifications').insert(notifications)
    }

    // Return success response
    return new Response(
      JSON.stringify({
        success: true,
        order: {
          id: order.id,
          order_number: order.order_number,
          status: order.status,
          total_amount: order.total_amount,
          tax_amount: order.tax_amount,
          final_amount: order.final_amount,
          created_at: order.created_at
        },
        items: orderItemsWithPrices
      }),
      { 
        status: 200, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    )

  } catch (error) {
    console.error('Submit order error:', error)
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      { 
        status: 500, 
        headers: {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
          'Content-Type': 'application/json'
        } 
      }
    )
  }
})
