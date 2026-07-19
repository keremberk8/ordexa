-- Database Cleanup Script for Legacy Data Migration
-- This script cleans up legacy cafe_id references and prepares the database for the new schema
-- WARNING: This script will DELETE data. Make sure to backup before running!

-- ============================================
-- 1. CLEANUP LEGACY CAFE TABLES (if they exist)
-- ============================================

-- Drop legacy cafes table if it still exists (after migration to branches)
DROP TABLE IF EXISTS cafes CASCADE;

-- ============================================
-- 2. CLEANUP ORPHANED DATA
-- ============================================

-- Delete orders without valid branch references
DELETE FROM orders 
WHERE branch_id IS NULL 
OR NOT EXISTS (SELECT 1 FROM branches WHERE branches.id = orders.branch_id);

-- Delete products without valid branch references
DELETE FROM products 
WHERE branch_id IS NULL 
OR NOT EXISTS (SELECT 1 FROM branches WHERE branches.id = products.branch_id);

-- Delete categories without valid branch references
DELETE FROM categories 
WHERE branch_id IS NULL 
OR NOT EXISTS (SELECT 1 FROM branches WHERE branches.id = categories.branch_id);

-- Delete tables without valid branch references
DELETE FROM tables 
WHERE branch_id IS NULL 
OR NOT EXISTS (SELECT 1 FROM branches WHERE branches.id = tables.branch_id);

-- Delete service calls without valid branch references
DELETE FROM service_calls 
WHERE branch_id IS NULL 
OR NOT EXISTS (SELECT 1 FROM branches WHERE branches.id = service_calls.branch_id);

-- Delete campaigns without valid branch references
DELETE FROM campaigns 
WHERE branch_id IS NULL 
OR NOT EXISTS (SELECT 1 FROM branches WHERE branches.id = campaigns.branch_id);

-- Delete coupons without valid branch references
DELETE FROM coupons 
WHERE branch_id IS NULL 
OR NOT EXISTS (SELECT 1 FROM branches WHERE branches.id = coupons.branch_id);

-- ============================================
-- 3. CLEANUP ORPHANED RELATIONSHIPS
-- ============================================

-- Delete products without valid category references (set category_id to NULL instead)
UPDATE products 
SET category_id = NULL 
WHERE category_id IS NOT NULL 
AND NOT EXISTS (SELECT 1 FROM categories WHERE categories.id = products.category_id);

-- Delete order items without valid order references
DELETE FROM order_items 
WHERE order_id IS NULL 
OR NOT EXISTS (SELECT 1 FROM orders WHERE orders.id = order_items.order_id);

-- Delete order items without valid product references
DELETE FROM order_items 
WHERE product_id IS NULL 
OR NOT EXISTS (SELECT 1 FROM products WHERE products.id = order_items.product_id);

-- ============================================
-- 4. CLEANUP ARCHIVED DATA (OPTIONAL)
-- ============================================

-- Uncomment the following lines if you want to permanently delete archived data
-- DELETE FROM tables WHERE archived_at IS NOT NULL;

-- ============================================
-- 5. CLEANUP DUPLICATE DATA
-- ============================================

-- Remove duplicate service calls (keep the most recent one)
DELETE FROM service_calls s1
WHERE EXISTS (
  SELECT 1 FROM service_calls s2
  WHERE s2.table_id = s1.table_id
  AND s2.created_at > s1.created_at
  AND s2.status = s1.status
);

-- ============================================
-- 6. RESET SEQUENCES (if applicable)
-- ============================================

-- Note: PostgreSQL sequences are auto-managed with UUIDs, so this may not be needed
-- If you're using serial IDs, you might want to reset sequences here

-- ============================================
-- 7. VACUUM AND ANALYZE
-- ============================================

-- Reclaim space and update statistics
VACUUM FULL ANALYZE;

-- ============================================
-- 8. VERIFICATION QUERIES
-- ============================================

-- Run these queries to verify cleanup was successful

-- Check for any remaining orphaned orders
-- SELECT COUNT(*) FROM orders o WHERE NOT EXISTS (SELECT 1 FROM branches b WHERE b.id = o.branch_id);

-- Check for any remaining orphaned products
-- SELECT COUNT(*) FROM products p WHERE NOT EXISTS (SELECT 1 FROM branches b WHERE b.id = p.branch_id);

-- Check for any remaining orphaned tables
-- SELECT COUNT(*) FROM tables t WHERE NOT EXISTS (SELECT 1 FROM branches b WHERE b.id = t.branch_id);

-- ============================================
-- 9. CLEANUP COMPLETE
-- ============================================

-- This script has completed the cleanup process
-- Please verify the results using the verification queries above
