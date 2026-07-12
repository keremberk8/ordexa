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
import { getCafeBySlug } from '@/lib/db/services/cafeService';
import { getTableByCafeSlugAndTableNumber } from '@/lib/db/services/cafeService';
import type { ProductPublicSelect } from '@/lib/db/services/productService';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Navbar } from '@/components/Navbar';

export const dynamic = 'force-dynamic';

function ProductCard({ product, onAddToCart }: { product: ProductPublicSelect, onAddToCart: (product: ProductPublicSelect) => void }) {
  return (
    <Card className={`overflow-hidden transition-all hover:shadow-xl rounded-2xl ${!product.is_available ? 'opacity-60' : ''}`}>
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
            <Badge className="bg-destructive text-white text-lg px-4 py-2 rounded-xl">Tükendi</Badge>
          </div>
        )}
      </div>
      <CardHeader className="pb-3">
        <CardTitle className="text-lg line-clamp-1">{product.name}</CardTitle>
        {product.description && (
          <CardDescription className="line-clamp-2">{product.description}</CardDescription>
        )}
      </CardHeader>
      <CardContent>
        <div className="flex items-center justify-between">
          <span className="text-2xl font-bold text-primary">{product.price.toFixed(2)} ₺</span>
          <Button
            onClick={() => onAddToCart(product)}
            disabled={!product.is_available}
            size="lg"
            className="bg-primary hover:bg-primary/90"
          >
            + Sepete Ekle
          </Button>
        </div>
      </CardContent>
    </Card>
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
        // Fetch cafe by slug
        const cafeResult = await getCafeBySlug(cafeSlug);
        if (!cafeResult.ok) {
          setError(cafeResult.error.message);
          setLoading(false);
          return;
        }
        
        setCafe(cafeResult.data);
        setCafeId(cafeResult.data.id);

        // Fetch table by cafe slug and table number
        const tableResult = await getTableByCafeSlugAndTableNumber(cafeSlug, tableNumber);
        if (!tableResult.ok) {
          setError(tableResult.error.message);
          setLoading(false);
          return;
        }
        
        setTable(tableResult.data);
        setTableId(tableResult.data.id);
      } catch (err) {
        setError('Bir hata oluştu');
      } finally {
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

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-muted/20">
      <Navbar cartCount={cartCount} onCartClick={handleCartClick} isAdmin={false} tableNumber={table?.name || tableNumber} />
      
      {/* Cafe Header */}
      {cafe && (
        <div className="container mx-auto px-4 py-8">
          <div className="bg-white rounded-2xl shadow-lg p-6 mb-8">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-6">
                {cafe.logo_url && (
                  <img src={cafe.logo_url} alt={cafe.name} className="w-20 h-20 rounded-xl object-cover shadow-md" />
                )}
                <div>
                  <h1 className="text-3xl font-bold text-gray-900">{cafe.name}</h1>
                  {cafe.description && (
                    <p className="text-muted-foreground mt-1">{cafe.description}</p>
                  )}
                </div>
              </div>
              <Button
                variant="outline"
                onClick={() => router.push(`/${cafeSlug}/${tableNumber}/history?cafe_id=${cafeId}`)}
                className="gap-2 shadow-sm hover:shadow-md transition-shadow"
              >
                📜 Sipariş Geçmişi
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Horizontal Category Scroll Bar */}
      <div className="sticky top-16 z-40 bg-background border-b">
        <div className="container mx-auto px-4 py-4">
          <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-hide">
            {categoriesLoading ? (
              <>
                {[1, 2, 3, 4, 5].map((i) => (
                  <Skeleton key={i} className="h-16 w-32 flex-shrink-0 rounded-lg" />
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
                  className={`flex-shrink-0 px-6 py-3 rounded-lg border-2 transition-all flex items-center gap-2 ${
                    selectedCategoryId === null && filterType === 'all'
                      ? 'border-primary bg-primary text-primary-foreground'
                      : 'border-border hover:border-primary/50'
                  }`}
                >
                  <span className="text-xl">🍽️</span>
                  <span className="font-medium">Tümü</span>
                </button>
                <button
                  onClick={() => { setSelectedCategoryId(null); setFilterType('featured'); }}
                  className={`flex-shrink-0 px-6 py-3 rounded-lg border-2 transition-all flex items-center gap-2 ${
                    filterType === 'featured'
                      ? 'border-primary bg-primary text-primary-foreground'
                      : 'border-border hover:border-primary/50'
                  }`}
                >
                  <span className="text-xl">⭐</span>
                  <span className="font-medium">Öne Çıkanlar</span>
                </button>
                <button
                  onClick={() => { setSelectedCategoryId(null); setFilterType('today'); }}
                  className={`flex-shrink-0 px-6 py-3 rounded-lg border-2 transition-all flex items-center gap-2 ${
                    filterType === 'today'
                      ? 'border-primary bg-primary text-primary-foreground'
                      : 'border-border hover:border-primary/50'
                  }`}
                >
                  <span className="text-xl">🌟</span>
                  <span className="font-medium">Bugünün Önerisi</span>
                </button>
                {categories.map((category) => (
                  <button
                    key={category.id}
                    onClick={() => { setSelectedCategoryId(category.id); setFilterType('all'); }}
                    className={`flex-shrink-0 px-6 py-3 rounded-lg border-2 transition-all flex items-center gap-2 ${
                      selectedCategoryId === category.id && filterType === 'all'
                        ? 'border-primary bg-primary text-primary-foreground'
                        : 'border-border hover:border-primary/50'
                    }`}
                    style={selectedCategoryId === category.id && filterType === 'all' ? { backgroundColor: category.color || undefined } : {}}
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
        <div className="container mx-auto px-4 py-6">
          <div className="flex gap-4 overflow-x-auto pb-2 scrollbar-hide">
            {campaigns.map((campaign) => (
              <div
                key={campaign.id}
                className="flex-shrink-0 w-80 bg-gradient-to-br from-primary/20 to-primary/5 rounded-2xl p-6 border-2 border-primary/30 hover:border-primary/50 transition-all shadow-lg hover:shadow-xl"
              >
                <div className="flex items-start gap-4">
                  <div className="text-5xl">{campaign.icon}</div>
                  <div className="flex-1">
                    <h3 className="text-lg font-bold text-primary mb-1">{campaign.title}</h3>
                    {campaign.description && (
                      <p className="text-sm text-muted-foreground">{campaign.description}</p>
                    )}
                  </div>
                </div>
                {campaign.image_url && (
                  <img
                    src={campaign.image_url}
                    alt={campaign.title}
                    className="w-full h-32 object-cover rounded-xl mt-4 shadow-md"
                  />
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Featured Products Hero Grid */}
      {featuredProducts.length > 0 && (
        <div className="container mx-auto px-4 py-8 bg-gradient-to-b from-primary/5 to-background">
          <div className="mb-6">
            <h2 className="text-3xl font-bold mb-2">⭐ Günün Önerileri</h2>
            <p className="text-muted-foreground">Şefin seçimleri ve haftanın popüleri</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {featuredProducts.map((product) => (
              <Card key={product.id} className="overflow-hidden hover:shadow-xl transition-all border-2 border-primary/20 rounded-2xl">
                <div className="aspect-video bg-gradient-to-br from-primary/10 to-primary/5 relative overflow-hidden">
                  {product.image_url ? (
                    <img
                      src={product.image_url}
                      alt={product.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-6xl">🍽️</div>
                  )}
                  <Badge className="absolute top-3 right-3 bg-primary">⭐ Öne Çıkan</Badge>
                </div>
                <CardHeader className="pb-3">
                  <CardTitle className="text-xl">{product.name}</CardTitle>
                  {product.description && (
                    <CardDescription className="line-clamp-2">{product.description}</CardDescription>
                  )}
                </CardHeader>
                <CardContent>
                  <div className="flex items-center justify-between">
                    <span className="text-3xl font-bold text-primary">{product.price.toFixed(2)} ₺</span>
                    <Button
                      onClick={() => handleAddToCart(product)}
                      disabled={!product.is_available}
                      size="lg"
                      className="bg-primary hover:bg-primary/90"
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
      <div className="container mx-auto px-4 py-8">
        {productsLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
              <Card key={i} className="rounded-2xl">
                <Skeleton className="aspect-video w-full rounded-t-2xl" />
                <CardHeader>
                  <Skeleton className="h-6 w-3/4" />
                  <Skeleton className="h-4 w-1/2" />
                </CardHeader>
                <CardContent>
                  <Skeleton className="h-10 w-full rounded-xl" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : productsError ? (
          <Card className="border-destructive rounded-2xl">
            <CardContent className="pt-6">
              <p className="text-destructive">{productsError}</p>
            </CardContent>
          </Card>
        ) : filteredProducts.length === 0 ? (
          <Card className="max-w-md mx-auto rounded-2xl shadow-lg">
            <CardContent className="pt-12 text-center">
              <div className="text-6xl mb-4">🍔</div>
              <h3 className="text-xl font-semibold mb-2">Kafemize Hoş Geldiniz!</h3>
              <p className="text-muted-foreground">Menü şu anda hazırlanıyor. Lütfen daha sonra tekrar kontrol edin.</p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {filteredProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                onAddToCart={handleAddToCart}
              />
            ))}
          </div>
        )}
      </div>

      {/* Checkout Modal */}
      <Dialog open={showCheckout} onOpenChange={setShowCheckout}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-2xl">Sepet Özeti</DialogTitle>
            <DialogDescription>Siparişinizi gözden geçirin ve onaylayın</DialogDescription>
          </DialogHeader>

          {cart.length === 0 ? (
            <div className="text-center py-12">
              <div className="text-6xl mb-4">🛒</div>
              <p className="text-muted-foreground text-lg">Sepetiniz boş</p>
            </div>
          ) : (
            <>
              <div className="space-y-4 mb-6">
                {cart.map((item) => (
                  <div key={item.id} className="flex items-center gap-4 p-4 bg-muted rounded-lg">
                    <div className="flex-1">
                      <h4 className="font-semibold">{item.name}</h4>
                      <p className="text-sm text-muted-foreground">{item.price.toFixed(2)} ₺</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="icon"
                        onClick={() => updateQuantity(item.id, Math.max(0, item.quantity - 1))}
                        disabled={item.quantity <= 1}
                      >
                        -
                      </Button>
                      <span className="w-8 text-center font-medium">{item.quantity}</span>
                      <Button
                        variant="outline"
                        size="icon"
                        onClick={() => updateQuantity(item.id, item.quantity + 1)}
                      >
                        +
                      </Button>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-primary">{(item.price * item.quantity).toFixed(2)} ₺</p>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => removeFromCart(item.id)}
                        className="text-destructive hover:text-destructive"
                      >
                        Sil
                      </Button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="border-t pt-6 space-y-4">
                <div>
                  <Label htmlFor="special-requests">Mutfak Notu / Özel İstek</Label>
                  <Input
                    id="special-requests"
                    placeholder="Örn: Limonlu olsun, acısı az olsun..."
                    value={specialRequests}
                    onChange={(e) => setSpecialRequests(e.target.value)}
                    className="mt-2"
                  />
                </div>

                <div>
                  <Label htmlFor="coupon-code">İndirim Kuponu</Label>
                  <div className="flex gap-2 mt-2">
                    <Input
                      id="coupon-code"
                      placeholder="Kupon kodunu girin"
                      value={couponCode}
                      onChange={(e) => setCouponCode(e.target.value)}
                      disabled={!!appliedCoupon}
                    />
                    {appliedCoupon ? (
                      <Button
                        variant="outline"
                        onClick={handleRemoveCoupon}
                        className="text-destructive"
                      >
                        Kaldır
                      </Button>
                    ) : (
                      <Button
                        variant="outline"
                        onClick={handleApplyCoupon}
                      >
                        Uygula
                      </Button>
                    )}
                  </div>
                  {appliedCoupon && (
                    <div className="mt-2 text-sm text-green-600 font-medium">
                      ✓ {appliedCoupon.code} kuponu uygulandı (-{couponDiscount.toFixed(2)} ₺)
                    </div>
                  )}
                </div>

                <div className="border-t pt-4 space-y-3">
                <div className="flex justify-between text-muted-foreground">
                  <span>Ara Toplam</span>
                  <span>{subtotal.toFixed(2)} ₺</span>
                </div>
                {cafe?.show_tax && (
                  <div className="flex justify-between text-muted-foreground">
                    <span>KDV (%{((cafe?.tax_rate || 0.18) * 100).toFixed(0)})</span>
                    <span>{tax.toFixed(2)} ₺</span>
                  </div>
                )}
                <div className="flex justify-between text-xl font-bold">
                  <span>Toplam</span>
                  <span className="text-primary">{total.toFixed(2)} ₺</span>
                </div>
                </div>
              </div>

              <DialogFooter className="pt-6">
                <Button
                  onClick={handleCheckout}
                  disabled={isSubmitting}
                  className="w-full bg-primary hover:bg-primary/90 text-lg py-6"
                >
                  {isSubmitting ? (
                    <>
                      <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2" />
                      Sipariş Gönderiliyor...
                    </>
                  ) : (
                    "Siparişi Onayla ve Gönder"
                  )}
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Floating Service Call Buttons */}
      {cafeId && tableId && (
        <div className="fixed bottom-6 right-6 flex flex-col gap-3 z-50">
          <Button
            onClick={handleCallGarson}
            className="w-14 h-14 rounded-full shadow-lg bg-primary hover:bg-primary/90 flex items-center justify-center text-2xl"
            title="Garson Çağır"
          >
            🧑‍🍳
          </Button>
          <Button
            onClick={() => setBillModalOpen(true)}
            className="w-14 h-14 rounded-full shadow-lg bg-secondary hover:bg-secondary/90 flex items-center justify-center text-2xl"
            title="Hesap İste"
          >
            💳
          </Button>
        </div>
      )}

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
  );
}

export default function CafeMenuPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-background flex items-center justify-center">Yükleniyor...</div>}>
      <CafeMenuContent />
    </Suspense>
  );
}
