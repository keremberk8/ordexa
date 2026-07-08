import { createClient } from '@/lib/supabase/client';

const cafeId = '00000000-0000-0000-0000-000000000000';

const defaultCategories = [
  {
    cafe_id: cafeId,
    name: 'Burgerler',
    description: 'Lezzetli burger seçenekleri',
    icon: '🍔',
    color: '#f97316',
    sort_order: 1,
    is_active: true,
  },
  {
    cafe_id: cafeId,
    name: 'Pizzalar',
    description: 'Taze pizzalar',
    icon: '🍕',
    color: '#ef4444',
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

const defaultProducts = [
  // Burgerler
  {
    cafe_id: cafeId,
    name: 'Klasik Burger',
    description: 'Dana eti, marul, domates, turşu',
    price: 85.00,
    image_url: '',
    is_available: true,
    is_featured: true,
    sort_order: 1,
  },
  {
    cafe_id: cafeId,
    name: 'Cheeseburger',
    description: 'Dana eti, cheddar peyniri, soğan',
    price: 95.00,
    image_url: '',
    is_available: true,
    is_featured: false,
    sort_order: 2,
  },
  {
    cafe_id: cafeId,
    name: 'Chicken Burger',
    description: 'Tavuk göğsü, marul, mayonez',
    price: 80.00,
    image_url: '',
    is_available: true,
    is_featured: false,
    sort_order: 3,
  },
  // Pizzalar
  {
    cafe_id: cafeId,
    name: 'Margarita',
    description: 'Domates sosu, mozzarella, fesleğen',
    price: 120.00,
    image_url: '',
    is_available: true,
    is_featured: true,
    sort_order: 4,
  },
  {
    cafe_id: cafeId,
    name: 'Pepperoni',
    description: 'Domates sosu, mozzarella, pepperoni',
    price: 140.00,
    image_url: '',
    is_available: true,
    is_featured: false,
    sort_order: 5,
  },
  {
    cafe_id: cafeId,
    name: 'Karışık Pizza',
    description: 'Domates sosu, mozzarella, sucuk, sosis, mantar',
    price: 150.00,
    image_url: '',
    is_available: true,
    is_featured: false,
    sort_order: 6,
  },
  // Tatlılar
  {
    cafe_id: cafeId,
    name: 'Tiramisu',
    description: 'İtalyan tatlısı',
    price: 65.00,
    image_url: '',
    is_available: true,
    is_featured: true,
    sort_order: 7,
  },
  {
    cafe_id: cafeId,
    name: 'Cheesecake',
    description: 'Limonlu cheesecake',
    price: 60.00,
    image_url: '',
    is_available: true,
    is_featured: false,
    sort_order: 8,
  },
  {
    cafe_id: cafeId,
    name: 'Dondurma',
    description: '3 top karışık dondurma',
    price: 45.00,
    image_url: '',
    is_available: true,
    is_featured: false,
    sort_order: 9,
  },
  // İçecekler
  {
    cafe_id: cafeId,
    name: 'Cola',
    description: '330ml',
    price: 25.00,
    image_url: '',
    is_available: true,
    is_featured: false,
    sort_order: 10,
  },
  {
    cafe_id: cafeId,
    name: 'Limonata',
    description: 'Taze sıkılmış limonata',
    price: 35.00,
    image_url: '',
    is_available: true,
    is_featured: true,
    sort_order: 11,
  },
  {
    cafe_id: cafeId,
    name: 'Kahve',
    description: 'Türk kahvesi',
    price: 30.00,
    image_url: '',
    is_available: true,
    is_featured: false,
    sort_order: 12,
  },
];

export async function seedDatabase() {
  const supabase = createClient();

  console.log('Seeding database...');

  // Insert categories
  const { data: categories, error: categoriesError } = await supabase
    .from('categories')
    .insert(defaultCategories)
    .select();

  if (categoriesError) {
    console.error('Error inserting categories:', categoriesError);
  } else {
    console.log('Categories inserted:', categories);
  }

  // Get category IDs
  const categoryMap = new Map();
  if (categories) {
    categories.forEach((cat: any) => {
      categoryMap.set(cat.name, cat.id);
    });
  }

  // Insert products with category IDs
  const productsWithCategoryIds = defaultProducts.map((product) => {
    let categoryId = null;
    if (product.name.includes('Burger')) {
      categoryId = categoryMap.get('Burgerler');
    } else if (product.name.includes('Pizza')) {
      categoryId = categoryMap.get('Pizzalar');
    } else if (['Tiramisu', 'Cheesecake', 'Dondurma'].includes(product.name)) {
      categoryId = categoryMap.get('Tatlılar');
    } else {
      categoryId = categoryMap.get('İçecekler');
    }

    return {
      ...product,
      category_id: categoryId,
    };
  });

  const { data: products, error: productsError } = await supabase
    .from('products')
    .insert(productsWithCategoryIds)
    .select();

  if (productsError) {
    console.error('Error inserting products:', productsError);
  } else {
    console.log('Products inserted:', products);
  }

  console.log('Seeding complete!');
}

// Run seed function
seedDatabase().catch(console.error);
