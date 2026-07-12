-- Add show_tax column to cafes table
ALTER TABLE cafes ADD COLUMN show_tax BOOLEAN DEFAULT false;
