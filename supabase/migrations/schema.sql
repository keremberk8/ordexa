-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Enable Row Level Security
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE cafes ENABLE ROW LEVEL SECURITY;
ALTER TABLE tables ENABLE ROW LEVEL SECURITY;
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE coupons ENABLE ROW LEVEL SECURITY;
ALTER TABLE product_options ENABLE ROW LEVEL SECURITY;
ALTER TABLE service_calls ENABLE ROW LEVEL SECURITY;

-- ============================================
-- CAFES TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS cafes (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(255) NOT NULL,
    slug VARCHAR(255) UNIQUE NOT NULL,
    description TEXT,
    address TEXT,
    phone VARCHAR(50),
    email VARCHAR(255),
    logo_url TEXT,
    cover_image_url TEXT,
    currency VARCHAR(3) DEFAULT 'TRY',
    tax_rate DECIMAL(5, 2) DEFAULT 18.00,
    is_active BOOLEAN DEFAULT true,
    is_paid BOOLEAN DEFAULT true,
    initial_password VARCHAR(255) DEFAULT '123456',
    settings JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- Indexes for cafes
CREATE INDEX IF NOT EXISTS idx_cafes_slug ON cafes(slug);
CREATE INDEX IF NOT EXISTS idx_cafes_is_active ON cafes(is_active);

-- RLS Policies for cafes
-- Allow public read access to active cafes (for QR ordering)
CREATE POLICY "Active cafes are viewable by everyone"
    ON cafes FOR SELECT
    USING (is_active = true);

-- Allow cafe owners to update their own cafe
CREATE POLICY "Cafe owners can update their cafe"
    ON cafes FOR UPDATE
    USING (
        id IN (
            SELECT cafe_id FROM profiles 
            WHERE id = auth.uid()
        )
    );

-- ============================================
-- PROFILES TABLE (Extended auth.users)
-- ============================================
CREATE TABLE IF NOT EXISTS profiles (
    id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    full_name VARCHAR(255),
    avatar_url TEXT,
    role VARCHAR(50) DEFAULT 'staff', -- 'admin', 'manager', 'staff', 'super_admin'
    cafe_id UUID REFERENCES cafes(id) ON DELETE SET NULL,
    password VARCHAR(255),
    first_login BOOLEAN DEFAULT true,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- Indexes for profiles
CREATE INDEX IF NOT EXISTS idx_profiles_cafe_id ON profiles(cafe_id);
CREATE INDEX IF NOT EXISTS idx_profiles_role ON profiles(role);
CREATE INDEX IF NOT EXISTS idx_profiles_email ON profiles(email);

-- RLS Policies for profiles
-- Allow users to read their own profile
CREATE POLICY "Users can view own profile"
    ON profiles FOR SELECT
    USING (auth.uid() = id);

-- Allow users to update their own profile
CREATE POLICY "Users can update own profile"
    ON profiles FOR UPDATE
    USING (auth.uid() = id);

-- Allow cafe admins/managers to view staff in their cafe
CREATE POLICY "Cafe staff can view profiles in their cafe"
    ON profiles FOR SELECT
    USING (
        cafe_id IN (
            SELECT cafe_id FROM profiles 
            WHERE id = auth.uid()
        )
    );

-- ============================================
-- TABLES TABLE (Cafe Tables)
-- ============================================
CREATE TABLE IF NOT EXISTS tables (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    cafe_id UUID NOT NULL REFERENCES cafes(id) ON DELETE CASCADE,
    table_number VARCHAR(50) NOT NULL,
    name VARCHAR(255),
    qr_code TEXT,
    capacity INTEGER DEFAULT 4,
    is_active BOOLEAN DEFAULT true,
    location VARCHAR(255), -- 'indoor', 'outdoor', 'terrace', etc.
    deleted_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
    UNIQUE(cafe_id, table_number)
);

-- Indexes for tables
CREATE INDEX IF NOT EXISTS idx_tables_cafe_id ON tables(cafe_id);
CREATE INDEX IF NOT EXISTS idx_tables_table_number ON tables(table_number);
CREATE INDEX IF NOT EXISTS idx_tables_is_active ON tables(is_active);
CREATE INDEX IF NOT EXISTS idx_tables_deleted_at ON tables(deleted_at);

-- RLS Policies for tables
-- Allow public read access to active tables for QR ordering
CREATE POLICY "Active tables are viewable by everyone"
    ON tables FOR SELECT
    USING (is_active = true);

-- Allow cafe staff to manage their cafe's tables
CREATE POLICY "Cafe staff can manage their cafe tables"
    ON tables FOR ALL
    USING (
        cafe_id IN (
            SELECT cafe_id FROM profiles 
            WHERE id = auth.uid()
        )
    );

-- ============================================
-- CATEGORIES TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS categories (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    cafe_id UUID NOT NULL REFERENCES cafes(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    icon VARCHAR(50),
    color VARCHAR(7), -- Hex color code
    sort_order INTEGER DEFAULT 0,
    is_active BOOLEAN DEFAULT true,
    deleted_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- Indexes for categories
CREATE INDEX IF NOT EXISTS idx_categories_cafe_id ON categories(cafe_id);
CREATE INDEX IF NOT EXISTS idx_categories_sort_order ON categories(sort_order);
CREATE INDEX IF NOT EXISTS idx_categories_is_active ON categories(is_active);
CREATE INDEX IF NOT EXISTS idx_categories_deleted_at ON categories(deleted_at);

-- RLS Policies for categories
-- Allow public read access to active categories
CREATE POLICY "Active categories are viewable by everyone"
    ON categories FOR SELECT
    USING (is_active = true);

-- Allow cafe staff to manage their cafe's categories
CREATE POLICY "Cafe staff can manage their cafe categories"
    ON categories FOR ALL
    USING (
        cafe_id IN (
            SELECT cafe_id FROM profiles 
            WHERE id = auth.uid()
        )
    );

-- ============================================
-- PRODUCTS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS products (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    cafe_id UUID NOT NULL REFERENCES cafes(id) ON DELETE CASCADE,
    category_id UUID REFERENCES categories(id) ON DELETE SET NULL,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    price DECIMAL(10, 2) NOT NULL,
    image_url TEXT,
    is_available BOOLEAN DEFAULT true,
    is_featured BOOLEAN DEFAULT false,
    preparation_time INTEGER, -- in minutes
    sort_order INTEGER DEFAULT 0,
    options JSONB DEFAULT '[]', -- Product options like size, extras
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- Indexes for products
CREATE INDEX IF NOT EXISTS idx_products_cafe_id ON products(cafe_id);
CREATE INDEX IF NOT EXISTS idx_products_category_id ON products(category_id);
CREATE INDEX IF NOT EXISTS idx_products_is_available ON products(is_available);
CREATE INDEX IF NOT EXISTS idx_products_sort_order ON products(sort_order);

-- RLS Policies for products
-- Allow public read access to available products
CREATE POLICY "Available products are viewable by everyone"
    ON products FOR SELECT
    USING (is_available = true);

-- Allow cafe staff to manage their cafe's products
CREATE POLICY "Cafe staff can manage their cafe products"
    ON products FOR ALL
    USING (
        cafe_id IN (
            SELECT cafe_id FROM profiles 
            WHERE id = auth.uid()
        )
    );

-- ============================================
-- ORDERS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS orders (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    cafe_id UUID NOT NULL REFERENCES cafes(id) ON DELETE CASCADE,
    table_id UUID REFERENCES tables(id) ON DELETE SET NULL,
    order_number VARCHAR(50) NOT NULL,
    status VARCHAR(50) DEFAULT 'pending', -- 'pending', 'confirmed', 'preparing', 'ready', 'served', 'completed', 'cancelled'
    total_amount DECIMAL(10, 2) NOT NULL DEFAULT 0,
    tax_amount DECIMAL(10, 2) NOT NULL DEFAULT 0,
    discount_amount DECIMAL(10, 2) NOT NULL DEFAULT 0,
    final_amount DECIMAL(10, 2) NOT NULL DEFAULT 0,
    customer_name VARCHAR(255),
    customer_phone VARCHAR(50),
    special_requests TEXT,
    payment_method VARCHAR(50), -- 'cash', 'card', 'qr'
    payment_status VARCHAR(50) DEFAULT 'unpaid', -- 'unpaid', 'paid', 'refunded'
    is_takeaway BOOLEAN DEFAULT false,
    deleted_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
    completed_at TIMESTAMP WITH TIME ZONE,
    UNIQUE(cafe_id, order_number)
);

-- Indexes for orders
CREATE INDEX IF NOT EXISTS idx_orders_cafe_id ON orders(cafe_id);
CREATE INDEX IF NOT EXISTS idx_orders_table_id ON orders(table_id);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
CREATE INDEX IF NOT EXISTS idx_orders_payment_status ON orders(payment_status);
CREATE INDEX IF NOT EXISTS idx_orders_created_at ON orders(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_order_number ON orders(order_number);
CREATE INDEX IF NOT EXISTS idx_orders_deleted_at ON orders(deleted_at);

-- RLS Policies for orders
-- Allow customers to view their own table's orders
CREATE POLICY "Customers can view their table orders"
    ON orders FOR SELECT
    USING (
        table_id IN (
            SELECT id FROM tables 
            WHERE cafe_id IN (
                SELECT cafe_id FROM profiles 
                WHERE id = auth.uid()
            )
        )
    );

-- Allow cafe staff to manage their cafe's orders
CREATE POLICY "Cafe staff can manage their cafe orders"
    ON orders FOR ALL
    USING (
        cafe_id IN (
            SELECT cafe_id FROM profiles 
            WHERE id = auth.uid()
        )
    );

-- ============================================
-- ORDER_ITEMS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS order_items (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    cafe_id UUID NOT NULL REFERENCES cafes(id) ON DELETE CASCADE,
    order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    product_id UUID NOT NULL REFERENCES products(id) ON DELETE RESTRICT,
    quantity INTEGER NOT NULL DEFAULT 1,
    unit_price DECIMAL(10, 2) NOT NULL,
    total_price DECIMAL(10, 2) NOT NULL,
    special_instructions TEXT,
    options JSONB DEFAULT '{}',
    status VARCHAR(50) DEFAULT 'pending', -- 'pending', 'confirmed', 'preparing', 'ready', 'served', 'cancelled'
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- Indexes for order_items
CREATE INDEX IF NOT EXISTS idx_order_items_cafe_id ON order_items(cafe_id);
CREATE INDEX IF NOT EXISTS idx_order_items_order_id ON order_items(order_id);
CREATE INDEX IF NOT EXISTS idx_order_items_product_id ON order_items(product_id);
CREATE INDEX IF NOT EXISTS idx_order_items_status ON order_items(status);

-- RLS Policies for order_items
-- Allow customers to view their own order's items
CREATE POLICY "Customers can view their order items"
    ON order_items FOR SELECT
    USING (
        order_id IN (
            SELECT id FROM orders 
            WHERE cafe_id IN (
                SELECT cafe_id FROM profiles 
                WHERE id = auth.uid()
            )
        )
    );

-- Allow cafe staff to manage their cafe's order items
CREATE POLICY "Cafe staff can manage their cafe order items"
    ON order_items FOR ALL
    USING (
        cafe_id IN (
            SELECT cafe_id FROM profiles 
            WHERE id = auth.uid()
        )
    );

-- ============================================
-- NOTIFICATIONS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS notifications (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    cafe_id UUID NOT NULL REFERENCES cafes(id) ON DELETE CASCADE,
    user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
    type VARCHAR(50) NOT NULL, -- 'new_order', 'order_update', 'low_stock', etc.
    title VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    data JSONB DEFAULT '{}',
    is_read BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- Indexes for notifications
CREATE INDEX IF NOT EXISTS idx_notifications_cafe_id ON notifications(cafe_id);
CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_is_read ON notifications(is_read);
CREATE INDEX IF NOT EXISTS idx_notifications_created_at ON notifications(created_at DESC);

-- RLS Policies for notifications
-- Allow users to view their own notifications
CREATE POLICY "Users can view their notifications"
    ON notifications FOR SELECT
    USING (user_id = auth.uid());

-- Allow users to update their own notifications
CREATE POLICY "Users can update their notifications"
    ON notifications FOR UPDATE
    USING (user_id = auth.uid());

-- Allow cafe staff to create notifications for their cafe
CREATE POLICY "Cafe staff can create notifications"
    ON notifications FOR INSERT
    WITH CHECK (
        cafe_id IN (
            SELECT cafe_id FROM profiles 
            WHERE id = auth.uid()
        )
    );

-- ============================================
-- FUNCTIONS AND TRIGGERS
-- ============================================

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = TIMEZONE('utc'::text, NOW());
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create triggers for updated_at
CREATE TRIGGER update_cafes_updated_at BEFORE UPDATE ON cafes
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON profiles
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_tables_updated_at BEFORE UPDATE ON tables
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_categories_updated_at BEFORE UPDATE ON categories
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_products_updated_at BEFORE UPDATE ON products
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_orders_updated_at BEFORE UPDATE ON orders
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_order_items_updated_at BEFORE UPDATE ON order_items
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Function to generate order number
CREATE OR REPLACE FUNCTION generate_order_number(cafe_uuid UUID)
RETURNS VARCHAR AS $$
DECLARE
    order_num VARCHAR;
    seq_num INTEGER;
BEGIN
    -- Get the next sequence number for this cafe
    SELECT COALESCE(MAX(CAST(SUBSTRING(order_number FROM '\d+$') AS INTEGER)), 0) + 1
    INTO seq_num
    FROM orders
    WHERE cafe_id = cafe_uuid;
    
    -- Format: ORD-CAFE_ID-SEQUENCE (e.g., ORD-12345-001)
    order_num := 'ORD-' || SUBSTRING(cafe_uuid::text, 1, 8) || '-' || LPAD(seq_num::text, 3, '0');
    
    RETURN order_num;
END;
$$ LANGUAGE plpgsql;

-- ============================================
-- REVIEWS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS reviews (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    cafe_id UUID REFERENCES cafes(id) ON DELETE CASCADE NOT NULL,
    order_id UUID REFERENCES orders(id) ON DELETE SET NULL,
    table_id UUID REFERENCES tables(id) ON DELETE SET NULL,
    rating INTEGER CHECK (rating >= 1 AND rating <= 5) NOT NULL,
    comment TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- Indexes for reviews
CREATE INDEX IF NOT EXISTS idx_reviews_cafe_id ON reviews(cafe_id);
CREATE INDEX IF NOT EXISTS idx_reviews_order_id ON reviews(order_id);
CREATE INDEX IF NOT EXISTS idx_reviews_rating ON reviews(rating);

-- RLS Policies for reviews
CREATE POLICY "Reviews are viewable by cafe owners"
    ON reviews FOR SELECT
    USING (
        cafe_id IN (
            SELECT cafe_id FROM profiles 
            WHERE id = auth.uid()
        )
    );

CREATE POLICY "Users can insert reviews for their orders"
    ON reviews FOR INSERT
    WITH CHECK (true);

-- ============================================
-- CAMPAIGNS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS campaigns (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    cafe_id UUID REFERENCES cafes(id) ON DELETE CASCADE NOT NULL,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    image_url TEXT,
    icon VARCHAR(50),
    is_active BOOLEAN DEFAULT true,
    start_date TIMESTAMP WITH TIME ZONE,
    end_date TIMESTAMP WITH TIME ZONE,
    sort_order INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- Indexes for campaigns
CREATE INDEX IF NOT EXISTS idx_campaigns_cafe_id ON campaigns(cafe_id);
CREATE INDEX IF NOT EXISTS idx_campaigns_is_active ON campaigns(is_active);

-- RLS Policies for campaigns
CREATE POLICY "Active campaigns are viewable by everyone"
    ON campaigns FOR SELECT
    USING (is_active = true);

CREATE POLICY "Cafe owners can manage their campaigns"
    ON campaigns FOR ALL
    USING (
        cafe_id IN (
            SELECT cafe_id FROM profiles 
            WHERE id = auth.uid()
        )
    );

-- ============================================
-- COUPONS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS coupons (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    cafe_id UUID REFERENCES cafes(id) ON DELETE CASCADE NOT NULL,
    code VARCHAR(50) UNIQUE NOT NULL,
    discount_type VARCHAR(20) DEFAULT 'fixed' CHECK (discount_type IN ('fixed', 'percentage')),
    discount_value DECIMAL(10, 2) NOT NULL,
    min_order_amount DECIMAL(10, 2) DEFAULT 0,
    max_discount_amount DECIMAL(10, 2),
    usage_limit INTEGER,
    used_count INTEGER DEFAULT 0,
    is_active BOOLEAN DEFAULT true,
    valid_from TIMESTAMP WITH TIME ZONE,
    valid_until TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- Indexes for coupons
CREATE INDEX IF NOT EXISTS idx_coupons_cafe_id ON coupons(cafe_id);
CREATE INDEX IF NOT EXISTS idx_coupons_code ON coupons(code);
CREATE INDEX IF NOT EXISTS idx_coupons_is_active ON coupons(is_active);

-- RLS Policies for coupons
CREATE POLICY "Active coupons are viewable by everyone"
    ON coupons FOR SELECT
    USING (is_active = true);

CREATE POLICY "Cafe owners can manage their coupons"
    ON coupons FOR ALL
    USING (
        cafe_id IN (
            SELECT cafe_id FROM profiles 
            WHERE id = auth.uid()
        )
    );

-- ============================================
-- PRODUCT OPTIONS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS product_options (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    cafe_id UUID REFERENCES cafes(id) ON DELETE CASCADE NOT NULL,
    product_id UUID REFERENCES products(id) ON DELETE CASCADE,
    option_name VARCHAR(255) NOT NULL,
    option_type VARCHAR(20) DEFAULT 'single' CHECK (option_type IN ('single', 'multiple')),
    is_required BOOLEAN DEFAULT false,
    sort_order INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- Indexes for product_options
CREATE INDEX IF NOT EXISTS idx_product_options_cafe_id ON product_options(cafe_id);
CREATE INDEX IF NOT EXISTS idx_product_options_product_id ON product_options(product_id);

-- RLS Policies for product_options
CREATE POLICY "Product options are viewable by cafe owners"
    ON product_options FOR SELECT
    USING (
        cafe_id IN (
            SELECT cafe_id FROM profiles 
            WHERE id = auth.uid()
        )
    );

CREATE POLICY "Cafe owners can manage product options"
    ON product_options FOR ALL
    USING (
        cafe_id IN (
            SELECT cafe_id FROM profiles 
            WHERE id = auth.uid()
        )
    );

-- ============================================
-- PRODUCT OPTION VALUES TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS product_option_values (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    option_id UUID REFERENCES product_options(id) ON DELETE CASCADE NOT NULL,
    value_name VARCHAR(255) NOT NULL,
    price_modifier DECIMAL(10, 2) DEFAULT 0,
    sort_order INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- Indexes for product_option_values
CREATE INDEX IF NOT EXISTS idx_product_option_values_option_id ON product_option_values(option_id);

-- RLS Policies for product_option_values
CREATE POLICY "Option values are viewable by cafe owners"
    ON product_option_values FOR SELECT
    USING (
        option_id IN (
            SELECT id FROM product_options 
            WHERE cafe_id IN (
                SELECT cafe_id FROM profiles 
                WHERE id = auth.uid()
            )
        )
    );

CREATE POLICY "Cafe owners can manage option values"
    ON product_option_values FOR ALL
    USING (
        option_id IN (
            SELECT id FROM product_options 
            WHERE cafe_id IN (
                SELECT cafe_id FROM profiles 
                WHERE id = auth.uid()
            )
        )
    );

-- ============================================
-- SERVICE CALLS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS service_calls (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    cafe_id UUID REFERENCES cafes(id) ON DELETE CASCADE NOT NULL,
    table_id UUID REFERENCES tables(id) ON DELETE SET NULL,
    call_type VARCHAR(50) NOT NULL CHECK (call_type IN ('garson', 'hesap_nakit', 'hesap_kart')),
    status VARCHAR(50) DEFAULT 'pending' CHECK (status IN ('pending', 'acknowledged', 'completed')),
    acknowledged_at TIMESTAMP WITH TIME ZONE,
    completed_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- Indexes for service_calls
CREATE INDEX IF NOT EXISTS idx_service_calls_cafe_id ON service_calls(cafe_id);
CREATE INDEX IF NOT EXISTS idx_service_calls_table_id ON service_calls(table_id);
CREATE INDEX IF NOT EXISTS idx_service_calls_status ON service_calls(status);
CREATE INDEX IF NOT EXISTS idx_service_calls_created_at ON service_calls(created_at);

-- RLS Policies for service_calls
CREATE POLICY "Service calls are viewable by cafe owners"
    ON service_calls FOR SELECT
    USING (
        cafe_id IN (
            SELECT cafe_id FROM profiles 
            WHERE id = auth.uid()
        )
    );

CREATE POLICY "Users can create service calls"
    ON service_calls FOR INSERT
    WITH CHECK (true);

CREATE POLICY "Cafe owners can update service calls"
    ON service_calls FOR UPDATE
    USING (
        cafe_id IN (
            SELECT cafe_id FROM profiles 
            WHERE id = auth.uid()
        )
    );

-- Triggers for updated_at
CREATE TRIGGER update_reviews_updated_at BEFORE UPDATE ON reviews
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_campaigns_updated_at BEFORE UPDATE ON campaigns
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_coupons_updated_at BEFORE UPDATE ON coupons
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_product_options_updated_at BEFORE UPDATE ON product_options
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_product_option_values_updated_at BEFORE UPDATE ON product_option_values
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- REALTIME SUBSCRIPTIONS
-- ============================================

-- Enable realtime for orders, order_items, notifications, and service_calls
ALTER PUBLICATION supabase_realtime ADD TABLE orders;
ALTER PUBLICATION supabase_realtime ADD TABLE order_items;
ALTER PUBLICATION supabase_realtime ADD TABLE notifications;
ALTER PUBLICATION supabase_realtime ADD TABLE service_calls;

-- ============================================
-- INITIAL DATA (Optional - for testing)
-- ============================================

-- Insert a sample cafe (commented out by default)
-- INSERT INTO cafes (name, slug, description, currency) 
-- VALUES ('Demo Cafe', 'demo-cafe', 'Sample cafe for testing', 'TRY');
