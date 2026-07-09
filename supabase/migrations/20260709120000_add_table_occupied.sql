-- Add is_occupied column to tables table
ALTER TABLE tables ADD COLUMN IF NOT EXISTS is_occupied BOOLEAN DEFAULT false;

-- Update existing tables to set is_occupied based on open orders
UPDATE tables t
SET is_occupied = EXISTS (
  SELECT 1 FROM orders o 
  WHERE o.table_id = t.id 
  AND o.status IN ('pending', 'preparing', 'ready', 'served')
  AND o.deleted_at IS NULL
)
WHERE t.deleted_at IS NULL;
