'use client';

import React, { useEffect, useState, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Tesseract from 'tesseract.js';
import { MenuImporter } from '@/components/MenuImporter';
import { 
  getCategoriesByCafe, 
  createCategoryForCafe, 
  updateCategoryForCafe,
  CategoryAdminSelect,
  UpdateCategoryInput 
} from '@/lib/db/services/categoryService';
import { 
  getProductsByCafeForAdmin, 
  createProduct, 
  updateProduct,
  ProductAdminSelect,
  CreateProductInput,
  UpdateProductInput 
} from '@/lib/db/services/productService';
import {
  getCampaignsByCafe,
  createCampaign,
  updateCampaign,
  deleteCampaign
} from '@/lib/db/services/campaignService';
import {
  getCouponsByCafe,
  createCoupon,
  deleteCoupon
} from '@/lib/db/services/couponService';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
// import { Switch } from '@/components/ui/switch';
// import { useToastClient } from '@/hooks/use-toast';

export const dynamic = 'force-dynamic';

const DEFAULT_IMAGES = [
  { name: 'Hamburger', url: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=400&h=300&fit=crop', emoji: '🍔' },
  { name: 'Pizza', url: 'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=400&h=300&fit=crop', emoji: '🍕' },
  { name: 'Kahve', url: 'https://images.unsplash.com/photo-1509042239860-f550ce710b93?w=400&h=300&fit=crop', emoji: '☕' },
  { name: 'Tatlı', url: 'https://images.unsplash.com/photo-1551024601-bec78aea704b?w=400&h=300&fit=crop', emoji: '🍰' },
  { name: 'İçecek', url: 'https://images.unsplash.com/photo-1544145945-f90425340c7e?w=400&h=300&fit=crop', emoji: '🥤' },
  { name: 'Salata', url: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=400&h=300&fit=crop', emoji: '🥗' },
  { name: 'Kebap', url: 'https://images.unsplash.com/photo-1603360946369-dc9bb6258143?w=400&h=300&fit=crop', emoji: '🥙' },
  { name: 'Tavuk', url: 'https://images.unsplash.com/photo-1598515214211-89d3c73ae83b?w=400&h=300&fit=crop', emoji: '🍗' },
];

function AdminMenuContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const cafeId = searchParams.get('cafe_id');
  const [categories, setCategories] = useState<CategoryAdminSelect[]>([]);
  const [products, setProducts] = useState<ProductAdminSelect[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'categories' | 'products' | 'campaigns' | 'coupons'>('categories');
  const [productAddMethod, setProductAddMethod] = useState<'manual' | 'bulk' | 'ocr'>('manual');
  const [categoryDialogOpen, setCategoryDialogOpen] = useState(false);
  const [productDialogOpen, setProductDialogOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<CategoryAdminSelect | null>(null);
  const [categoryForm, setCategoryForm] = useState({
    name: '',
    description: '',
    icon: '',
    color: '',
    sort_order: 0,
    is_active: true,
  });

  const [editingProduct, setEditingProduct] = useState<ProductAdminSelect | null>(null);
  const [productForm, setProductForm] = useState({
    name: '',
    description: '',
    price: 0,
    image_url: '',
    category_id: '',
    department: 'kitchen',
    is_available: true,
    is_featured: false,
    sort_order: 0,
    stock: 0,
  });

  const [bulkText, setBulkText] = useState('');
  const [parsedProducts, setParsedProducts] = useState<Array<{ name: string; price: number; description: string; category: string }>>([]);
  const [ocrImage, setOcrImage] = useState<string | null>(null);
  const [ocrResults, setOcrResults] = useState<Array<{ name: string; price: number; description: string; category: string }>>([]);
  const [selectedDefaultImage, setSelectedDefaultImage] = useState<string | null>(null);
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [campaigns, setCampaigns] = useState<any[]>([]);
  const [campaignDialogOpen, setCampaignDialogOpen] = useState(false);
  const [editingCampaign, setEditingCampaign] = useState<any>(null);
  const [selectedCampaignProducts, setSelectedCampaignProducts] = useState<string[]>([]);
  const [campaignForm, setCampaignForm] = useState({
    title: '',
    description: '',
    image_url: '',
    icon: '🎉',
    discount_price: 0,
    is_active: true,
    sort_order: 0,
  });
  const [coupons, setCoupons] = useState<any[]>([]);
  const [couponDialogOpen, setCouponDialogOpen] = useState(false);
  const [couponForm, setCouponForm] = useState({
    code: '',
    discountType: 'fixed' as 'fixed' | 'percentage',
    discountValue: 0,
    minOrderAmount: 0,
    maxDiscountAmount: 0,
    usageLimit: 0,
  });

  const fetchData = async () => {
    if (!cafeId) {
      setLoading(false);
      return;
    }

    setLoading(true);
    const [catsResult, prodsResult, campaignsResult, couponsResult] = await Promise.all([
      getCategoriesByCafe(cafeId),
      getProductsByCafeForAdmin(cafeId),
      getCampaignsByCafe(cafeId),
      getCouponsByCafe(cafeId),
    ]);
    
    if (catsResult.ok) setCategories(catsResult.data);
    if (prodsResult.ok) setProducts(prodsResult.data);
    if (campaignsResult.ok) setCampaigns(campaignsResult.data);
    if (couponsResult.ok) setCoupons(couponsResult.data);
    
    setLoading(false);
  };

  useEffect(() => {
    fetchData();
  }, [cafeId]);

  const handleCampaignSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cafeId) return;

    if (editingCampaign) {
      const result = await updateCampaign(editingCampaign.id, campaignForm);
      if (result.ok) {
        setCampaigns(campaigns.map(c => c.id === editingCampaign.id ? result.data : c));
        setCampaignDialogOpen(false);
        setEditingCampaign(null);
        setSelectedCampaignProducts([]);
      } else {
        alert(result.error.message);
      }
    } else {
      const campaignProducts = selectedCampaignProducts.map(productId => ({
        product_id: productId,
        discount_price: campaignForm.discount_price,
      }));
      
      const result = await createCampaign({ cafeId, ...campaignForm, products: campaignProducts });
      if (result.ok) {
        setCampaigns([...campaigns, result.data]);
        setCampaignDialogOpen(false);
        setCampaignForm({ title: '', description: '', image_url: '', icon: '🎉', discount_price: 0, is_active: true, sort_order: 0 });
        setSelectedCampaignProducts([]);
      } else {
        alert(result.error.message);
      }
    }
  };

  const handleEditCampaign = (campaign: any) => {
    setEditingCampaign(campaign);
    setCampaignForm({
      title: campaign.title,
      description: campaign.description || '',
      image_url: campaign.image_url || '',
      icon: campaign.icon || '🎉',
      discount_price: campaign.discount_price || 0,
      is_active: campaign.is_active,
      sort_order: campaign.sort_order || 0,
    });
    setCampaignDialogOpen(true);
  };

  const handleDeleteCampaign = async (campaignId: string) => {
    if (!confirm('Bu kampanyayı silmek istediğinizden emin misiniz?')) return;
    
    const result = await deleteCampaign(campaignId);
    if (result.ok) {
      setCampaigns(campaigns.filter(c => c.id !== campaignId));
    } else {
      alert(result.error.message);
    }
  };

  const handleCouponSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cafeId) return;

    const result = await createCoupon({
      cafeId,
      code: couponForm.code,
      discountType: couponForm.discountType,
      discountValue: couponForm.discountValue,
      minOrderAmount: couponForm.minOrderAmount || undefined,
      maxDiscountAmount: couponForm.maxDiscountAmount || undefined,
      usageLimit: couponForm.usageLimit || undefined,
    });

    if (result.ok) {
      setCoupons([...coupons, result.data]);
      setCouponDialogOpen(false);
      setCouponForm({
        code: '',
        discountType: 'fixed',
        discountValue: 0,
        minOrderAmount: 0,
        maxDiscountAmount: 0,
        usageLimit: 0,
      });
    } else {
      alert(result.error.message);
    }
  };

  const handleDeleteCoupon = async (couponId: string) => {
    if (!confirm('Bu kuponu silmek istediğinizden emin misiniz?')) return;
    
    const result = await deleteCoupon(couponId);
    if (result.ok) {
      setCoupons(coupons.filter(c => c.id !== couponId));
    } else {
      alert(result.error.message);
    }
  };

  const handleCategorySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!cafeId) {
      alert("Kafe bilgisi bulunamadı");
      return;
    }

    if (!categoryForm.name.trim()) {
      alert("Kategori adı zorunludur");
      return;
    }

    if (editingCategory) {
      const result = await updateCategoryForCafe(cafeId, editingCategory.id, categoryForm as UpdateCategoryInput);
      if (result.ok) {
        setCategories(categories.map(c => c.id === editingCategory.id ? result.data : c));
        alert("Kategori güncellendi");
      } else {
        alert(`Hata: ${result.error.message}`);
      }
    } else {
      const result = await createCategoryForCafe(cafeId, categoryForm);
      if (result.ok) {
        setCategories([...categories, result.data]);
        alert("Kategori oluşturuldu");
      } else {
        alert(`Hata: ${result.error.message}`);
      }
    }
    
    setCategoryDialogOpen(false);
    setEditingCategory(null);
    setCategoryForm({ name: '', description: '', icon: '', color: '', sort_order: 0, is_active: true });
  };

  const handleProductSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!cafeId) {
      alert("Kafe bilgisi bulunamadı");
      return;
    }

    if (!productForm.name.trim()) {
      alert("Ürün adı zorunludur");
      return;
    }

    if (productForm.price <= 0) {
      alert("Fiyat 0'dan büyük olmalıdır");
      return;
    }

    if (!productForm.category_id) {
      alert("Kategori seçimi zorunludur");
      return;
    }
    
    const input: CreateProductInput = {
      cafeId,
      ...productForm,
      category_id: productForm.category_id || null,
    };

    if (editingProduct) {
      const result = await updateProduct(cafeId, editingProduct.id, productForm as UpdateProductInput);
      if (result.ok) {
        setProducts(products.map(p => p.id === editingProduct.id ? result.data : p));
        alert("Ürün güncellendi");
      } else {
        alert(result.error.message);
      }
    } else {
      const result = await createProduct(input);
      if (result.ok) {
        setProducts([...products, result.data]);
        alert("Ürün oluşturuldu");
      } else {
        alert(result.error.message);
      }
    }
    
    setProductDialogOpen(false);
    setEditingProduct(null);
    setProductForm({ name: '', description: '', price: 0, image_url: '', category_id: '', department: 'kitchen', is_available: true, is_featured: false, sort_order: 0, stock: 0 });
  };

  const editCategory = (category: CategoryAdminSelect) => {
    setEditingCategory(category);
    setCategoryForm({
      name: category.name,
      description: category.description || '',
      icon: category.icon || '',
      color: category.color || '',
      sort_order: category.sort_order || 0,
      is_active: category.is_active ?? true,
    });
    setCategoryDialogOpen(true);
  };

  const editProduct = (product: ProductAdminSelect) => {
    setEditingProduct(product);
    setProductForm({
      name: product.name,
      description: product.description || '',
      price: product.price,
      image_url: product.image_url || '',
      category_id: product.category_id || '',
      department: (product as any).department || 'kitchen',
      is_available: product.is_available,
      is_featured: product.is_featured,
      sort_order: product.sort_order,
      stock: (product as any).stock || 0,
    });
    setProductDialogOpen(true);
  };

  const handleQuickPriceUpdate = async (productId: string, newPrice: number) => {
    if (!cafeId) {
      alert("Kafe bilgisi bulunamadı");
      return;
    }

    const result = await updateProduct(cafeId, productId, { price: newPrice });
    if (result.ok) {
      setProducts(products.map(p => p.id === productId ? result.data : p));
      alert("Fiyat güncellendi");
    } else {
      alert(result.error.message);
    }
  };

  const parseBulkText = () => {
    const lines = bulkText.split('\n').filter(line => line.trim());
    const parsed = lines.map(line => {
      // Try different separators: -, |, ;, comma, tab
      let parts: string[] = [];
      if (line.includes('-')) {
        parts = line.split('-').map(p => p.trim());
      } else if (line.includes('|')) {
        parts = line.split('|').map(p => p.trim());
      } else if (line.includes(';')) {
        parts = line.split(';').map(p => p.trim());
      } else if (line.includes(',')) {
        parts = line.split(',').map(p => p.trim());
      } else {
        parts = line.split(/\s+/).filter(p => p.trim());
      }

      if (parts.length >= 2) {
        const name = parts[0];
        // Find price in remaining parts (look for numbers with currency symbols)
        let price = 0;
        let description = '';
        let priceIndex = -1;

        for (let i = 1; i < parts.length; i++) {
          const part = parts[i];
          // Check if this part contains a price
          const priceMatch = part.match(/[\d.,]+/);
          if (priceMatch) {
            const priceStr = priceMatch[0].replace(/[^\d.,]/g, '');
            const parsedPrice = parseFloat(priceStr.replace(',', '.')) || 0;
            if (parsedPrice > 0) {
              price = parsedPrice;
              priceIndex = i;
              break;
            }
          }
        }

        // If no price found in parts, try to extract from the whole line
        if (price === 0) {
          const priceMatch = line.match(/[\d.,]+\s*(TL|₺|\$|€)?/i);
          if (priceMatch) {
            const priceStr = priceMatch[0].replace(/[^\d.,]/g, '');
            price = parseFloat(priceStr.replace(',', '.')) || 0;
          }
        }

        // Build description from parts after price
        if (priceIndex > 0) {
          description = parts.slice(priceIndex + 1).join(' ');
        } else if (parts.length > 2) {
          description = parts.slice(2).join(' ');
        }

        // Clean up description - remove currency symbols and numbers
        description = description.replace(/TL|₺|\$|€|£/gi, '').trim();

        // Auto-detect category based on product name
        let category = 'Diğer';
        const nameLower = name.toLowerCase();
        
        if (nameLower.includes('kahve') || nameLower.includes('latte') || nameLower.includes('espresso') || 
            nameLower.includes('americano') || nameLower.includes('cappuccino') || nameLower.includes('mocha') || 
            nameLower.includes('filtre') || nameLower.includes('türk')) {
          category = 'Kahveler';
        } else if (nameLower.includes('çay') || nameLower.includes('matcha') || nameLower.includes('bitki')) {
          category = 'Çaylar';
        } else if (nameLower.includes('tatlı') || nameLower.includes('trileçe') || nameLower.includes('cheesecake') || 
                   nameLower.includes('pasta') || nameLower.includes('tiramisu') || nameLower.includes('waffle') || 
                   nameLower.includes('dondurma')) {
          category = 'Tatlılar';
        } else if (nameLower.includes('burger') || nameLower.includes('sandviç') || nameLower.includes('tost')) {
          category = 'Burgerler ve Sandviçler';
        } else if (nameLower.includes('pizza')) {
          category = 'Pizzalar';
        } else if (nameLower.includes('salata')) {
          category = 'Salatalar';
        } else if (nameLower.includes('çorba')) {
          category = 'Çorbalar';
        } else if (nameLower.includes('kola') || nameLower.includes('gazoz') || nameLower.includes('limonata') || 
                   nameLower.includes('meyve suyu') || nameLower.includes('ayran')) {
          category = 'Soğuk İçecekler';
        } else if (nameLower.includes('su')) {
          category = 'Sular';
        } else if (nameLower.includes('kahvaltı') || nameLower.includes('omlet') || nameLower.includes('menemen')) {
          category = 'Kahvaltılıklar';
        } else if (nameLower.includes('yemek') || nameLower.includes('et') || nameLower.includes('tavuk') || 
                   nameLower.includes('balık')) {
          category = 'Ana Yemekler';
        }

        if (price > 0) {
          return { name, price, description, category };
        }
      }
      return null;
    }).filter(Boolean) as Array<{ name: string; price: number; description: string; category: string }>;
    setParsedProducts(parsed);
  };

  const handleOcrUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = async () => {
        setOcrImage(reader.result as string);
        
        try {
          const result = await Tesseract.recognize(
            file,
            'tur',
            {
              logger: (m: any) => console.log(m)
            }
          );
          
          const text = result.data.text;
          const lines = text.split('\n').filter(line => line.trim());
          
          const parsed = lines.map(line => {
            // Try to extract price from the line
            const priceMatch = line.match(/(\d+[.,]?\d*)\s*(?:₺|TL|tl)?/);
            const price = priceMatch ? parseFloat(priceMatch[1].replace(',', '.')) : 0;
            
            // Remove price from line to get name
            const name = line.replace(/(\d+[.,]?\d*)\s*(?:₺|TL|tl)?/g, '').trim();
            
            // Auto-detect category based on product name
            let category = 'Diğer';
            const nameLower = name.toLowerCase();
            
            if (nameLower.includes('kahve') || nameLower.includes('latte') || nameLower.includes('espresso') || 
                nameLower.includes('americano') || nameLower.includes('cappuccino') || nameLower.includes('mocha') || 
                nameLower.includes('filtre') || nameLower.includes('türk')) {
              category = 'Kahveler';
            } else if (nameLower.includes('çay') || nameLower.includes('matcha') || nameLower.includes('bitki')) {
              category = 'Çaylar';
            } else if (nameLower.includes('tatlı') || nameLower.includes('trileçe') || nameLower.includes('cheesecake') || 
                       nameLower.includes('pasta') || nameLower.includes('tiramisu') || nameLower.includes('waffle') || 
                       nameLower.includes('dondurma')) {
              category = 'Tatlılar';
            } else if (nameLower.includes('burger') || nameLower.includes('sandviç') || nameLower.includes('tost')) {
              category = 'Burgerler ve Sandviçler';
            } else if (nameLower.includes('pizza')) {
              category = 'Pizzalar';
            } else if (nameLower.includes('salata')) {
              category = 'Salatalar';
            } else if (nameLower.includes('çorba')) {
              category = 'Çorbalar';
            } else if (nameLower.includes('kola') || nameLower.includes('gazoz') || nameLower.includes('limonata') || 
                       nameLower.includes('meyve suyu') || nameLower.includes('ayran')) {
              category = 'Soğuk İçecekler';
            } else if (nameLower.includes('su')) {
              category = 'Sular';
            } else if (nameLower.includes('kahvaltı') || nameLower.includes('omlet') || nameLower.includes('menemen')) {
              category = 'Kahvaltılıklar';
            } else if (nameLower.includes('yemek') || nameLower.includes('et') || nameLower.includes('tavuk') || 
                       nameLower.includes('balık')) {
              category = 'Ana Yemekler';
            }
            
            if (name && price > 0) {
              return { name, price, description: '', category };
            }
            return null;
          }).filter(Boolean) as Array<{ name: string; price: number; description: string; category: string }>;
          
          setOcrResults(parsed);
        } catch (error) {
          console.error('OCR Error:', error);
          alert('OCR işlemi başarısız oldu. Lütfen tekrar deneyin.');
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleCreateFromOcr = async () => {
    if (!cafeId || ocrResults.length === 0) {
      alert('OCR sonuçları bulunamadı veya kafe bilgisi eksik');
      return;
    }

    // Create a default category for OCR products
    const categoryResult = await createCategoryForCafe(cafeId, {
      name: 'Menü Ürünleri',
      description: 'OCR ile eklenen ürünler',
      icon: '📋',
      color: '#3b82f6',
      sort_order: categories.length,
      is_active: true,
    });

    if (!categoryResult.ok) {
      alert(`Kategori oluşturulamadı: ${categoryResult.error.message}`);
      return;
    }

    const categoryId = categoryResult.data.id;

    // Create products from OCR results
    let successCount = 0;
    for (const item of ocrResults) {
      const productResult = await createProduct({
        cafeId,
        name: item.name,
        description: item.description,
        price: item.price,
        image_url: selectedDefaultImage || null,
        category_id: categoryId,
        department: 'kitchen',
        is_available: true,
        is_featured: false,
        sort_order: products.length + successCount,
      });

      if (productResult.ok) {
        successCount++;
      }
    }

    // Refresh products
    const productsResult = await getProductsByCafeForAdmin(cafeId);
    if (productsResult.ok) {
      setProducts(productsResult.data);
    }

    // Refresh categories
    const categoriesResult = await getCategoriesByCafe(cafeId);
    if (categoriesResult.ok) {
      setCategories(categoriesResult.data);
    }

    alert(`${successCount}/${ocrResults.length} ürün başarıyla eklendi!`);
    setOcrResults([]);
    setOcrImage(null);
    setSelectedDefaultImage(null);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setUploadedFile(file);
      // In production, upload to Supabase Storage here
      // For now, we'll use a placeholder
      const placeholderUrl = `https://via.placeholder.com/400x300?text=${ encodeURIComponent(file.name)}`;
      setProductForm({ ...productForm, image_url: placeholderUrl });
    }
  };

  const addBulkProducts = async () => {
    if (!cafeId) {
      alert("Kafe ID bulunamadı");
      return;
    }

    // Create categories from parsed products if they don't exist
    const uniqueCategories = [...new Set(parsedProducts.map(p => p.category))];
    const categoryMap = new Map<string, string>();

    for (const categoryName of uniqueCategories) {
      // Check if category already exists
      let category = categories.find(c => c.name === categoryName);
      
      if (!category) {
        // Create new category
        const result = await createCategoryForCafe(cafeId, {
          name: categoryName,
          description: '',
          icon: '',
          color: '',
          sort_order: categories.length,
          is_active: true,
        });
        
        if (result.ok) {
          category = result.data;
          setCategories([...categories, category]);
        } else {
          console.error(`Kategori oluşturma hatası: ${categoryName}`);
          continue;
        }
      }
      
      categoryMap.set(categoryName, category.id);
    }

    // Create products with their categories
    for (const product of parsedProducts) {
      const categoryId = categoryMap.get(product.category);
      
      if (!categoryId) {
        console.error(`Kategori bulunamadı: ${product.category}`);
        continue;
      }

      const input: CreateProductInput = {
        cafeId,
        name: product.name,
        description: product.description,
        price: product.price,
        category_id: categoryId,
        image_url: selectedDefaultImage || '',
        is_available: true,
        is_featured: false,
        sort_order: 0,
      };

      const result = await createProduct(input);
      if (result.ok) {
        setProducts([...products, result.data]);
      }
    }

    setBulkText('');
    setParsedProducts([]);
    setProductDialogOpen(false);
    alert("Ürünler başarıyla eklendi");
  };

  const addOcrProducts = async () => {
    if (!cafeId) {
      alert("Kafe ID bulunamadı");
      return;
    }

    // Create categories from OCR results if they don't exist
    const uniqueCategories = [...new Set(ocrResults.map(p => p.category))];
    const categoryMap = new Map<string, string>();

    for (const categoryName of uniqueCategories) {
      // Check if category already exists
      let category = categories.find(c => c.name === categoryName);
      
      if (!category) {
        // Create new category
        const result = await createCategoryForCafe(cafeId, {
          name: categoryName,
          description: '',
          icon: '',
          color: '',
          sort_order: categories.length,
          is_active: true,
        });
        
        if (result.ok) {
          category = result.data;
          setCategories([...categories, category]);
        } else {
          console.error(`Kategori oluşturma hatası: ${categoryName}`);
          continue;
        }
      }
      
      categoryMap.set(categoryName, category.id);
    }

    // Create products with their categories
    for (const product of ocrResults) {
      const categoryId = categoryMap.get(product.category);
      
      if (!categoryId) {
        console.error(`Kategori bulunamadı: ${product.category}`);
        continue;
      }

      const input: CreateProductInput = {
        cafeId,
        name: product.name,
        description: product.description,
        price: product.price,
        category_id: categoryId,
        image_url: selectedDefaultImage || '',
        is_available: true,
        is_featured: false,
        sort_order: 0,
      };

      const result = await createProduct(input);
      if (result.ok) {
        setProducts([...products, result.data]);
      }
    }

    setOcrImage(null);
    setOcrResults([]);
    setProductDialogOpen(false);
    alert("Ürünler başarıyla eklendi");
  };

  if (!cafeId) {
    return (
      <div className="container mx-auto px-4 py-8">
        <Card className="max-w-md mx-auto">
          <CardContent className="pt-12 text-center">
            <div className="text-6xl mb-4">⚠️</div>
            <h3 className="text-xl font-semibold mb-2">Kafe Bilgisi Bulunamadı</h3>
            <p className="text-muted-foreground mb-4">Lütfen kafe slug ile giriş yapın veya super admin panelinden kafe seçin.</p>
            <Button onClick={() => window.location.href = '/admin/login'} className="bg-stone-100 text-stone-700 hover:bg-stone-200 border-stone-200">
              Giriş Sayfasına Dön
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <Skeleton className="h-8 w-48 mb-6" />
        <div className="space-y-4">
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-32 w-full" />
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8" style={{ minHeight: '100vh', backgroundColor: '#f8fafc', overflowX: 'hidden' }}>
      <div className="flex items-center justify-between mb-8" style={{ backgroundColor: '#ffffff', padding: '24px', borderRadius: '12px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => window.history.back()}
            className="h-10 w-10 bg-stone-100 text-stone-700 hover:bg-stone-200 border-stone-200"
          >
            ←
          </Button>
          <h1 className="text-3xl font-bold" style={{ color: '#1e293b' }}>Menü Yönetimi</h1>
        </div>
        <div className="flex gap-2 flex-wrap">
          {cafeId ? <MenuImporter cafeId={cafeId} onImportComplete={() => {
            // Refresh products after import
            fetchData();
          }} /> : <div className="text-sm text-muted-foreground px-4 py-2 bg-stone-100 rounded-lg">Kafe seçilmedi</div>}
          <Button
            variant="outline"
            onClick={() => router.push(`/admin/orders?cafe_id=${cafeId}`)}
            className="gap-2 bg-stone-100 text-stone-700 hover:bg-stone-200 border-stone-200"
          >
            📋 Siparişler
          </Button>
          <Button
            variant="outline"
            onClick={() => router.push(`/admin/tables?cafe_id=${cafeId}`)}
            className="gap-2 bg-stone-100 text-stone-700 hover:bg-stone-200 border-stone-200"
          >
            🪑 Masalar
          </Button>
          <Button
            variant="outline"
            onClick={() => router.push(`/admin/kitchen?cafe_id=${cafeId}`)}
            className="gap-2 bg-stone-100 text-stone-700 hover:bg-stone-200 border-stone-200"
          >
            🍳 Mutfak
          </Button>
          <Button
            variant="outline"
            onClick={() => router.push(`/admin/bar?cafe_id=${cafeId}`)}
            className="gap-2 bg-stone-100 text-stone-700 hover:bg-stone-200 border-stone-200"
          >
            🍺 Bar
          </Button>
          <Button
            variant="outline"
            onClick={() => router.push(`/admin/analytics?cafe_id=${cafeId}`)}
            className="gap-2 bg-stone-100 text-stone-700 hover:bg-stone-200 border-stone-200"
          >
            📊 Analitik
          </Button>
        </div>
        <div className="flex gap-2">
          <Button
            variant={activeTab === 'categories' ? 'default' : 'outline'}
            onClick={() => setActiveTab('categories')}
            className={activeTab === 'categories' ? 'bg-primary text-white' : 'bg-stone-100 text-stone-700 hover:bg-stone-200 border-stone-200'}
          >
            Kategoriler
          </Button>
          <Button
            variant={activeTab === 'products' ? 'default' : 'outline'}
            onClick={() => setActiveTab('products')}
            className={activeTab === 'products' ? 'bg-primary text-white' : 'bg-stone-100 text-stone-700 hover:bg-stone-200 border-stone-200'}
          >
            Ürünler
          </Button>
          <Button
            variant={activeTab === 'campaigns' ? 'default' : 'outline'}
            onClick={() => setActiveTab('campaigns')}
            className={activeTab === 'campaigns' ? 'bg-primary text-white' : 'bg-stone-100 text-stone-700 hover:bg-stone-200 border-stone-200'}
          >
            Kampanyalar
          </Button>
          <Button
            variant={activeTab === 'coupons' ? 'default' : 'outline'}
            onClick={() => setActiveTab('coupons')}
            className={activeTab === 'coupons' ? 'bg-primary text-white' : 'bg-stone-100 text-stone-700 hover:bg-stone-200 border-stone-200'}
          >
            Kuponlar
          </Button>
        </div>
      </div>

      {activeTab === 'categories' ? (
        <div className="space-y-6">
          <div className="flex justify-end" style={{ marginBottom: '16px' }}>
            <Dialog open={categoryDialogOpen} onOpenChange={setCategoryDialogOpen}>
              <DialogTrigger asChild>
                <Button onClick={() => {
                  setEditingCategory(null);
                  setCategoryForm({ name: '', description: '', icon: '', color: '', sort_order: 0, is_active: true });
                }} className="bg-primary hover:bg-primary/90 text-white">
                  + Yeni Kategori Oluştur
                </Button>
              </DialogTrigger>
              <DialogContent className="max-h-[90vh] overflow-y-auto" style={{ backgroundColor: '#ffffff', borderRadius: '12px', padding: '20px', maxWidth: '400px', width: '90vw' }}>
                <DialogHeader>
                  <DialogTitle style={{ fontSize: '20px', fontWeight: 'bold', color: '#1e293b' }}>{editingCategory ? 'Kategori Düzenle' : 'Yeni Kategori'}</DialogTitle>
                  <DialogDescription style={{ color: '#64748b' }}>Kategori bilgilerini girin</DialogDescription>
                </DialogHeader>
                <form onSubmit={handleCategorySubmit} className="space-y-4">
                  <div>
                    <label className="text-sm font-medium" style={{ display: 'block', marginBottom: '8px', color: '#374151' }}>İsim</label>
                    <Input
                      value={categoryForm.name}
                      onChange={(e) => setCategoryForm({ ...categoryForm, name: e.target.value })}
                      required
                      style={{ backgroundColor: '#f9fafb', border: '1px solid #d1d5db', borderRadius: '8px', padding: '12px' }}
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium" style={{ display: 'block', marginBottom: '8px', color: '#374151' }}>Açıklama</label>
                    <Input
                      value={categoryForm.description}
                      onChange={(e) => setCategoryForm({ ...categoryForm, description: e.target.value })}
                      style={{ backgroundColor: '#f9fafb', border: '1px solid #d1d5db', borderRadius: '8px', padding: '12px' }}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-sm font-medium" style={{ display: 'block', marginBottom: '8px', color: '#374151' }}>İkon</label>
                      <select
                        value={categoryForm.icon}
                        onChange={(e) => setCategoryForm({ ...categoryForm, icon: e.target.value })}
                        className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm mb-2"
                      >
                        <option value="">Seçiniz</option>
                        <option value="🍔">🍔 Burger</option>
                        <option value="🍕">🍕 Pizza</option>
                        <option value="🍝">🍝 Makarna</option>
                        <option value="🍜">🍝 Noodle</option>
                        <option value="🥗">🥗 Salata</option>
                        <option value="🍱">🍱 Bento</option>
                        <option value="🍣">🍣 Sushi</option>
                        <option value="🍤">🍤 Karides</option>
                        <option value="🥩">🥩 Et</option>
                        <option value="🍗">🍗 Tavuk</option>
                        <option value="🍟">🍟 Patates</option>
                        <option value="🌮">🌮 Taco</option>
                        <option value="🌯">🌯 Burrito</option>
                        <option value="🥪">🥪 Sandviç</option>
                        <option value="🥙">🥙 Pide</option>
                        <option value="🧁">🧁 Tatlı</option>
                        <option value="🍰">🍰 Pasta</option>
                        <option value="🍦">🍦 Dondurma</option>
                        <option value="🥤">🥤 İçecek</option>
                        <option value="☕">☕ Kahve</option>
                        <option value="🍵">🍵 Çay</option>
                        <option value="🍺">🍺 Bira</option>
                        <option value="🍷">🍷 Şarap</option>
                        <option value="🍸">🍸 Kokteyl</option>
                        <option value="🥃">🥃 Viski</option>
                        <option value="🍹">🍹 İçecek</option>
                      </select>
                      <Input
                        placeholder="Veya kendi ikonunuzu girin (emoji)"
                        value={categoryForm.icon}
                        onChange={(e) => setCategoryForm({ ...categoryForm, icon: e.target.value })}
                        style={{ backgroundColor: '#f9fafb', border: '1px solid #d1d5db', borderRadius: '8px', padding: '12px' }}
                      />
                    </div>
                    <div>
                      <label className="text-sm font-medium" style={{ display: 'block', marginBottom: '8px', color: '#374151' }}>Renk</label>
                      <div className="flex gap-2 flex-wrap">
                        {['#ef4444', '#f97316', '#f59e0b', '#84cc16', '#10b981', '#06b6d4', '#3b82f6', '#8b5cf6', '#d946ef', '#f43f5e', '#6b7280', '#1e293b'].map((color) => (
                          <button
                            key={color}
                            type="button"
                            onClick={() => setCategoryForm({ ...categoryForm, color })}
                            className={`w-8 h-8 rounded-full border-2 ${categoryForm.color === color ? 'border-black ring-2 ring-offset-2' : 'border-gray-300'}`}
                            style={{ backgroundColor: color }}
                          />
                        ))}
                      </div>
                      <input
                        type="color"
                        value={categoryForm.color || '#000000'}
                        onChange={(e) => setCategoryForm({ ...categoryForm, color: e.target.value })}
                        className="mt-2 w-full h-10 rounded cursor-pointer"
                      />
                    </div>
                  </div>
                  <DialogFooter>
                    <Button type="submit" style={{ backgroundColor: '#3b82f6', color: '#ffffff', padding: '12px 24px' }}>{editingCategory ? 'Güncelle' : 'Oluştur'}</Button>
                  </DialogFooter>
                </form>
              </DialogContent>
            </Dialog>
          </div>

          <Card style={{ backgroundColor: '#ffffff', borderRadius: '12px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
            <CardHeader style={{ borderBottom: '1px solid #e5e7eb', paddingBottom: '16px' }}>
              <CardTitle style={{ fontSize: '18px', fontWeight: 'bold', color: '#1e293b' }}>Kategoriler</CardTitle>
              <CardDescription style={{ color: '#64748b' }}>Toplam {categories.length} kategori</CardDescription>
            </CardHeader>
            <CardContent style={{ padding: '24px' }}>
              {categories.length === 0 ? (
                <div className="text-center py-12" style={{ backgroundColor: '#f1f5f9', borderRadius: '8px', padding: '48px' }}>
                  <div style={{ fontSize: '48px', marginBottom: '16px' }}>📁</div>
                  <p style={{ fontSize: '18px', color: '#64748b', marginBottom: '8px' }}>Henüz kategori eklenmemiş</p>
                  <p style={{ color: '#94a3b8', marginBottom: '24px' }}>Menünüzü oluşturmak için ilk kategoriyi ekleyin</p>
                  <Button onClick={() => setCategoryDialogOpen(true)} className="bg-primary hover:bg-primary/90 text-white">
                    İlk Kategoriyi Oluştur
                  </Button>
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow style={{ backgroundColor: '#f8fafc' }}>
                      <TableHead style={{ color: '#475569', fontWeight: '600' }}>İsim</TableHead>
                      <TableHead style={{ color: '#475569', fontWeight: '600' }}>İkon</TableHead>
                      <TableHead style={{ color: '#475569', fontWeight: '600' }}>Renk</TableHead>
                      <TableHead style={{ color: '#475569', fontWeight: '600' }}>Sıra</TableHead>
                      <TableHead style={{ color: '#475569', fontWeight: '600' }}>Durum</TableHead>
                      <TableHead style={{ color: '#475569', fontWeight: '600' }}>İşlem</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {categories.map((category) => (
                      <TableRow key={category.id} style={{ borderBottom: '1px solid #e5e7eb' }}>
                        <TableCell className="font-medium" style={{ color: '#1e293b' }}>{category.name}</TableCell>
                        <TableCell>{category.icon}</TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <span className="inline-block w-4 h-4 rounded" style={{ backgroundColor: category.color || '#ccc', border: '1px solid #d1d5db' }} />
                            {category.color}
                          </div>
                        </TableCell>
                        <TableCell>{category.sort_order}</TableCell>
                        <TableCell>
                          <Badge variant={category.is_active ? 'default' : 'secondary'} style={{ 
                            backgroundColor: category.is_active ? '#10b981' : '#6b7280', 
                            color: '#ffffff',
                            padding: '4px 12px',
                            borderRadius: '9999px',
                            fontSize: '12px'
                          }}>
                            {category.is_active ? 'Aktif' : 'Pasif'}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Button variant="ghost" size="sm" onClick={() => editCategory(category)} className="bg-stone-100 text-stone-700 hover:bg-stone-200 border-stone-200">
                            Düzenle
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </div>
      ) : activeTab === 'products' ? (
        <div className="space-y-6">
          <div className="flex justify-end" style={{ marginBottom: '16px' }}>
            <Dialog open={productDialogOpen} onOpenChange={setProductDialogOpen}>
              <DialogTrigger asChild>
                <Button onClick={() => {
                  setEditingProduct(null);
                  setProductForm({ name: '', description: '', price: 0, image_url: '', category_id: '', department: 'kitchen', is_available: true, is_featured: false, sort_order: 0, stock: 0 });
                }} className="bg-primary hover:bg-primary/90 text-white">
                  + Yeni Ürün Oluştur
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto" style={{ backgroundColor: '#ffffff', borderRadius: '12px', padding: '20px' }}>
                <DialogHeader>
                  <DialogTitle style={{ fontSize: '20px', fontWeight: 'bold', color: '#1e293b' }}>{editingProduct ? 'Ürün Düzenle' : 'Yeni Ürün'}</DialogTitle>
                  <DialogDescription style={{ color: '#64748b' }}>Ürün bilgilerini girin</DialogDescription>
                </DialogHeader>
                
                {!editingProduct && (
                  <Tabs value={productAddMethod} onValueChange={(value: any) => setProductAddMethod(value)} className="w-full">
                    <TabsList className="grid w-full grid-cols-3">
                      <TabsTrigger value="manual">Manuel</TabsTrigger>
                      <TabsTrigger value="bulk">Toplu Ekleme</TabsTrigger>
                      <TabsTrigger value="ocr">Fotoğraf Tarama</TabsTrigger>
                    </TabsList>
                    
                    <TabsContent value="manual">
                      <form onSubmit={handleProductSubmit} className="space-y-4">
                        <div>
                          <Label>İsim</Label>
                          <Input
                            value={productForm.name}
                            onChange={(e) => setProductForm({ ...productForm, name: e.target.value })}
                            required
                          />
                        </div>
                        <div>
                          <Label>Açıklama</Label>
                          <Textarea
                            value={productForm.description}
                            onChange={(e) => setProductForm({ ...productForm, description: e.target.value })}
                            placeholder="Ürün açıklaması..."
                          />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <Label>Fiyat (₺)</Label>
                            <Input
                              type="number"
                              step="0.01"
                              value={productForm.price}
                              onChange={(e) => setProductForm({ ...productForm, price: parseFloat(e.target.value) })}
                              required
                            />
                          </div>
                        </div>
                        <div>
                          <Label>Görsel Yükle</Label>
                          <Input
                            type="file"
                            accept="image/*"
                            onChange={handleFileUpload}
                          />
                          {uploadedFile && (
                            <p className="text-sm text-muted-foreground mt-2">Seçilen: {uploadedFile.name}</p>
                          )}
                        </div>
                        <div>
                          <Label>Veya Varsayılan Görsel Seç</Label>
                          <div className="grid grid-cols-4 gap-2 mt-2">
                            {DEFAULT_IMAGES.map((img) => (
                              <button
                                key={img.name}
                                type="button"
                                onClick={() => {
                                  setSelectedDefaultImage(img.url);
                                  setProductForm({ ...productForm, image_url: img.url });
                                }}
                                className={`p-2 border rounded-lg ${selectedDefaultImage === img.url ? 'border-primary bg-primary/10' : 'border-gray-200'}`}
                              >
                                <div className="text-2xl">{img.emoji}</div>
                                <div className="text-xs mt-1">{img.name}</div>
                              </button>
                            ))}
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <Label>Sıra</Label>
                            <Input
                              type="number"
                              value={productForm.sort_order}
                              onChange={(e) => setProductForm({ ...productForm, sort_order: parseInt(e.target.value) })}
                            />
                          </div>
                        </div>
                        <div className="flex items-center justify-between p-4 bg-muted rounded-lg">
                          <div>
                            <Label>Mevcut mu?</Label>
                            <p className="text-sm text-muted-foreground">Ürün menüde gösterilsin</p>
                          </div>
                          <input
                            type="checkbox"
                            checked={productForm.is_available}
                            onChange={(e) => setProductForm({ ...productForm, is_available: e.target.checked })}
                            style={{ width: '24px', height: '24px', cursor: 'pointer' }}
                          />
                        </div>
                        <div className="flex items-center justify-between p-4 bg-muted rounded-lg">
                          <div>
                            <Label>Öne Çıkan Ürün mü?</Label>
                            <p className="text-sm text-muted-foreground">Ürün öne çıkarılsın</p>
                          </div>
                          <input
                            type="checkbox"
                            checked={productForm.is_featured}
                            onChange={(e) => setProductForm({ ...productForm, is_featured: e.target.checked })}
                            style={{ width: '24px', height: '24px', cursor: 'pointer' }}
                          />
                        </div>
                        <DialogFooter>
                          <Button type="submit">{editingProduct ? 'Güncelle' : 'Oluştur'}</Button>
                        </DialogFooter>
                      </form>
                    </TabsContent>
                    
                    <TabsContent value="bulk">
                      <div className="space-y-4">
                        <div>
                          <Label>Ürünleri Yazın (Format: İsim - Fiyat - Açıklama)</Label>
                          <Textarea
                            value={bulkText}
                            onChange={(e) => setBulkText(e.target.value)}
                            placeholder="Hamburger - 150 TL - Dana köfte&#10;Pizza - 180 TL - Mozzarella, domates&#10;Cola - 25 TL - 330ml&#10;&#10;Alternatif formatlar:&#10;Hamburger | 150 TL | Dana köfte&#10;Pizza; 180 TL; Mozzarella, domates"
                            rows={8}
                          />
                          <p className="text-xs text-muted-foreground mt-2">
                            Desteklenen ayırıcılar: -, |, ;, virgül. Fiyat formatları: 150 TL, 150₺, 150.00, 150,00
                          </p>
                        </div>
                        <Button onClick={parseBulkText} variant="outline" className="bg-stone-100 text-stone-700 hover:bg-stone-200 border-stone-200">
                          Yazıyı Analiz Et
                        </Button>
                        {parsedProducts.length > 0 && (
                          <div className="border rounded-lg p-4">
                            <h4 className="font-medium mb-2">Analiz Edilen Ürünler:</h4>
                            {parsedProducts.map((product, index) => (
                              <div key={index} className="flex justify-between items-center py-2 border-b">
                                <span>{product.name}</span>
                                <span>{product.price} ₺</span>
                              </div>
                            ))}
                            <Button onClick={addBulkProducts} className="mt-4 w-full">
                              Toplu Ekle ({parsedProducts.length} ürün)
                            </Button>
                          </div>
                        )}
                      </div>
                    </TabsContent>
                    
                    <TabsContent value="ocr">
                      <div className="space-y-4">
                        <div>
                          <Label>Menü Fotoğrafı Yükle</Label>
                          <Input
                            type="file"
                            accept="image/*"
                            onChange={handleOcrUpload}
                          />
                        </div>
                        {ocrImage && (
                          <div className="border rounded-lg p-4">
                            <img src={ocrImage} alt="Uploaded menu" className="max-w-full h-auto mb-4" />
                            <p className="text-sm text-muted-foreground">Fotoğraf analiz ediliyor...</p>
                          </div>
                        )}
                        {ocrResults.length > 0 && (
                          <div className="border rounded-lg p-4">
                            <h4 className="font-medium mb-2">Taranan Ürünler:</h4>
                            {ocrResults.map((product, index) => (
                              <div key={index} className="flex justify-between items-center py-2 border-b">
                                <span>{product.name}</span>
                                <span>{product.price} ₺</span>
                              </div>
                            ))}
                            <Button onClick={handleCreateFromOcr} className="mt-4 w-full">
                              Onayla ve Ekle ({ocrResults.length} ürün)
                            </Button>
                          </div>
                        )}
                      </div>
                    </TabsContent>
                  </Tabs>
                )}
                
                {editingProduct && (
                  <form onSubmit={handleProductSubmit} className="space-y-4">
                    <div>
                      <Label>İsim</Label>
                      <Input
                        value={productForm.name}
                        onChange={(e) => setProductForm({ ...productForm, name: e.target.value })}
                        required
                      />
                    </div>
                    <div>
                      <Label>Açıklama</Label>
                      <Textarea
                        value={productForm.description}
                        onChange={(e) => setProductForm({ ...productForm, description: e.target.value })}
                        placeholder="Ürün açıklaması..."
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label>Fiyat (₺)</Label>
                        <Input
                          type="number"
                          step="0.01"
                          value={productForm.price}
                          onChange={(e) => setProductForm({ ...productForm, price: parseFloat(e.target.value) })}
                          required
                        />
                      </div>
                      <div>
                        <Label>Stok</Label>
                        <Input
                          type="number"
                          value={productForm.stock}
                          onChange={(e) => setProductForm({ ...productForm, stock: parseInt(e.target.value) || 0 })}
                          placeholder="0 = Sınırsız"
                        />
                      </div>
                    </div>
                    <div>
                      <Label>Departman</Label>
                      <select
                        value={productForm.department || 'kitchen'}
                        onChange={(e) => setProductForm({ ...productForm, department: e.target.value })}
                        className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                      >
                        <option value="kitchen">Mutfak</option>
                        <option value="bar">Bar</option>
                      </select>
                    </div>
                    <div>
                      <Label>Resim URL</Label>
                      <Input
                        value={productForm.image_url}
                        onChange={(e) => setProductForm({ ...productForm, image_url: e.target.value })}
                        placeholder="https://..."
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label>Sıra</Label>
                        <Input
                          type="number"
                          value={productForm.sort_order}
                          onChange={(e) => setProductForm({ ...productForm, sort_order: parseInt(e.target.value) })}
                        />
                      </div>
                    </div>
                    <div className="flex items-center justify-between p-4 bg-muted rounded-lg">
                      <div>
                        <Label>Mevcut mu?</Label>
                        <p className="text-sm text-muted-foreground">Ürün menüde gösterilsin</p>
                      </div>
                      <input
                        type="checkbox"
                        checked={productForm.is_available}
                        onChange={(e) => setProductForm({ ...productForm, is_available: e.target.checked })}
                      />
                    </div>
                    <div className="flex items-center justify-between p-4 bg-muted rounded-lg">
                      <div>
                        <Label>Öne Çıkan Ürün mü?</Label>
                        <p className="text-sm text-muted-foreground">Ürün öne çıkarılsın</p>
                      </div>
                      <input
                        type="checkbox"
                        checked={productForm.is_featured}
                        onChange={(e) => setProductForm({ ...productForm, is_featured: e.target.checked })}
                      />
                    </div>
                    <DialogFooter>
                      <Button type="submit">Güncelle</Button>
                    </DialogFooter>
                  </form>
                )}
              </DialogContent>
            </Dialog>
          </div>

          <Card style={{ backgroundColor: '#ffffff', borderRadius: '12px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
            <CardHeader style={{ borderBottom: '1px solid #e5e7eb', paddingBottom: '16px' }}>
              <CardTitle style={{ fontSize: '18px', fontWeight: 'bold', color: '#1e293b' }}>Ürünler</CardTitle>
              <CardDescription style={{ color: '#64748b' }}>Toplam {products.length} ürün</CardDescription>
            </CardHeader>
            <CardContent style={{ padding: '24px' }}>
              {products.length === 0 ? (
                <div className="text-center py-12" style={{ backgroundColor: '#f1f5f9', borderRadius: '8px', padding: '48px' }}>
                  <div style={{ fontSize: '48px', marginBottom: '16px' }}>🍔</div>
                  <p style={{ fontSize: '18px', color: '#64748b', marginBottom: '8px' }}>Henüz ürün eklenmemiş</p>
                  <p style={{ color: '#94a3b8', marginBottom: '24px' }}>Kategorilerinize ürün ekleyerek menünüzü oluşturun</p>
                  <Button onClick={() => setProductDialogOpen(true)} className="bg-primary hover:bg-primary/90 text-white">
                    İlk Ürünü Oluştur
                  </Button>
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow style={{ backgroundColor: '#f8fafc' }}>
                      <TableHead style={{ color: '#475569', fontWeight: '600' }}>İsim</TableHead>
                      <TableHead style={{ color: '#475569', fontWeight: '600' }}>Fiyat</TableHead>
                      <TableHead style={{ color: '#475569', fontWeight: '600' }}>Kategori</TableHead>
                      <TableHead style={{ color: '#475569', fontWeight: '600' }}>Mevcut</TableHead>
                      <TableHead style={{ color: '#475569', fontWeight: '600' }}>Öne Çıkan</TableHead>
                      <TableHead style={{ color: '#475569', fontWeight: '600' }}>İşlem</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {products.map((product) => (
                      <TableRow key={product.id} style={{ borderBottom: '1px solid #e5e7eb' }}>
                        <TableCell className="font-medium" style={{ color: '#1e293b' }}>{product.name}</TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Input
                              type="number"
                              step="0.01"
                              defaultValue={product.price}
                              onBlur={(e) => {
                                const newPrice = parseFloat(e.target.value);
                                if (newPrice !== product.price && newPrice > 0) {
                                  handleQuickPriceUpdate(product.id, newPrice);
                                }
                              }}
                              className="w-24 h-8 text-sm"
                              style={{ color: '#059669', fontWeight: '600' }}
                            />
                            <span className="text-sm">₺</span>
                          </div>
                        </TableCell>
                        <TableCell>{categories.find(c => c.id === product.category_id)?.name || '-'}</TableCell>
                        <TableCell>
                          <Badge variant={product.is_available ? 'default' : 'secondary'} style={{ 
                            backgroundColor: product.is_available ? '#10b981' : '#6b7280', 
                            color: '#ffffff',
                            padding: '4px 12px',
                            borderRadius: '9999px',
                            fontSize: '12px'
                          }}>
                            {product.is_available ? 'Evet' : 'Hayır'}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Badge variant={product.is_featured ? 'default' : 'secondary'} style={{ 
                            backgroundColor: product.is_featured ? '#f59e0b' : '#6b7280', 
                            color: '#ffffff',
                            padding: '4px 12px',
                            borderRadius: '9999px',
                            fontSize: '12px'
                          }}>
                            {product.is_featured ? 'Evet' : 'Hayır'}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Button variant="ghost" size="sm" onClick={() => editProduct(product)} className="bg-stone-100 text-stone-700 hover:bg-stone-200 border-stone-200">
                            Düzenle
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </div>
      ) : activeTab === 'campaigns' ? (
        <div className="space-y-6">
          <div className="flex justify-end" style={{ marginBottom: '16px' }}>
            <Dialog open={campaignDialogOpen} onOpenChange={setCampaignDialogOpen}>
              <DialogTrigger asChild>
                <Button onClick={() => {
                  setEditingCampaign(null);
                  setCampaignForm({ title: '', description: '', image_url: '', icon: '🎉', discount_price: 0, is_active: true, sort_order: 0 });
                }} style={{ backgroundColor: '#10b981', color: '#ffffff', padding: '12px 24px', fontSize: '16px' }}>
                  + Yeni Kampanya Oluştur
                </Button>
              </DialogTrigger>
              <DialogContent className="max-h-[90vh] overflow-y-auto" style={{ backgroundColor: '#ffffff', borderRadius: '12px', padding: '20px', maxWidth: '400px', width: '90vw' }}>
                <DialogHeader>
                  <DialogTitle style={{ fontSize: '20px', fontWeight: 'bold', color: '#1e293b' }}>{editingCampaign ? 'Kampanya Düzenle' : 'Yeni Kampanya'}</DialogTitle>
                  <DialogDescription style={{ color: '#64748b' }}>Kampanya bilgilerini girin</DialogDescription>
                </DialogHeader>
                <form onSubmit={handleCampaignSubmit} className="space-y-4">
                  <div>
                    <label className="text-sm font-medium" style={{ display: 'block', marginBottom: '8px', color: '#374151' }}>Başlık</label>
                    <Input
                      value={campaignForm.title}
                      onChange={(e) => setCampaignForm({ ...campaignForm, title: e.target.value })}
                      required
                      style={{ backgroundColor: '#f9fafb', border: '1px solid #d1d5db', borderRadius: '8px', padding: '12px' }}
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium" style={{ display: 'block', marginBottom: '8px', color: '#374151' }}>Açıklama</label>
                    <Textarea
                      value={campaignForm.description}
                      onChange={(e) => setCampaignForm({ ...campaignForm, description: e.target.value })}
                      placeholder="Kampanya açıklaması..."
                      style={{ backgroundColor: '#f9fafb', border: '1px solid #d1d5db', borderRadius: '8px', padding: '12px' }}
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium" style={{ display: 'block', marginBottom: '8px', color: '#374151' }}>Görsel URL</label>
                    <Input
                      value={campaignForm.image_url}
                      onChange={(e) => setCampaignForm({ ...campaignForm, image_url: e.target.value })}
                      placeholder="https://..."
                      style={{ backgroundColor: '#f9fafb', border: '1px solid #d1d5db', borderRadius: '8px', padding: '12px' }}
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium" style={{ display: 'block', marginBottom: '8px', color: '#374151' }}>İkon</label>
                    <select
                      value={campaignForm.icon}
                      onChange={(e) => setCampaignForm({ ...campaignForm, icon: e.target.value })}
                      className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                    >
                      <option value="🎉">🎉 Kampanya</option>
                      <option value="🎁">🎁 Hediye</option>
                      <option value="🏷️">🏷️ İndirim</option>
                      <option value="⭐">⭐ Özel</option>
                      <option value="🔥">🔥 Fırsat</option>
                      <option value="💰">💰 Kazanç</option>
                    </select>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-sm font-medium" style={{ display: 'block', marginBottom: '8px', color: '#374151' }}>Sıra</label>
                      <Input
                        type="number"
                        value={campaignForm.sort_order}
                        onChange={(e) => setCampaignForm({ ...campaignForm, sort_order: parseInt(e.target.value) })}
                        style={{ backgroundColor: '#f9fafb', border: '1px solid #d1d5db', borderRadius: '8px', padding: '12px' }}
                      />
                    </div>
                  </div>
                  <div>
                    <label className="text-sm font-medium" style={{ display: 'block', marginBottom: '8px', color: '#374151' }}>İndirimli Fiyat (₺)</label>
                    <Input
                      type="number"
                      step="0.01"
                      value={campaignForm.discount_price}
                      onChange={(e) => setCampaignForm({ ...campaignForm, discount_price: parseFloat(e.target.value) })}
                      placeholder="Örn: 50"
                      style={{ backgroundColor: '#f9fafb', border: '1px solid #d1d5db', borderRadius: '8px', padding: '12px' }}
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium" style={{ display: 'block', marginBottom: '8px', color: '#374151' }}>Ürün Seçimi</label>
                    <div className="border rounded-lg p-4 max-h-48 overflow-y-auto" style={{ backgroundColor: '#f9fafb', border: '1px solid #d1d5db' }}>
                      {products.map((product) => (
                        <div key={product.id} className="flex items-center gap-2 py-2">
                          <input
                            type="checkbox"
                            id={`product-${product.id}`}
                            checked={selectedCampaignProducts.includes(product.id)}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setSelectedCampaignProducts([...selectedCampaignProducts, product.id]);
                              } else {
                                setSelectedCampaignProducts(selectedCampaignProducts.filter(id => id !== product.id));
                              }
                            }}
                          />
                          <label htmlFor={`product-${product.id}`} className="text-sm cursor-pointer">
                            {product.name} - {product.price.toFixed(2)} ₺
                          </label>
                        </div>
                      ))}
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">Seçilen ürünler: {selectedCampaignProducts.length}</p>
                  </div>
                  <div className="flex items-center justify-between p-4 bg-muted rounded-lg">
                    <div>
                      <label className="text-sm font-medium" style={{ display: 'block', marginBottom: '8px', color: '#374151' }}>Aktif mi?</label>
                      <p className="text-sm text-muted-foreground">Kampanya gösterilsin</p>
                    </div>
                    <input
                      type="checkbox"
                      checked={campaignForm.is_active}
                      onChange={(e) => setCampaignForm({ ...campaignForm, is_active: e.target.checked })}
                    />
                  </div>
                  <DialogFooter>
                    <Button type="submit" style={{ backgroundColor: '#3b82f6', color: '#ffffff', padding: '12px 24px' }}>{editingCampaign ? 'Güncelle' : 'Oluştur'}</Button>
                  </DialogFooter>
                </form>
              </DialogContent>
            </Dialog>
          </div>

          <Card style={{ backgroundColor: '#ffffff', borderRadius: '12px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
            <CardHeader style={{ borderBottom: '1px solid #e5e7eb', paddingBottom: '16px' }}>
              <CardTitle style={{ fontSize: '18px', fontWeight: 'bold', color: '#1e293b' }}>Kampanyalar</CardTitle>
              <CardDescription style={{ color: '#64748b' }}>Toplam {campaigns.length} kampanya</CardDescription>
            </CardHeader>
            <CardContent style={{ padding: '24px' }}>
              {campaigns.length === 0 ? (
                <div className="text-center py-12" style={{ backgroundColor: '#f1f5f9', borderRadius: '8px', padding: '48px' }}>
                  <div style={{ fontSize: '48px', marginBottom: '16px' }}>🎉</div>
                  <p style={{ fontSize: '18px', color: '#64748b', marginBottom: '8px' }}>Henüz kampanya eklenmemiş</p>
                  <p style={{ color: '#94a3b8', marginBottom: '24px' }}>Müşterilerinizi kampanyalarla cezbetin</p>
                  <Button onClick={() => setCampaignDialogOpen(true)} style={{ backgroundColor: '#10b981', color: '#ffffff', padding: '12px 24px', fontSize: '16px' }}>
                    İlk Kampanyayı Oluştur
                  </Button>
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow style={{ backgroundColor: '#f8fafc' }}>
                      <TableHead style={{ color: '#475569', fontWeight: '600' }}>İkon</TableHead>
                      <TableHead style={{ color: '#475569', fontWeight: '600' }}>Başlık</TableHead>
                      <TableHead style={{ color: '#475569', fontWeight: '600' }}>Açıklama</TableHead>
                      <TableHead style={{ color: '#475569', fontWeight: '600' }}>Durum</TableHead>
                      <TableHead style={{ color: '#475569', fontWeight: '600' }}>İşlem</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {campaigns.map((campaign) => (
                      <TableRow key={campaign.id} style={{ borderBottom: '1px solid #e5e7eb' }}>
                        <TableCell className="text-2xl">{campaign.icon}</TableCell>
                        <TableCell className="font-medium" style={{ color: '#1e293b' }}>{campaign.title}</TableCell>
                        <TableCell style={{ color: '#64748b' }}>{campaign.description || '-'}</TableCell>
                        <TableCell>
                          <Badge variant={campaign.is_active ? 'default' : 'secondary'} style={{ 
                            backgroundColor: campaign.is_active ? '#10b981' : '#6b7280', 
                            color: '#ffffff',
                            padding: '4px 12px',
                            borderRadius: '9999px',
                            fontSize: '12px'
                          }}>
                            {campaign.is_active ? 'Aktif' : 'Pasif'}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex gap-2">
                            <Button variant="ghost" size="sm" onClick={() => handleEditCampaign(campaign)} className="bg-stone-100 text-stone-700 hover:bg-stone-200 border-stone-200">
                              Düzenle
                            </Button>
                            <Button variant="ghost" size="sm" onClick={() => handleDeleteCampaign(campaign.id)} className="bg-stone-100 text-stone-700 hover:bg-stone-200 border-stone-200">
                              Sil
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </div>
      ) : activeTab === 'coupons' ? (
        <div className="space-y-6">
          <div className="flex justify-end" style={{ marginBottom: '16px' }}>
            <Dialog open={couponDialogOpen} onOpenChange={setCouponDialogOpen}>
              <DialogTrigger asChild>
                <Button onClick={() => {
                  setCouponForm({
                    code: '',
                    discountType: 'fixed',
                    discountValue: 0,
                    minOrderAmount: 0,
                    maxDiscountAmount: 0,
                    usageLimit: 0,
                  });
                }} style={{ backgroundColor: '#10b981', color: '#ffffff', padding: '12px 24px', fontSize: '16px' }}>
                  + Yeni Kupon Oluştur
                </Button>
              </DialogTrigger>
              <DialogContent className="max-h-[90vh] overflow-y-auto" style={{ backgroundColor: '#ffffff', borderRadius: '12px', padding: '20px', maxWidth: '400px', width: '90vw' }}>
                <DialogHeader>
                  <DialogTitle style={{ fontSize: '20px', fontWeight: 'bold', color: '#1e293b' }}>Yeni Kupon</DialogTitle>
                  <DialogDescription style={{ color: '#64748b' }}>Kupon bilgilerini girin</DialogDescription>
                </DialogHeader>
                <form onSubmit={handleCouponSubmit} className="space-y-4">
                  <div>
                    <label className="text-sm font-medium" style={{ display: 'block', marginBottom: '8px', color: '#374151' }}>Kupon Kodu</label>
                    <Input
                      value={couponForm.code}
                      onChange={(e) => setCouponForm({ ...couponForm, code: e.target.value.toUpperCase() })}
                      required
                      placeholder="Örn: ORDU50"
                      style={{ backgroundColor: '#f9fafb', border: '1px solid #d1d5db', borderRadius: '8px', padding: '12px' }}
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium" style={{ display: 'block', marginBottom: '8px', color: '#374151' }}>İndirim Türü</label>
                    <select
                      value={couponForm.discountType}
                      onChange={(e) => setCouponForm({ ...couponForm, discountType: e.target.value as 'fixed' | 'percentage' })}
                      className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                    >
                      <option value="fixed">Sabit Tutar (₺)</option>
                      <option value="percentage">Yüzde (%)</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-sm font-medium" style={{ display: 'block', marginBottom: '8px', color: '#374151' }}>İndirim Değeri</label>
                    <Input
                      type="number"
                      step="0.01"
                      value={couponForm.discountValue}
                      onChange={(e) => setCouponForm({ ...couponForm, discountValue: parseFloat(e.target.value) })}
                      required
                      placeholder="Örn: 50"
                      style={{ backgroundColor: '#f9fafb', border: '1px solid #d1d5db', borderRadius: '8px', padding: '12px' }}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-sm font-medium" style={{ display: 'block', marginBottom: '8px', color: '#374151' }}>Min. Sipariş Tutarı (₺)</label>
                      <Input
                        type="number"
                        step="0.01"
                        value={couponForm.minOrderAmount}
                        onChange={(e) => setCouponForm({ ...couponForm, minOrderAmount: parseFloat(e.target.value) })}
                        placeholder="0"
                        style={{ backgroundColor: '#f9fafb', border: '1px solid #d1d5db', borderRadius: '8px', padding: '12px' }}
                      />
                    </div>
                    <div>
                      <label className="text-sm font-medium" style={{ display: 'block', marginBottom: '8px', color: '#374151' }}>Max. İndirim (₺)</label>
                      <Input
                        type="number"
                        step="0.01"
                        value={couponForm.maxDiscountAmount}
                        onChange={(e) => setCouponForm({ ...couponForm, maxDiscountAmount: parseFloat(e.target.value) })}
                        placeholder="0"
                        style={{ backgroundColor: '#f9fafb', border: '1px solid #d1d5db', borderRadius: '8px', padding: '12px' }}
                      />
                    </div>
                  </div>
                  <div>
                    <label className="text-sm font-medium" style={{ display: 'block', marginBottom: '8px', color: '#374151' }}>Kullanım Limiti</label>
                    <Input
                      type="number"
                      value={couponForm.usageLimit}
                      onChange={(e) => setCouponForm({ ...couponForm, usageLimit: parseInt(e.target.value) })}
                      placeholder="0 (Sınırsız)"
                      style={{ backgroundColor: '#f9fafb', border: '1px solid #d1d5db', borderRadius: '8px', padding: '12px' }}
                    />
                  </div>
                  <DialogFooter>
                    <Button type="submit" style={{ backgroundColor: '#3b82f6', color: '#ffffff', padding: '12px 24px' }}>Oluştur</Button>
                  </DialogFooter>
                </form>
              </DialogContent>
            </Dialog>
          </div>

          <Card style={{ backgroundColor: '#ffffff', borderRadius: '12px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
            <CardHeader style={{ borderBottom: '1px solid #e5e7eb', paddingBottom: '16px' }}>
              <CardTitle style={{ fontSize: '18px', fontWeight: 'bold', color: '#1e293b' }}>Kuponlar</CardTitle>
              <CardDescription style={{ color: '#64748b' }}>Toplam {coupons.length} kupon</CardDescription>
            </CardHeader>
            <CardContent style={{ padding: '24px' }}>
              {coupons.length === 0 ? (
                <div className="text-center py-12" style={{ backgroundColor: '#f1f5f9', borderRadius: '8px', padding: '48px' }}>
                  <div style={{ fontSize: '48px', marginBottom: '16px' }}>🏷️</div>
                  <p style={{ fontSize: '18px', color: '#64748b', marginBottom: '8px' }}>Henüz kupon eklenmemiş</p>
                  <p style={{ color: '#94a3b8', marginBottom: '24px' }}>Müşterilerinizi kuponlarla ödüllendirin</p>
                  <Button onClick={() => setCouponDialogOpen(true)} style={{ backgroundColor: '#10b981', color: '#ffffff', padding: '12px 24px', fontSize: '16px' }}>
                    İlk Kuponu Oluştur
                  </Button>
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow style={{ backgroundColor: '#f8fafc' }}>
                      <TableHead style={{ color: '#475569', fontWeight: '600' }}>Kod</TableHead>
                      <TableHead style={{ color: '#475569', fontWeight: '600' }}>Tür</TableHead>
                      <TableHead style={{ color: '#475569', fontWeight: '600' }}>Değer</TableHead>
                      <TableHead style={{ color: '#475569', fontWeight: '600' }}>Min. Tutar</TableHead>
                      <TableHead style={{ color: '#475569', fontWeight: '600' }}>Kullanım</TableHead>
                      <TableHead style={{ color: '#475569', fontWeight: '600' }}>Durum</TableHead>
                      <TableHead style={{ color: '#475569', fontWeight: '600' }}>İşlem</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {coupons.map((coupon) => (
                      <TableRow key={coupon.id} style={{ borderBottom: '1px solid #e5e7eb' }}>
                        <TableCell className="font-medium" style={{ color: '#1e293b' }}>{coupon.code}</TableCell>
                        <TableCell>
                          <Badge variant="outline" style={{ 
                            backgroundColor: coupon.discount_type === 'fixed' ? '#3b82f6' : '#8b5cf6', 
                            color: '#ffffff',
                            padding: '4px 12px',
                            borderRadius: '9999px',
                            fontSize: '12px'
                          }}>
                            {coupon.discount_type === 'fixed' ? '₺' : '%'}
                          </Badge>
                        </TableCell>
                        <TableCell style={{ color: '#059669', fontWeight: '600' }}>
                          {coupon.discount_type === 'fixed' 
                            ? `${coupon.discount_value.toFixed(2)} ₺`
                            : `%${coupon.discount_value}`
                          }
                        </TableCell>
                        <TableCell style={{ color: '#64748b' }}>{coupon.min_order_amount || 0} ₺</TableCell>
                        <TableCell style={{ color: '#64748b' }}>
                          {coupon.usage_limit ? `${coupon.used_count}/${coupon.usage_limit}` : 'Sınırsız'}
                        </TableCell>
                        <TableCell>
                          <Badge variant={coupon.is_active ? 'default' : 'secondary'} style={{ 
                            backgroundColor: coupon.is_active ? '#10b981' : '#6b7280', 
                            color: '#ffffff',
                            padding: '4px 12px',
                            borderRadius: '9999px',
                            fontSize: '12px'
                          }}>
                            {coupon.is_active ? 'Aktif' : 'Pasif'}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Button variant="ghost" size="sm" onClick={() => handleDeleteCoupon(coupon.id)} className="bg-stone-100 text-stone-700 hover:bg-stone-200 border-stone-200">
                            Sil
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </div>
      ) : null}

      {/* Sticky Bottom Navigation for Mobile */}
      <div className="fixed bottom-0 left-0 right-0 bg-white border-t shadow-lg md:hidden z-50">
        <div className="flex justify-around py-3">
          <button
            onClick={() => router.push(`/admin/orders?cafe_id=${cafeId}`)}
            className="flex flex-col items-center gap-1 text-sm"
          >
            <span className="text-xl">📋</span>
            <span>Siparişler</span>
          </button>
          <button
            onClick={() => router.push(`/admin/tables?cafe_id=${cafeId}`)}
            className="flex flex-col items-center gap-1 text-sm"
          >
            <span className="text-xl">🪑</span>
            <span>Masalar</span>
          </button>
          <button
            onClick={() => router.push(`/admin/kitchen?cafe_id=${cafeId}`)}
            className="flex flex-col items-center gap-1 text-sm"
          >
            <span className="text-xl">🍳</span>
            <span>Mutfak</span>
          </button>
          <button
            onClick={() => router.push(`/admin/bar?cafe_id=${cafeId}`)}
            className="flex flex-col items-center gap-1 text-sm"
          >
            <span className="text-xl">🍺</span>
            <span>Bar</span>
          </button>
          <button
            onClick={() => router.push(`/admin/analytics?cafe_id=${cafeId}`)}
            className="flex flex-col items-center gap-1 text-sm"
          >
            <span className="text-xl">📊</span>
            <span>Analitik</span>
          </button>
        </div>
      </div>
    </div>
  );
}

export default function AdminMenuPage() {
  return (
    <Suspense fallback={<div>Yükleniyor...</div>}>
      <AdminMenuContent />
    </Suspense>
  );
}
