import { createClient } from '@/lib/supabase/client';

/**
 * Upload a file to Supabase Storage
 * @param file - The file to upload
 * @param bucket - The bucket name (default: 'product-images')
 * @returns Promise with the public URL of the uploaded file
 */
export async function uploadFileToStorage(
  file: File,
  bucket: string = 'product-images'
): Promise<{ ok: boolean; url?: string; error?: string }> {
  try {
    const supabase = createClient();
    
    // Generate a unique filename
    const fileExt = file.name.split('.').pop();
    const fileName = `${Math.random().toString(36).substring(2, 15)}_${Date.now()}.${fileExt}`;
    const filePath = `${fileName}`;
    
    // Upload file
    const { data, error } = await supabase
      .storage
      .from(bucket)
      .upload(filePath, file);
    
    if (error) {
      console.error('Storage upload error:', error);
      return { ok: false, error: error.message };
    }
    
    // Get public URL
    const { data: { publicUrl } } = supabase
      .storage
      .from(bucket)
      .getPublicUrl(data.path);
    
    return { ok: true, url: publicUrl };
  } catch (error) {
    console.error('Upload error:', error);
    return { 
      ok: false, 
      error: error instanceof Error ? error.message : 'Unknown error occurred' 
    };
  }
}

/**
 * Delete a file from Supabase Storage
 * @param url - The public URL of the file to delete
 * @param bucket - The bucket name (default: 'product-images')
 * @returns Promise with success status
 */
export async function deleteFileFromStorage(
  url: string,
  bucket: string = 'product-images'
): Promise<{ ok: boolean; error?: string }> {
  try {
    const supabase = createClient();
    
    // Extract file path from URL
    const urlObj = new URL(url);
    const pathParts = urlObj.pathname.split('/');
    const fileName = pathParts[pathParts.length - 1];
    
    const { error } = await supabase
      .storage
      .from(bucket)
      .remove([fileName]);
    
    if (error) {
      console.error('Storage delete error:', error);
      return { ok: false, error: error.message };
    }
    
    return { ok: true };
  } catch (error) {
    console.error('Delete error:', error);
    return { 
      ok: false, 
      error: error instanceof Error ? error.message : 'Unknown error occurred' 
    };
  }
}
