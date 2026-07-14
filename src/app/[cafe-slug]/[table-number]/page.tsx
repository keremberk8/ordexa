'use client';

import { useState, useEffect, Suspense } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useCategoriesClient } from '@/hooks/useCategories';
import { useProductsClient } from '@/hooks/useProducts';
import { useCartClient, CartItem } from '@/hooks/useCart';
import { createOrder, CreateOrderInput } from '@/lib/db/services/orderService';
import { getProductsByCafe } from '@/lib/db/services/productService';
import { createServiceCall } from '@/lib/db/services/serviceCallService';
import { getCampaignsByCafe } from '@/lib/db/services/campaignService';
import { validateCoupon, incrementCouponUsage } from '@/lib/db/services/couponService';
import { getCafeBySlug, getCafeByIdOrSlug } from '@/lib/db/services/cafeService';
import { getTableByCafeSlugAndTableNumber } from '@/lib/db/services/cafeService';
import type { ProductPublicSelect } from '@/lib/db/services/productService';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Sidebar } from '@/components/Sidebar';
import { createClient } from '@/lib/supabase/client';
import type { CafeSettings } from '@/types/cafe';
import { motion, AnimatePresence } from 'framer-motion';
import ServiceFab from '@/components/ServiceFab';

export const dynamic = 'force-dynamic';

function ProductCard({ product, onAddToCart, enableOnlineOrders, showImages }: { product: ProductPublicSelect, onAddToCart: (product: ProductPublicSelect) => void, enableOnlineOrders: boolean, showImages: boolean }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
    >
      <Card className={`overflow-hidden hover:shadow-md transition-all rounded-card shadow-sm ${!product.is_available ? 'opacity-60' : ''}`}>
        {showImages && (
          <div className="aspect-video bg-muted relative overflow-hidden">
            {product.image_url ? (
              <img
                src={product.image_url}
                alt={product.name}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-4xl">🍽️</div>
            )}
            {!product.is_available && (
              <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                <Badge className="bg-destructive text-white text-lg px-4 py-2 rounded-pill">Tükendi</Badge>
              </div>
            )}
          </div>
        )}
        <CardHeader className="pb-3">
          <CardTitle className="text-lg font-heading font-medium">{product.name}</CardTitle>
          {product.description && (
            <CardDescription className="line-clamp-2 text-muted">{product.description}</CardDescription>
          )}
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between">
            <span className="text-2xl font-heading font-medium text-foreground font-mono">{product.price.toFixed(2)} ₺</span>
            {enableOnlineOrders && (
              <Button
                onClick={() => onAddToCart(product)}
                disabled={!product.is_available}
                size="lg"
                className="bg-primary hover:bg-primary/90 text-white rounded-button"
              >
                + Sepete Ekle
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}

function CafeMenuContent() {
  const params = useParams();
  const router = useRouter();
  const cafeSlug = params['cafe-slug'] as string;
  const tableNumber = params['table-number'] as string;
  
  const [cafe, setCafe] = useState<any>(null);
  const [table, setTable] = useState<any>(null);
  const [cafeId, setCafeId] = useState<string | null>(null);
  const [tableId, setTableId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [cafeIsActive, setCafeIsActive] = useState(true);
  const [enableOnlineOrders, setEnableOnlineOrders] = useState(true);
  const [theme, setTheme] = useState<'orange' | 'dark' | 'green' | 'blue' | 'burgundy' | 'amber' | 'rose' | 'emerald'>('orange');
  const [showProductImages, setShowProductImages] = useState(true);
  const [isOrderingActive, setIsOrderingActive] = useState(true);
  const [enableWaiterCall, setEnableWaiterCall] = useState(true);
  const [enableBillRequest, setEnableBillRequest] = useState(true);
  const [enableBillRequestType, setEnableBillRequestType] = useState<'cash' | 'card' | 'both'>('both');

  // Theme color mapping
  const getThemeColor = () => {
    switch (theme) {
      case 'orange': return '#f97316'; // orange-500
      case 'dark': return '#1f2937'; // gray-800
      case 'green': return '#16a34a'; // green-600
      case 'blue': return '#2563eb'; // blue-600
      case 'burgundy': return '#800020'; // burgundy
      case 'amber': return '#FFBF00'; // amber
      case 'rose': return '#C08081'; // rose
      case 'emerald': return '#50C878'; // emerald
      default: return '#f97316';
    }
  };
  
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);
  const [filterType, setFilterType] = useState<'all' | 'featured' | 'today'>('all');
  const [showCheckout, setShowCheckout] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [specialRequests, setSpecialRequests] = useState('');
  const [allProducts, setAllProducts] = useState<ProductPublicSelect[]>([]);
  const [billModalOpen, setBillModalOpen] = useState(false);
  const [campaigns, setCampaigns] = useState<any[]>([]);
  const [couponCode, setCouponCode] = useState('');
  const [couponDiscount, setCouponDiscount] = useState(0);
  const [appliedCoupon, setAppliedCoupon] = useState<any>(null);
  
  const { categories, loading: categoriesLoading, error: categoriesError } = useCategoriesClient(cafeId || '');
  const { products: categoryProducts, loading: productsLoading, error: productsError } = useProductsClient(cafeId || '', selectedCategoryId || null);
  const { addToCart, removeFromCart, updateQuantity, cartCount, cart, cartTotal, clearCart } = useCartClient();

  // Fetch cafe and table data
  useEffect(() => {
    async function fetchCafeAndTable() {
      if (!cafeSlug || !tableNumber) {
        setError('Kafe veya masa bilgisi eksik');
        setLoading(false);
        return;
      }

      setLoading(true);
      setError(null);

      try {
        const supabase = createClient();
        
        // PRIORITY: First fetch cafe by slug from database
        console.log('Fetching cafe with slug:', cafeSlug);
        const cafeResult = await getCafeByIdOrSlug(cafeSlug);
        
        let finalCafe;
        
        // STRICT RULE: Only create cafe if database returns null/error
        // NEVER overwrite existing database data with fallback values
        if (!cafeResult.ok || !cafeResult.data) {
          console.log('Cafe not found in database, creating self-healing cafe:', cafeSlug);
          
          const { data: newCafe, error: createError } = await supabase
            .from('cafes')
            .insert({
              name: cafeSlug.charAt(0).toUpperCase() + cafeSlug.slice(1),
              slug: cafeSlug,
              description: 'Otomatik oluşturulmuş kafe',
              address: 'Adres Belirtilmedi',
              logo_url: null,
              cover_image_url: null,
              currency: 'TRY',
              tax_rate: 18.00,
              is_active: true,
              is_paid: true,
              initial_password: '123456',
              settings: {
                theme: 'orange',
                enableOnlineOrders: true,
                is_waiter_call_active: true,
                is_bill_request_active: true,
                bill_request_type: 'both',
                is_feedback_active: true,
                show_product_images: true,
                is_ordering_active: true,
                show_tax: true,
                working_hours: {
                  monday: { open: '09:00', close: '22:00', is_closed: false },
                  tuesday: { open: '09:00', close: '22:00', is_closed: false },
                  wednesday: { open: '09:00', close: '22:00', is_closed: false },
                  thursday: { open: '09:00', close: '22:00', is_closed: false },
                  friday: { open: '09:00', close: '23:00', is_closed: false },
                  saturday: { open: '10:00', close: '23:00', is_closed: false },
                  sunday: { open: '10:00', close: '21:00', is_closed: false },
                },
              },
            })
            .select()
            .single();
          
          if (createError || !newCafe) {
            console.error('Failed to create self-healing cafe:', createError);
            console.error('Error details:', JSON.stringify(createError, null, 2));
            setError(`Kafe "${cafeSlug}" bulunamadı ve oluşturulamadı. Lütfen yönetici ile iletişime geçin.`);
            setLoading(false);
            return;
          }
          
          finalCafe = newCafe;
          console.log('Self-healing cafe created:', finalCafe);
          
          // Setup admin for the newly created cafe
          try {
            const setupResponse = await fetch('/api/auth/setup-admin', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ 
                cafeId: finalCafe.id,
                username: cafeSlug,
                password: '123456'
              })
            });
            
            if (setupResponse.ok) {
              console.log('Admin setup successful for cafe:', finalCafe.id);
            } else {
              console.error('Admin setup failed:', await setupResponse.text());
            }
          } catch (setupError) {
            console.error('Error during admin setup:', setupError);
          }
        } else {
          // Database data takes precedence - use existing cafe
          finalCafe = cafeResult.data;
          console.log('Cafe found in database:', finalCafe.slug, 'ID:', finalCafe.id);
        }
        
        setCafe(finalCafe);
        setCafeId(finalCafe.id);
        setCafeIsActive(finalCafe.is_active !== false);
        
        // Check if online orders are enabled from cafe settings
        const cafeSettings = finalCafe.settings || {};
        setEnableOnlineOrders((cafeSettings as any).enableOnlineOrders !== false);
        setTheme((cafeSettings as any).theme || 'orange');

        // MULTI-TENANT: Fetch table by cafe_id and table number for strict isolation
        const tableResult = await getTableByCafeSlugAndTableNumber(cafeSlug, tableNumber);
        
        let finalTable;
        
        // STRICT RULE: Only create table if database returns null/error
        // Ensure table belongs to the correct cafe (cafe_id isolation)
        if (!tableResult.ok || !tableResult.data) {
          console.log('Table not found in database, creating self-healing table:', tableNumber, 'for cafe:', finalCafe.id);
          
          const { data: newTable, error: createTableError } = await supabase
            .from('tables')
            .insert({
              cafe_id: finalCafe.id, // STRICT: Link to correct cafe
              table_number: tableNumber,
              name: `Masa ${tableNumber}`,
              capacity: 4,
              is_active: true,
            })
            .select()
            .single();
          
          if (createTableError || !newTable) {
            console.error('Failed to create self-healing table:', createTableError);
            setError(`Masa ${tableNumber} oluşturulamadı. Lütfen yöneticiye başvurun.`);
            setLoading(false);
            return;
          }
          
          finalTable = newTable;
          console.log('Self-healing table created:', finalTable, 'for cafe:', finalCafe.id);
        } else {
          // Verify table belongs to correct cafe (multi-tenant isolation)
          if (tableResult.data.cafe_id !== finalCafe.id) {
            console.error('SECURITY ALERT: Table belongs to different cafe!', {
              tableCafeId: tableResult.data.cafe_id,
              expectedCafeId: finalCafe.id,
              tableNumber: tableNumber
            });
            setError('Güvenlik hatası: Masa farklı bir kafeye ait.');
            setLoading(false);
            return;
          }
          
          finalTable = tableResult.data;
          console.log('Table found in database:', finalTable.table_number, 'for cafe:', finalCafe.id);
        }
        
        setTable(finalTable);
        setTableId(finalTable.id);
        
        setLoading(false);
      } catch (err) {
        console.error('Error fetching cafe/table:', err);
        setError('Bir hata oluştu. Lütfen sayfayı yenileyin.');
        setLoading(false);
      }
    }

    fetchCafeAndTable();
  }, [cafeSlug, tableNumber]);

  // Fetch all products for featured section
  useEffect(() => {
    async function fetchAllProducts() {
      if (!cafeId) return;
      const result = await getProductsByCafe(cafeId);
      if (result.ok) {
        setAllProducts(result.data);
      }
    }
    fetchAllProducts();
  }, [cafeId]);

  // Fetch campaigns
  useEffect(() => {
    async function fetchCampaigns() {
      if (!cafeId) return;
      const result = await getCampaignsByCafe(cafeId);
      if (result.ok) {
        setCampaigns(result.data);
      }
    }
    fetchCampaigns();
  }, [cafeId]);

  // Auto-select first category when categories load
  useEffect(() => {
    if (categories && categories.length > 0 && !selectedCategoryId) {
      setSelectedCategoryId(categories[0].id);
    }
  }, [categories, selectedCategoryId]);

  // Realtime subscription for cafe settings updates (theme, etc.)
  useEffect(() => {
    if (!cafeSlug) return;

    const supabase = createClient();
    
    // Subscribe to cafe updates for realtime theme/settings changes
    const channel = supabase
      .channel('cafe-settings-updates')
      .on('postgres_changes', {
        event: 'UPDATE',
        schema: 'public',
        table: 'cafes',
        filter: `slug=eq.${cafeSlug}`,
      }, (payload) => {
        console.log('Cafe settings updated:', payload.new);
        const updatedCafe = payload.new;
        
        // Update local state with new settings
        if (updatedCafe.settings) {
          const cafeSettings = updatedCafe.settings as CafeSettings;
          
          // Update theme
          if (cafeSettings.theme) {
            setTheme(cafeSettings.theme);
          }
          
          // Update ordering active state
          if (cafeSettings.is_ordering_active !== undefined) {
            setIsOrderingActive(cafeSettings.is_ordering_active);
          }
          
          // Update product images visibility
          if (cafeSettings.show_product_images !== undefined) {
            setShowProductImages(cafeSettings.show_product_images);
          }
          
          // Update online orders
          if (cafeSettings.enableOnlineOrders !== undefined) {
            setEnableOnlineOrders(cafeSettings.enableOnlineOrders);
          }
          
          // Update waiter call
          if (cafeSettings.is_waiter_call_active !== undefined) {
            setEnableWaiterCall(cafeSettings.is_waiter_call_active);
          }
          
          // Update bill request
          if (cafeSettings.is_bill_request_active !== undefined) {
            setEnableBillRequest(cafeSettings.is_bill_request_active);
          }
          
          // Update bill request type
          if (cafeSettings.bill_request_type !== undefined) {
            setEnableBillRequestType(cafeSettings.bill_request_type);
          }
        }
        
        // Update cafe basic info
        setCafe(updatedCafe);
        setCafeIsActive(updatedCafe.is_active !== false);
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [cafeSlug]);

  // Get featured products from all products
  const featuredProducts = allProducts.filter(p => p.is_featured && p.is_available);

  // Filter products based on filter type and category
  const filteredProducts = (() => {
    let products = allProducts;

    // Apply category filter
    if (selectedCategoryId) {
      products = products.filter(p => p.category_id === selectedCategoryId);
    }

    // Apply special filters
    if (filterType === 'featured') {
      products = products.filter(p => p.is_featured && p.is_available);
    } else if (filterType === 'today') {
      // Bugünün önerisi için farklı bir mantık eklenebilir
      // Şimdilik öne çıkan ürünleri kullanıyoruz
      products = products.filter(p => p.is_featured && p.is_available);
    }
    // 'all' durumunda tüm ürünleri göster (kategori filtresi hariç)

    return products;
  })();

  const handleAddToCart = (product: ProductPublicSelect) => {
    addToCart(product);
    const existingItem = cart.find((item) => item.id === product.id);
    const quantity = existingItem ? existingItem.quantity + 1 : 1;
    alert(`${product.name} sepete eklendi (${quantity} adet)`);
  };

  const handleCartClick = () => {
    setShowCheckout(true);
  };

  const handleCallGarson = async () => {
    if (!cafeId || !tableId) {
      alert('Masa bilgisi bulunamadı');
      return;
    }

    const result = await createServiceCall({
      cafeId,
      tableId,
      callType: 'garson',
    });

    if (result.ok) {
      alert('Garson çağrıldı!');
    } else {
      alert('Çağrı başarısız: ' + result.error.message);
    }
  };

  const handleRequestBill = async (paymentType: 'hesap_nakit' | 'hesap_kart') => {
    if (!cafeId || !tableId) {
      alert('Masa bilgisi bulunamadı');
      return;
    }

    const result = await createServiceCall({
      cafeId,
      tableId,
      callType: paymentType,
    });

    if (result.ok) {
      setBillModalOpen(false);
      alert('Hesap isteği iletildi!');
    } else {
      alert('İstek başarısız: ' + result.error.message);
    }
  };

  const handleApplyCoupon = async () => {
    if (!cafeId || !couponCode.trim()) {
      alert('Lütfen kupon kodunu girin');
      return;
    }

    const result = await validateCoupon({
      cafeId,
      code: couponCode,
      orderAmount: cartTotal,
    });

    if (result.ok) {
      setCouponDiscount(result.data.discountAmount);
      setAppliedCoupon(result.data.coupon);
      alert(`Kupon uygulandı! İndirim: ${result.data.discountAmount.toFixed(2)} ₺`);
    } else {
      alert(result.error.message);
    }
  };

  const handleRemoveCoupon = () => {
    setCouponCode('');
    setCouponDiscount(0);
    setAppliedCoupon(null);
  };

  const handleCheckout = async () => {
    if (cart.length === 0) {
      alert("Sepetiniz boş");
      return;
    }

    if (!cafeId) {
      alert("Kafe bilgisi bulunamadı. Lütfen QR kodu yeniden okutunuz.");
      return;
    }

    if (!tableId) {
      alert("Masa bilgisi bulunamadı. Lütfen QR kodu yeniden okutunuz.");
      return;
    }

    setIsSubmitting(true);

    try {
      const orderInput: CreateOrderInput = {
        cafeId,
        tableId: tableId,
        specialRequests: specialRequests || null,
        items: cart.map((item) => ({
          product_id: item.id,
          quantity: item.quantity,
          unit_price: item.price,
          total_price: item.price * item.quantity,
        })),
      };

      const result = await createOrder(orderInput);

      if (result.ok) {
        // Increment coupon usage if applied
        if (appliedCoupon) {
          await incrementCouponUsage(appliedCoupon.id);
        }
        clearCart();
        setShowCheckout(false);
        setSpecialRequests('');
        setCouponCode('');
        setCouponDiscount(0);
        setAppliedCoupon(null);
        // Redirect to order status page
        router.push(`/order-status?order_id=${result.data.id}&cafe_id=${cafeId}&table_id=${tableId}&cafe_slug=${cafeSlug}&table_number=${tableNumber}`);
      } else {
        alert(result.error.message);
      }
    } catch (error) {
      alert("Sipariş oluşturulurken bir hata oluştu");
    } finally {
      setIsSubmitting(false);
    }
  };

  const subtotal = cartTotal;
  const tax = cafe?.show_tax ? subtotal * (cafe?.tax_rate || 0.18) : 0;
  const total = cafe?.show_tax ? subtotal + tax - couponDiscount : subtotal - couponDiscount;

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <Skeleton className="h-8 w-48 mx-auto mb-4" />
          <Skeleton className="h-4 w-32 mx-auto" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Card className="max-w-md mx-auto">
          <CardContent className="pt-12 text-center">
            <div className="text-6xl mb-4">⚠️</div>
            <h3 className="text-xl font-semibold mb-2">Hata</h3>
            <p className="text-muted-foreground">{error}</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!cafeIsActive) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-stone-900 p-4">
        <div className="bg-white border-2 border-orange-500 rounded-2xl p-8 max-w-md w-full text-center shadow-2xl">
          <div className="text-6xl mb-4">⚠️</div>
          <h1 className="text-2xl font-bold text-stone-900 mb-2">Müessese Geçici Olarak Siparişe Kapalıdır</h1>
          <p className="text-stone-600 mb-6">
            Sistemimiz şu an yeni sipariş alımına kapatılmıştır. Lütfen daha sonra tekrar deneyiniz veya garsona danışınız.
          </p>
          <div className="p-3 bg-stone-100 rounded-lg text-xs font-semibold text-stone-500 tracking-wide">
            MASA: {decodeURIComponent(tableNumber).toUpperCase()}
          </div>
        </div>
      </div>
    );
  }

  return (
    <motion.div
      className={`min-h-screen flex ${theme === 'dark' ? 'bg-stone-900 text-white' : 'bg-background'}`}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5 }}
      key={theme}
    >
      <Sidebar 
        cartCount={cartCount} 
        onCartClick={handleCartClick} 
        isAdmin={false} 
        tableNumber={table?.name || tableNumber}
        enableOnlineOrders={enableOnlineOrders}
        theme={theme}
      />
      
      <div className="flex-1 lg:ml-[280px]">
        {/* Cafe Header */}
        {cafe && (
          <div className="container mx-auto px-4 lg:px-6 xl:px-8 py-8">
            <div className="bg-card rounded-card shadow-sm p-6 mb-8 border-t-2 border-dashed border-border">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-6">
                  {cafe.logo_url && (
                    <img src={cafe.logo_url} alt={cafe.name} className="w-20 h-20 rounded-card object-cover shadow-sm" />
                  )}
                  <div>
                    <h1 className="text-3xl font-heading font-medium text-foreground">{cafe.name}</h1>
                    {cafe.description && (
                      <p className="text-muted mt-1">{cafe.description}</p>
                    )}
                  </div>
                </div>
                <Button
                  variant="outline"
                  onClick={() => router.push(`/${cafeSlug}/${tableNumber}/history?cafe_id=${cafeId}`)}
                  className="gap-2 shadow-sm hover:shadow-md rounded-button"
                >
                  📜 Sipariş Geçmişi
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Horizontal Category Scroll Bar */}
        <div className="sticky top-0 z-40 bg-background border-b border-border">
          <div className="container mx-auto px-4 lg:px-6 xl:px-8 py-6">
            <div className="flex gap-4 overflow-x-auto pb-2 scrollbar-hide">
              {categoriesLoading ? (
                <>
                  {[1, 2, 3, 4, 5].map((i) => (
                    <Skeleton key={i} className="h-16 w-32 flex-shrink-0 rounded-button" />
                  ))}
                </>
              ) : categoriesError ? (
                <div className="text-destructive text-sm">{categoriesError}</div>
              ) : categories.length === 0 ? (
                <div className="text-muted-foreground text-sm">Kategori bulunmuyor</div>
              ) : (
                <>
                  <button
                    onClick={() => { setSelectedCategoryId(null); setFilterType('all'); }}
                    className={`flex-shrink-0 px-6 py-3 rounded-button transition-all flex items-center gap-2 shadow-sm border border-stone-200 ${
                      selectedCategoryId === null && filterType === 'all'
                        ? 'text-white'
                        : 'bg-stone-100 text-stone-700 hover:bg-stone-200 border-stone-200'
                    }`}
                    style={selectedCategoryId === null && filterType === 'all' ? { backgroundColor: getThemeColor() } : {}}
                  >
                    <span className="text-xl">🍽️</span>
                    <span className="font-medium">Tümü</span>
                  </button>
                  <button
                    onClick={() => { setSelectedCategoryId(null); setFilterType('featured'); }}
                    className={`flex-shrink-0 px-6 py-3 rounded-button transition-all flex items-center gap-2 shadow-sm border border-stone-200 ${
                      filterType === 'featured'
                        ? 'text-white'
                        : 'bg-stone-100 text-stone-700 hover:bg-stone-200 border-stone-200'
                    }`}
                    style={filterType === 'featured' ? { backgroundColor: getThemeColor() } : {}}
                  >
                    <span className="text-xl">⭐</span>
                    <span className="font-medium">Öne Çıkanlar</span>
                  </button>
                  <button
                    onClick={() => { setSelectedCategoryId(null); setFilterType('today'); }}
                    className={`flex-shrink-0 px-6 py-3 rounded-button transition-all flex items-center gap-2 shadow-sm border border-stone-200 ${
                      filterType === 'today'
                        ? 'text-white'
                        : 'bg-stone-100 text-stone-700 hover:bg-stone-200 border-stone-200'
                    }`}
                    style={filterType === 'today' ? { backgroundColor: getThemeColor() } : {}}
                  >
                    <span className="text-xl">📅</span>
                    <span className="font-medium">Bugünün Önerisi</span>
                  </button>
                  {categories.map((category) => (
                    <button
                      key={category.id}
                      onClick={() => { setSelectedCategoryId(category.id); setFilterType('all'); }}
                      className={`flex-shrink-0 px-6 py-3 rounded-button transition-all flex items-center gap-2 shadow-sm border border-stone-200 ${
                        selectedCategoryId === category.id && filterType === 'all'
                          ? 'text-white'
                          : 'bg-stone-100 text-stone-700 hover:bg-stone-200 border-stone-200'
                      }`}
                      style={selectedCategoryId === category.id && filterType === 'all' ? { backgroundColor: category.color || getThemeColor() } : {}}
                    >
                      <span className="text-xl">{category.icon || '📂'}</span>
                      <span className="font-medium">{category.name}</span>
                    </button>
                  ))}
                </>
              )}
            </div>
          </div>
        </div>

        {/* Campaigns Carousel Banner */}
        {campaigns.length > 0 && (
          <div className="container mx-auto px-4 lg:px-6 xl:px-8 py-8">
            <div className="flex gap-6 overflow-x-auto pb-2 scrollbar-hide">
              {campaigns.map((campaign) => (
                <div
                  key={campaign.id}
                  className="flex-shrink-0 w-80 bg-card rounded-card shadow-sm p-6 border-t-2 border-dashed border-border hover:shadow-md transition-all"
                >
                  <div className="flex items-start gap-4">
                    <div className="text-5xl">{campaign.icon}</div>
                    <div className="flex-1">
                      <h3 className="text-lg font-heading font-medium text-foreground mb-1">{campaign.title}</h3>
                      {campaign.description && (
                        <p className="text-sm text-muted">{campaign.description}</p>
                      )}
                    </div>
                  </div>
                  {campaign.image_url && (
                    <img
                      src={campaign.image_url}
                      alt={campaign.title}
                      className="w-full h-32 object-cover rounded-card mt-4 shadow-sm"
                    />
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Featured Products Hero Grid */}
        {featuredProducts.length > 0 && (
          <div className="container mx-auto px-4 lg:px-6 xl:px-8 py-8">
            <div className="mb-8">
              <h2 className="text-3xl font-heading font-medium mb-2">⭐ Günün Önerileri</h2>
              <p className="text-muted">Şefin seçimleri ve haftanın popüleri</p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {featuredProducts.map((product) => (
                <Card key={product.id} className="overflow-hidden hover:shadow-md transition-all rounded-card shadow-sm">
                  <div className="aspect-video bg-muted relative overflow-hidden">
                    {product.image_url ? (
                      <img
                        src={product.image_url}
                        alt={product.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-6xl">🍽️</div>
                    )}
                    <Badge className="absolute top-3 right-3 bg-primary rounded-pill">⭐ Öne Çıkan</Badge>
                  </div>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-xl font-heading font-medium">{product.name}</CardTitle>
                    {product.description && (
                      <CardDescription className="line-clamp-2 text-muted">{product.description}</CardDescription>
                    )}
                  </CardHeader>
                  <CardContent>
                    <div className="flex items-center justify-between">
                      <span className="text-3xl font-heading font-medium text-foreground font-mono">{product.price.toFixed(2)} ₺</span>
                      <Button
                        onClick={() => handleAddToCart(product)}
                        disabled={!product.is_available}
                        size="lg"
                        className="bg-primary hover:bg-primary/90 text-white rounded-button"
                      >
                        + Sepete Ekle
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        )}

        {/* Products Grid */}
        <div className="container mx-auto px-4 lg:px-6 xl:px-8 py-8">
          {productsLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
                <Card key={i} className="rounded-card shadow-sm">
                  <Skeleton className="aspect-video w-full rounded-t-card" />
                  <CardHeader>
                    <Skeleton className="h-6 w-3/4" />
                    <Skeleton className="h-4 w-1/2" />
                  </CardHeader>
                  <CardContent>
                    <Skeleton className="h-10 w-full rounded-button" />
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : productsError ? (
            <Card className="border-destructive rounded-card shadow-sm">
              <CardContent className="pt-6">
                <p className="text-destructive">{productsError}</p>
              </CardContent>
            </Card>
          ) : filteredProducts.length === 0 ? (
            <Card className="max-w-md mx-auto rounded-card shadow-sm">
              <CardContent className="pt-12 text-center">
                <div className="text-6xl mb-4">🍔</div>
                <h3 className="text-xl font-heading font-medium mb-2">Kafemize Hoş Geldiniz!</h3>
                <p className="text-muted">Menü şu anda hazırlanıyor. Lütfen daha sonra tekrar kontrol edin.</p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {filteredProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  onAddToCart={handleAddToCart}
                  enableOnlineOrders={enableOnlineOrders}
                  showImages={showProductImages}
                />
              ))}
            </div>
          )}
        </div>

        {/* Checkout Modal */}
        {enableOnlineOrders && (
          <Dialog open={showCheckout} onOpenChange={setShowCheckout}>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto rounded-card">
              <DialogHeader>
                <DialogTitle className="text-2xl font-heading font-medium">Sepet Özeti</DialogTitle>
                <DialogDescription className="text-muted">Siparişinizi gözden geçirin ve onaylayın</DialogDescription>
              </DialogHeader>

            {cart.length === 0 ? (
              <div className="text-center py-12">
                <div className="text-6xl mb-4">🛒</div>
                <p className="text-muted text-lg">Sepetiniz boş</p>
              </div>
            ) : (
              <>
                <div className="space-y-4 mb-6">
                  {cart.map((item) => (
                    <div key={item.id} className="flex items-center gap-4 p-4 bg-card rounded-card shadow-sm border-t-2 border-dashed border-border">
                      <div className="flex-1">
                        <h4 className="font-heading font-medium">{item.name}</h4>
                        <p className="text-sm text-muted font-mono">{item.price.toFixed(2)} ₺</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="icon"
                          onClick={() => updateQuantity(item.id, Math.max(0, item.quantity - 1))}
                          disabled={item.quantity <= 1}
                          className="rounded-button border-stone-300 text-stone-700 hover:bg-stone-100"
                        >
                          -
                        </Button>
                        <span className="w-8 text-center font-medium font-mono">{item.quantity}</span>
                        <Button
                          variant="outline"
                          size="icon"
                          onClick={() => updateQuantity(item.id, item.quantity + 1)}
                          className="rounded-button border-stone-300 text-stone-700 hover:bg-stone-100"
                        >
                          +
                        </Button>
                      </div>
                      <div className="text-right">
                        <p className="font-heading font-medium text-foreground font-mono">{(item.price * item.quantity).toFixed(2)} ₺</p>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => removeFromCart(item.id)}
                          className="text-destructive hover:bg-destructive/10"
                        >
                          Sil
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="border-t border-border pt-6 space-y-4">
                  <div>
                    <Label htmlFor="special-requests" className="text-muted uppercase tracking-wider text-xs">Mutfak Notu / Özel İstek</Label>
                    <Input
                      id="special-requests"
                      placeholder="Örn: Limonlu olsun, acısı az olsun..."
                      value={specialRequests}
                      onChange={(e) => setSpecialRequests(e.target.value)}
                      className="mt-2 rounded-button"
                    />
                  </div>

                  <div>
                    <Label htmlFor="coupon-code" className="text-muted uppercase tracking-wider text-xs">İndirim Kuponu</Label>
                    <div className="flex gap-2 mt-2">
                      <Input
                        id="coupon-code"
                        placeholder="Kupon kodunu girin"
                        value={couponCode}
                        onChange={(e) => setCouponCode(e.target.value)}
                        disabled={!!appliedCoupon}
                        className="rounded-button"
                      />
                      {appliedCoupon ? (
                        <Button
                          variant="outline"
                          onClick={handleRemoveCoupon}
                          className="text-destructive border-destructive hover:bg-destructive/10 rounded-button"
                        >
                          Kaldır
                        </Button>
                      ) : (
                        <Button
                          variant="outline"
                          onClick={handleApplyCoupon}
                          className="border-stone-300 text-stone-700 hover:bg-stone-100 rounded-button"
                        >
                          Uygula
                        </Button>
                      )}
                    </div>
                    {appliedCoupon && (
                      <div className="mt-2 text-sm text-success font-medium">
                        ✓ {appliedCoupon.code} kuponu uygulandı (-{couponDiscount.toFixed(2)} ₺)
                      </div>
                    )}
                  </div>

                  <div className="border-t border-border pt-4 space-y-3">
                    <div className="flex justify-between text-muted">
                      <span>Ara Toplam</span>
                      <span className="font-mono">{subtotal.toFixed(2)} ₺</span>
                    </div>
                    {cafe?.show_tax && (
                      <div className="flex justify-between text-muted">
                        <span>KDV (%{((cafe?.tax_rate || 0.18) * 100).toFixed(0)})</span>
                        <span className="font-mono">{tax.toFixed(2)} ₺</span>
                      </div>
                    )}
                    <div className="flex justify-between text-xl font-heading font-medium">
                      <span>Toplam</span>
                      <span className="text-foreground font-mono">{total.toFixed(2)} ₺</span>
                    </div>
                  </div>
                </div>

                <DialogFooter className="pt-6">
                  <Button
                    onClick={handleCheckout}
                    disabled={isSubmitting}
                    className="bg-primary hover:bg-primary/90 text-white rounded-button w-full"
                    size="lg"
                  >
                    {isSubmitting ? 'İşleniyor...' : 'Siparişi Tamamla'}
                  </Button>
                </DialogFooter>
              </>
            )}
          </DialogContent>
        </Dialog>
        )}

        {/* Floating Service Call Buttons */}
        <ServiceFab
          cafeId={cafeId}
          tableId={tableId}
          enableWaiterCall={enableWaiterCall}
          enableBillRequest={enableBillRequest}
          billRequestType={enableBillRequestType}
        />

        {/* Bill Request Modal */}
        <Dialog open={billModalOpen} onOpenChange={setBillModalOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Hesap İste</DialogTitle>
              <DialogDescription>Ödeme yöntemini seçin</DialogDescription>
            </DialogHeader>
            <div className="space-y-3">
              <Button
                onClick={() => handleRequestBill('hesap_nakit')}
                className="w-full"
                variant="outline"
              >
                💵 Nakit
              </Button>
              <Button
                onClick={() => handleRequestBill('hesap_kart')}
                className="w-full"
                variant="outline"
              >
                💳 Kredi Kartı
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </motion.div>
  );
}

export default function CafeMenuPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-background flex items-center justify-center">Yükleniyor...</div>}>
      <CafeMenuContent />
    </Suspense>
  );
}
