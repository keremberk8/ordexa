-- Enhanced service_calls table for premium waiter call system
-- This migration adds additional columns and improves the existing structure

-- First, drop the existing table if it exists (for clean migration)
DROP TABLE IF EXISTS service_calls CASCADE;

-- Create enhanced service_calls table
CREATE TABLE IF NOT EXISTS service_calls (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    cafe_id UUID NOT NULL REFERENCES cafes(id) ON DELETE CASCADE,
    table_id UUID REFERENCES tables(id) ON DELETE CASCADE,
    call_type VARCHAR(50) NOT NULL CHECK (call_type IN ('waiter', 'bill_cash', 'bill_card')),
    status VARCHAR(50) DEFAULT 'pending' CHECK (status IN ('pending', 'active', 'resolved')),
    acknowledged_at TIMESTAMP WITH TIME ZONE,
    completed_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_service_calls_cafe_id ON service_calls(cafe_id);
CREATE INDEX IF NOT EXISTS idx_service_calls_table_id ON service_calls(table_id);
CREATE INDEX IF NOT EXISTS idx_service_calls_status ON service_calls(status);
CREATE INDEX IF NOT EXISTS idx_service_calls_call_type ON service_calls(call_type);
CREATE INDEX IF NOT EXISTS idx_service_calls_created_at ON service_calls(created_at DESC);

-- Enable RLS
ALTER TABLE service_calls ENABLE ROW LEVEL SECURITY;

-- RLS Policies
-- Service calls are viewable by cafe owners
CREATE POLICY "Service calls are viewable by cafe owners"
    ON service_calls FOR SELECT
    USING (
        cafe_id IN (
            SELECT cafe_id FROM profiles 
            WHERE id = auth.uid()
        )
    );

-- Users can create service calls
CREATE POLICY "Users can create service calls"
    ON service_calls FOR INSERT
    WITH CHECK (true);

-- Cafe owners can update service calls
CREATE POLICY "Cafe owners can update service calls"
    ON service_calls FOR UPDATE
    USING (
        cafe_id IN (
            SELECT cafe_id FROM profiles 
            WHERE id = auth.uid()
        )
    );

-- Cafe owners can delete service calls
CREATE POLICY "Cafe owners can delete service calls"
    ON service_calls FOR DELETE
    USING (
        cafe_id IN (
            SELECT cafe_id FROM profiles 
            WHERE id = auth.uid()
        )
    );

-- Enable realtime for service_calls
ALTER PUBLICATION supabase_realtime ADD TABLE service_calls;

-- Create trigger for updated_at
CREATE TRIGGER update_service_calls_updated_at BEFORE UPDATE ON service_calls
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
