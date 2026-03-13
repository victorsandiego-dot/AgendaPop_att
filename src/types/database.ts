export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          user_id: string;
          business_name: string;
          whatsapp_number: string;
          branch_type: string;
          custom_branch_data: Record<string, any> | null;
          work_days: number[];
          work_start_time: string;
          work_end_time: string;
          plan: string;
          username: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: Omit<Database['public']['Tables']['profiles']['Row'], 'id' | 'created_at' | 'updated_at'>;
        Update: Partial<Database['public']['Tables']['profiles']['Insert']>;
      };
      appointments: {
        Row: {
          id: string;
          user_id: string;
          client_name: string;
          client_phone: string;
          service: string;
          date: string;
          time: string;
          is_new: boolean;
          extra_field: string | null;
          price: number | null;
          status: string;
          created_at: string;
        };
        Insert: Omit<Database['public']['Tables']['appointments']['Row'], 'id' | 'created_at'>;
        Update: Partial<Database['public']['Tables']['appointments']['Insert']>;
      };
      waitlist: {
        Row: {
          id: string;
          user_id: string;
          client_name: string;
          client_phone: string;
          date: string;
          notified: boolean;
          created_at: string;
        };
        Insert: Omit<Database['public']['Tables']['waitlist']['Row'], 'id' | 'created_at'>;
        Update: Partial<Database['public']['Tables']['waitlist']['Insert']>;
      };
      payments: {
        Row: {
          id: string;
          user_id: string;
          plan: string;
          status: string;
          provider: string;
          external_id: string | null;
          amount: number;
          created_at: string;
        };
        Insert: Omit<Database['public']['Tables']['payments']['Row'], 'id' | 'created_at'>;
        Update: Partial<Database['public']['Tables']['payments']['Insert']>;
      };
      notifications: {
        Row: {
          id: string;
          user_id: string;
          type: string;
          message: string;
          read: boolean;
          created_at: string;
        };
        Insert: Omit<Database['public']['Tables']['notifications']['Row'], 'id' | 'created_at'>;
        Update: Partial<Database['public']['Tables']['notifications']['Insert']>;
      };
    };
    Functions: Record<string, never>;
    Enums: Record<string, never>;
  };
}
