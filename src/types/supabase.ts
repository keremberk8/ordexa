export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      cafes: {
        Row: {
          address: string | null
          cover_image_url: string | null
          created_at: string
          currency: string
          description: string | null
          email: string | null
          id: string
          is_active: boolean
          is_paid: boolean
          initial_password: string
          logo_url: string | null
          name: string
          phone: string | null
          settings: Json
          show_tax: boolean
          slug: string
          tax_rate: number
          updated_at: string
        }
        Insert: {
          address?: string | null
          cover_image_url?: string | null
          created_at?: string
          currency?: string
          description?: string | null
          email?: string | null
          id?: string
          is_active?: boolean
          is_paid?: boolean
          initial_password?: string
          logo_url?: string | null
          name: string
          phone?: string | null
          settings?: Json
          show_tax?: boolean
          slug: string
          tax_rate?: number
          updated_at?: string
        }
        Update: {
          address?: string | null
          cover_image_url?: string | null
          created_at?: string
          currency?: string
          description?: string | null
          email?: string | null
          id?: string
          is_active?: boolean
          is_paid?: boolean
          initial_password?: string
          logo_url?: string | null
          name?: string
          phone?: string | null
          settings?: Json
          show_tax?: boolean
          slug?: string
          tax_rate?: number
          updated_at?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          cafe_id: string | null
          created_at: string
          email: string
          first_login: boolean
          full_name: string | null
          id: string
          is_active: boolean
          password: string | null
          role: string
          updated_at: string
        }
        Insert: {
          avatar_url?: string | null
          cafe_id?: string | null
          created_at?: string
          email: string
          first_login?: boolean
          full_name?: string | null
          id?: string
          is_active?: boolean
          password?: string | null
          role?: string
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          cafe_id?: string | null
          created_at?: string
          email?: string
          first_login?: boolean
          full_name?: string | null
          id?: string
          is_active?: boolean
          password?: string | null
          role?: string
          updated_at?: string
        }
        Relationships: []
      }
      tables: {
        Row: {
          cafe_id: string
          capacity: number
          created_at: string
          deleted_at: string | null
          id: string
          is_active: boolean
          location: string | null
          name: string | null
          qr_code: string | null
          table_number: string
          updated_at: string
        }
        Insert: {
          cafe_id: string
          capacity?: number
          created_at?: string
          deleted_at?: string | null
          id?: string
          is_active?: boolean
          location?: string | null
          name?: string | null
          qr_code?: string | null
          table_number: string
          updated_at?: string
        }
        Update: {
          cafe_id?: string
          capacity?: number
          created_at?: string
          deleted_at?: string | null
          id?: string
          is_active?: boolean
          location?: string | null
          name?: string | null
          qr_code?: string | null
          table_number?: string
          updated_at?: string
        }
        Relationships: []
      }
      categories: {
        Row: {
          cafe_id: string
          color: string | null
          created_at: string | null
          deleted_at: string | null
          description: string | null
          icon: string | null
          id: string
          is_active: boolean | null
          name: string
          sort_order: number | null
          updated_at: string | null
        }
        Insert: {
          cafe_id: string
          color?: string | null
          created_at?: string | null
          deleted_at?: string | null
          description?: string | null
          icon?: string | null
          id?: string
          is_active?: boolean | null
          name: string
          sort_order?: number | null
          updated_at?: string | null
        }
        Update: {
          cafe_id?: string
          color?: string | null
          created_at?: string | null
          deleted_at?: string | null
          description?: string | null
          icon?: string | null
          id?: string
          is_active?: boolean | null
          name?: string
          sort_order?: number | null
          updated_at?: string | null
        }
        Relationships: []
      }
      products: {
        Row: {
          cafe_id: string
          category_id: string | null
          created_at: string
          description: string | null
          id: string
          image_url: string | null
          is_available: boolean
          is_featured: boolean
          name: string
          options: Json
          preparation_time: number | null
          price: number
          sort_order: number
          updated_at: string
          icon: string | null
          stock: number | null
          department: string | null
          stock_quantity: number | null
          min_stock_threshold: number | null
        }
        Insert: {
          cafe_id: string
          category_id?: string | null
          created_at?: string
          description?: string | null
          id?: string
          image_url?: string | null
          is_available?: boolean
          is_featured?: boolean
          name: string
          options?: Json
          preparation_time?: number | null
          price: number
          sort_order?: number
          updated_at?: string
          icon?: string | null
          stock?: number
          department?: string | null
          stock_quantity?: number | null
          min_stock_threshold?: number | null
        }
        Update: {
          cafe_id?: string
          category_id?: string | null
          created_at?: string
          description?: string | null
          id?: string
          image_url?: string | null
          is_available?: boolean
          is_featured?: boolean
          name?: string
          options?: Json
          icon?: string | null
          stock?: number
          department?: string | null
          stock_quantity?: number | null
          min_stock_threshold?: number | null
          preparation_time?: number | null
          price?: number
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      orders: {
        Row: {
          cafe_id: string
          completed_at: string | null
          created_at: string
          customer_name: string | null
          customer_phone: string | null
          deleted_at: string | null
          discount_amount: number
          final_amount: number
          id: string
          is_takeaway: boolean
          order_number: string
          payment_method: string | null
          payment_status: string
          special_requests: string | null
          status: string
          table_id: string | null
          tax_amount: number
          total_amount: number
          updated_at: string
        }
        Insert: {
          cafe_id: string
          completed_at?: string | null
          created_at?: string
          customer_name?: string | null
          customer_phone?: string | null
          deleted_at?: string | null
          discount_amount?: number
          final_amount?: number
          id?: string
          is_takeaway?: boolean
          order_number: string
          payment_method?: string | null
          payment_status?: string
          special_requests?: string | null
          status?: string
          table_id?: string | null
          tax_amount?: number
          total_amount?: number
          updated_at?: string
        }
        Update: {
          cafe_id?: string
          completed_at?: string | null
          created_at?: string
          customer_name?: string | null
          customer_phone?: string | null
          deleted_at?: string | null
          discount_amount?: number
          final_amount?: number
          id?: string
          is_takeaway?: boolean
          order_number?: string
          payment_method?: string | null
          payment_status?: string
          special_requests?: string | null
          status?: string
          table_id?: string | null
          tax_amount?: number
          total_amount?: number
          updated_at?: string
        }
        Relationships: []
      }
      order_items: {
        Row: {
          cafe_id: string
          created_at: string
          id: string
          options: Json
          order_id: string
          product_id: string
          quantity: number
          special_instructions: string | null
          status: string
          total_price: number
          unit_price: number
          updated_at: string
        }
        Insert: {
          cafe_id: string
          created_at?: string
          id?: string
          options?: Json
          order_id: string
          product_id: string
          quantity?: number
          special_instructions?: string | null
          status?: string
          total_price: number
          unit_price: number
          updated_at?: string
        }
        Update: {
          cafe_id?: string
          created_at?: string
          id?: string
          options?: Json
          order_id?: string
          product_id?: string
          quantity?: number
          special_instructions?: string | null
          status?: string
          total_price?: number
          unit_price?: number
          updated_at?: string
        }
        Relationships: []
      }
      notifications: {
        Row: {
          cafe_id: string
          created_at: string
          data: Json
          id: string
          is_read: boolean
          message: string
          title: string
          type: string
          user_id: string | null
        }
        Insert: {
          cafe_id: string
          created_at?: string
          data?: Json
          id?: string
          is_read?: boolean
          message: string
          title: string
          type: string
          user_id?: string | null
        }
        Update: {
          cafe_id?: string
          created_at?: string
          data?: Json
          id?: string
          is_read?: boolean
          message?: string
          title?: string
          type?: string
          user_id?: string | null
        }
        Relationships: []
      }
      campaigns: {
        Row: {
          cafe_id: string
          created_at: string
          description: string | null
          icon: string
          id: string
          image_url: string | null
          is_active: boolean
          sort_order: number
          title: string
          updated_at: string
        }
        Insert: {
          cafe_id: string
          created_at?: string
          description?: string | null
          icon?: string
          id?: string
          image_url?: string | null
          is_active?: boolean
          sort_order?: number
          title: string
          updated_at?: string
        }
        Update: {
          cafe_id?: string
          created_at?: string
          description?: string | null
          icon?: string
          id?: string
          image_url?: string | null
          is_active?: boolean
          sort_order?: number
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      coupons: {
        Row: {
          cafe_id: string
          code: string
          created_at: string
          discount_type: string
          discount_value: number
          id: string
          is_active: boolean
          max_discount_amount: number | null
          min_order_amount: number
          updated_at: string
          usage_limit: number | null
          used_count: number
          valid_from: string | null
          valid_until: string | null
        }
        Insert: {
          cafe_id: string
          code: string
          created_at?: string
          discount_type: string
          discount_value: number
          id?: string
          is_active?: boolean
          max_discount_amount?: number | null
          min_order_amount?: number
          updated_at?: string
          usage_limit?: number | null
          used_count?: number
          valid_from?: string | null
          valid_until?: string | null
        }
        Update: {
          cafe_id?: string
          code?: string
          created_at?: string
          discount_type?: string
          discount_value?: number
          id?: string
          is_active?: boolean
          max_discount_amount?: number | null
          min_order_amount?: number
          updated_at?: string
          usage_limit?: number | null
          used_count?: number
          valid_from?: string | null
          valid_until?: string | null
        }
        Relationships: []
      }
      reviews: {
        Row: {
          cafe_id: string
          comment: string | null
          created_at: string
          id: string
          order_id: string | null
          rating: number
          table_id: string | null
          updated_at: string
        }
        Insert: {
          cafe_id: string
          comment?: string | null
          created_at?: string
          id?: string
          order_id?: string | null
          rating: number
          table_id?: string | null
          updated_at?: string
        }
        Update: {
          cafe_id?: string
          comment?: string | null
          created_at?: string
          id?: string
          order_id?: string | null
          rating?: number
          table_id?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      service_calls: {
        Row: {
          cafe_id: string
          call_type: string
          created_at: string
          id: string
          is_resolved: boolean
          message: string | null
          resolved_at: string | null
          status: string
          table_id: string
          updated_at: string
          acknowledged_at: string | null
          completed_at: string | null
        }
        Insert: {
          cafe_id: string
          call_type: string
          created_at?: string
          id?: string
          is_resolved?: boolean
          message?: string | null
          resolved_at?: string | null
          status: string
          table_id: string
          updated_at?: string
          acknowledged_at?: string | null
          completed_at?: string | null
        }
        Update: {
          cafe_id?: string
          call_type?: string
          created_at?: string
          id?: string
          is_resolved?: boolean
          message?: string | null
          resolved_at?: string | null
          status?: string
          table_id?: string
          updated_at?: string
          acknowledged_at?: string | null
          completed_at?: string | null
        }
        Relationships: []
      }
      order_history: {
        Row: {
          id: string
          cafe_id: string
          order_id: string | null
          table_id: string | null
          status: string
          total_amount: number
          completed_at: string | null
          created_at: string
        }
        Insert: {
          id?: string
          cafe_id: string
          order_id?: string | null
          table_id?: string | null
          status: string
          total_amount: number
          completed_at?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          cafe_id?: string
          order_id?: string | null
          table_id?: string | null
          status?: string
          total_amount?: number
          completed_at?: string | null
          created_at?: string
        }
        Relationships: []
      }
      monthly_revenue: {
        Row: {
          id: string
          cafe_id: string
          year: number
          month: number
          total_revenue: number
          total_orders: number
          average_order_value: number
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          cafe_id: string
          year: number
          month: number
          total_revenue: number
          total_orders: number
          average_order_value: number
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          cafe_id?: string
          year?: number
          month?: number
          total_revenue?: number
          total_orders?: number
          average_order_value?: number
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
