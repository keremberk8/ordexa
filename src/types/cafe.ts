/**
 * Branch Settings Interface
 * Defines the structure for branch-specific settings stored in JSONB
 */
export interface BranchSettings {
  // Service Options
  is_ordering_active?: boolean;
  is_waiter_call_active?: boolean;
  is_bill_request_active?: boolean;
  bill_request_type?: 'cash' | 'card' | 'both';
  is_feedback_active?: boolean;
  
  // Visual Customization
  show_product_images?: boolean;
  theme?: 'orange' | 'dark' | 'green' | 'blue' | 'burgundy' | 'amber' | 'rose' | 'emerald';
  
  // Working Hours
  working_hours?: {
    monday?: { open: string; close: string; is_closed: boolean };
    tuesday?: { open: string; close: string; is_closed: boolean };
    wednesday?: { open: string; close: string; is_closed: boolean };
    thursday?: { open: string; close: string; is_closed: boolean };
    friday?: { open: string; close: string; is_closed: boolean };
    saturday?: { open: string; close: string; is_closed: boolean };
    sunday?: { open: string; close: string; is_closed: boolean };
  };
  
  // Other Settings
  enableOnlineOrders?: boolean;
  enableRatings?: boolean;
  welcomeMessage?: string;
}

/**
 * Default branch settings
 */
export const DEFAULT_BRANCH_SETTINGS: BranchSettings = {
  is_ordering_active: true,
  is_waiter_call_active: true,
  is_bill_request_active: true,
  bill_request_type: 'both',
  is_feedback_active: true,
  show_product_images: true,
  theme: 'orange',
  enableOnlineOrders: true,
  enableRatings: true,
  welcomeMessage: '',
};

/**
 * Theme color mapping
 */
export const THEME_COLORS = {
  orange: '#f97316',
  dark: '#1f2937',
  green: '#16a34a',
  blue: '#2563eb',
  burgundy: '#800020',
  amber: '#FFBF00',
  rose: '#C08081',
  emerald: '#50C878',
} as const;

export type ThemeColor = keyof typeof THEME_COLORS;
