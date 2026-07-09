import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

// Generate a proper UUID for the cafe
const cafeId = '550e8400-e29b-41d4-a716-446655440000';

const defaultCategories = [
  {
    cafe_id: cafeId,
    name: 'Başlangıçlar',
    description: 'Lezzetli başlangıçlar',
    icon: '🥗',
    color: '#10b981',
    sort_order: 1,
    is_active: true,
  },
  {
    cafe_id: cafeId,
    name: 'Ana Yemekler',
    description: 'Ana yemek seçenekleri',
    icon: '🍽️',
    color: '#f97316',
    sort_order: 2,
    is_active: true,
  },
  {
    cafe_id: cafeId,
    name: 'Tatlılar',
    description: 'Tatlı son',
    icon: '🍰',
    color: '#ec4899',
    sort_order: 3,
    is_active: true,
  },
  {
    cafe_id: cafeId,
    name: 'İçecekler',
    description: 'Soğuk ve sıcak içecekler',
    icon: '🥤',
    color: '#3b82f6',
    sort_order: 4,
    is_active: true,
  },
];

async function seedData(force = false) {
  const supabase = createClient();

  try {
    // Delete existing data if force is true
    if (force) {
      await supabase.from('products').delete().eq('cafe_id', cafeId);
      await supabase.from('categories').delete().eq('cafe_id', cafeId);
      await supabase.from('tables').delete().eq('cafe_id', cafeId);
      await supabase.from('profiles').delete().neq('id', '00000000-0000-0000-0000-000000000000');
      await supabase.from('cafes').delete().eq('id', cafeId);
    }

    // Check if cafe exists, create if not
    const { data: existingCafe } = await supabase
      .from('cafes')
      .select('id')
      .eq('id', cafeId)
      .single();

    if (!existingCafe) {
      const { error: cafeError } = await supabase
        .from('cafes')
        .insert({
          id: cafeId,
          name: 'Test Kafe',
          slug: 'test-kafe',
          description: 'Test kafesi için demo veri',
          address: 'Test Sokak No: 1',
          phone: '+905555555555',
          email: 'test@kafe.com',
          currency: 'TRY',
          tax_rate: 0.18,
          is_active: true,
          is_paid: true,
          initial_password: 'test',
          settings: {},
        });

      if (cafeError) {
        console.error('Cafe error:', cafeError);
        return { error: cafeError.message };
      }
    }

    // Check if admin user exists, create if not
    const { data: existingAdmin } = await supabase
      .from('profiles')
      .select('id')
      .eq('email', 'admin')
      .single();

    if (!existingAdmin) {
      const { error: adminError } = await supabase
        .from('profiles')
        .insert({
          email: 'admin',
          full_name: 'Admin',
          role: 'super_admin',
          password: 'admin',
          is_active: true,
        });

      if (adminError) {
        console.error('Admin error:', adminError);
        return { error: adminError.message };
      }
    }

    // Check if test user exists, create if not
    const { data: existingTest } = await supabase
      .from('profiles')
      .select('id')
      .eq('email', 'test')
      .single();

    if (!existingTest) {
      const { error: testError } = await supabase
        .from('profiles')
        .insert({
          email: 'test',
          full_name: 'Test User',
          role: 'cafe_admin',
          cafe_id: cafeId,
          password: 'test',
          is_active: true,
        });

      if (testError) {
        console.error('Test error:', testError);
        return { error: testError.message };
      }
    }

    // Check if tables exist, create if not
    const { data: existingTables } = await supabase
      .from('tables')
      .select('id')
      .eq('cafe_id', cafeId)
      .limit(1);

    if (!existingTables || existingTables.length === 0) {
      const tables = [
        { cafe_id: cafeId, table_number: '1', name: 'Masa 1', capacity: 4, is_active: true },
        { cafe_id: cafeId, table_number: '2', name: 'Masa 2', capacity: 4, is_active: true },
        { cafe_id: cafeId, table_number: '3', name: 'Masa 3', capacity: 6, is_active: true },
        { cafe_id: cafeId, table_number: '4', name: 'Masa 4', capacity: 2, is_active: true },
        { cafe_id: cafeId, table_number: '5', name: 'Masa 5', capacity: 8, is_active: true },
      ];

      const { error: tablesError } = await supabase
        .from('tables')
        .insert(tables);

      if (tablesError) {
        console.error('Tables error:', tablesError);
        return { error: tablesError.message };
      }
    }

    // Check if categories already exist
    const { data: existingCategories } = await supabase
      .from('categories')
      .select('id, name')
      .eq('cafe_id', cafeId);

    let categories = existingCategories;
    let categoriesError = null;

    // Insert categories if they don't exist
    if (!existingCategories || existingCategories.length === 0) {
      const result = await supabase
        .from('categories')
        .insert(defaultCategories)
        .select();

      categories = result.data;
      categoriesError = result.error;

      if (categoriesError) {
        console.error('Categories error:', categoriesError);
        return { error: categoriesError.message };
      }
    }

    // Get category IDs
    const categoryMap = new Map();
    if (categories) {
      categories.forEach((cat: any) => {
        categoryMap.set(cat.name, cat.id);
      });
    }

    // Check if products already exist
    const { data: existingProducts } = await supabase
      .from('products')
      .select('id')
      .eq('cafe_id', cafeId)
      .limit(1);

    if (existingProducts && existingProducts.length > 0 && !force) {
      return { 
        success: true, 
        message: 'Products already exist',
        categories: categories?.length || 0,
        products: existingProducts.length 
      };
    }

    const defaultProducts = [
      // Başlangıçlar
      {
        cafe_id: cafeId,
        category_id: categoryMap.get('Başlangıçlar'),
        name: 'Çorbalar',
        description: 'Günlük çorbalar',
        price: 45.00,
        image_url: '',
        is_available: true,
        is_featured: true,
        sort_order: 1,
      },
      {
        cafe_id: cafeId,
        category_id: categoryMap.get('Başlangıçlar'),
        name: 'Meze Tabakları',
        description: 'Karışık meze tabağı',
        price: 65.00,
        image_url: '',
        is_available: true,
        is_featured: false,
        sort_order: 2,
      },
      // Ana Yemekler
      {
        cafe_id: cafeId,
        category_id: categoryMap.get('Ana Yemekler'),
        name: 'Klasik Burger',
        description: 'Dana eti, marul, domates, turşu',
        price: 85.00,
        image_url: '',
        is_available: true,
        is_featured: true,
        sort_order: 3,
      },
      {
        cafe_id: cafeId,
        category_id: categoryMap.get('Ana Yemekler'),
        name: 'Cheeseburger',
        description: 'Dana eti, cheddar peyniri, soğan',
        price: 95.00,
        image_url: '',
        is_available: true,
        is_featured: true,
        sort_order: 4,
      },
      {
        cafe_id: cafeId,
        category_id: categoryMap.get('Ana Yemekler'),
        name: 'Margarita Pizza',
        description: 'Domates sosu, mozzarella, fesleğen',
        price: 120.00,
        image_url: '',
        is_available: true,
        is_featured: true,
        sort_order: 5,
      },
      {
        cafe_id: cafeId,
        category_id: categoryMap.get('Ana Yemekler'),
        name: 'Pepperoni Pizza',
        description: 'Domates sosu, mozzarella, pepperoni',
        price: 140.00,
        image_url: '',
        is_available: true,
        is_featured: false,
        sort_order: 6,
      },
      {
        cafe_id: cafeId,
        category_id: categoryMap.get('Ana Yemekler'),
        name: 'Karışık Izgara',
        description: 'Et, tavuk, köfte, sebze',
        price: 180.00,
        image_url: '',
        is_available: true,
        is_featured: false,
        sort_order: 7,
      },
      // Tatlılar
      {
        cafe_id: cafeId,
        category_id: categoryMap.get('Tatlılar'),
        name: 'Tiramisu',
        description: 'İtalyan tatlısı',
        price: 65.00,
        image_url: '',
        is_available: true,
        is_featured: true,
        sort_order: 8,
      },
      {
        cafe_id: cafeId,
        category_id: categoryMap.get('Tatlılar'),
        name: 'Cheesecake',
        description: 'Limonlu cheesecake',
        price: 60.00,
        image_url: '',
        is_available: true,
        is_featured: false,
        sort_order: 9,
      },
      {
        cafe_id: cafeId,
        category_id: categoryMap.get('Tatlılar'),
        name: 'Dondurma',
        description: '3 top karışık dondurma',
        price: 45.00,
        image_url: '',
        is_available: true,
        is_featured: false,
        sort_order: 10,
      },
      // İçecekler
      {
        cafe_id: cafeId,
        category_id: categoryMap.get('İçecekler'),
        name: 'Cola',
        description: '330ml',
        price: 25.00,
        image_url: '',
        is_available: true,
        is_featured: false,
        sort_order: 11,
      },
      {
        cafe_id: cafeId,
        category_id: categoryMap.get('İçecekler'),
        name: 'Limonata',
        description: 'Taze sıkılmış limonata',
        price: 35.00,
        image_url: '',
        is_available: true,
        is_featured: true,
        sort_order: 12,
      },
      {
        cafe_id: cafeId,
        category_id: categoryMap.get('İçecekler'),
        name: 'Türk Kahvesi',
        description: 'Türk kahvesi',
        price: 30.00,
        image_url: '',
        is_available: true,
        is_featured: false,
        sort_order: 13,
      },
    ];

    // Insert products
    const { data: products, error: productsError } = await supabase
      .from('products')
      .insert(defaultProducts)
      .select();

    if (productsError) {
      console.error('Products error:', productsError);
      return { error: productsError.message };
    }

    return {
      success: true,
      cafe: existingCafe ? 'exists' : 'created',
      admin: existingAdmin ? 'exists' : 'created',
      test: existingTest ? 'exists' : 'created',
      tables: existingTables?.length || 5,
      categories: categories?.length || 0,
      products: products?.length || 0,
      cafeId: cafeId,
      cafeSlug: 'test-kafe',
      loginInfo: {
        admin: {
          email: 'admin',
          password: 'admin',
          loginUrl: 'http://localhost:3000/admin/login'
        },
        test: {
          email: 'test',
          password: 'test',
          cafeSlug: 'test-kafe',
          loginUrl: 'http://localhost:3000/admin/login'
        }
      },
      customerUrl: 'http://localhost:3000/test-kafe/1'
    };
  } catch (error) {
    console.error('Seed error:', error);
    return { error: 'Seed failed' };
  }
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const force = url.searchParams.get('force') === 'true';
  const result = await seedData(force);
  if (result.error) {
    return NextResponse.json({ error: result.error }, { status: 500 });
  }
  return NextResponse.json(result);
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}));
  const force = body.force === true;
  const result = await seedData(force);
  if (result.error) {
    return NextResponse.json({ error: result.error }, { status: 500 });
  }
  return NextResponse.json(result);
}
