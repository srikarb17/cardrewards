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
      card_overrides: {
        Row: {
          annual_fee: number | null
          card_id: string
          cashback_cap: number | null
          category_rates: Json | null
          default_rate: number | null
          excluded_categories: string[] | null
          last_verified: string | null
          milestone: Json | null
          notes: string | null
          point_conversion: number | null
          travel_conversion: number | null
          updated_at: string
          updated_by: string | null
          warning_note: string | null
        }
        Insert: {
          annual_fee?: number | null
          card_id: string
          cashback_cap?: number | null
          category_rates?: Json | null
          default_rate?: number | null
          excluded_categories?: string[] | null
          last_verified?: string | null
          milestone?: Json | null
          notes?: string | null
          point_conversion?: number | null
          travel_conversion?: number | null
          updated_at?: string
          updated_by?: string | null
          warning_note?: string | null
        }
        Update: {
          annual_fee?: number | null
          card_id?: string
          cashback_cap?: number | null
          category_rates?: Json | null
          default_rate?: number | null
          excluded_categories?: string[] | null
          last_verified?: string | null
          milestone?: Json | null
          notes?: string | null
          point_conversion?: number | null
          travel_conversion?: number | null
          updated_at?: string
          updated_by?: string | null
          warning_note?: string | null
        }
        Relationships: []
      }
      cards_seed: {
        Row: {
          id: string
          name: string
          updated_at: string
        }
        Insert: {
          id: string
          name: string
          updated_at?: string
        }
        Update: {
          id?: string
          name?: string
          updated_at?: string
        }
        Relationships: []
      }
      client_events: {
        Row: {
          created_at: string
          event_name: string
          id: string
          properties: Json
          session_id: string | null
        }
        Insert: {
          created_at?: string
          event_name: string
          id?: string
          properties?: Json
          session_id?: string | null
        }
        Update: {
          created_at?: string
          event_name?: string
          id?: string
          properties?: Json
          session_id?: string | null
        }
        Relationships: []
      }
      devaluation_reports: {
        Row: {
          card_id: string | null
          card_name_raw: string | null
          change_type: string | null
          confidence: number | null
          created_at: string
          headline: string
          id: string
          issuer: string | null
          published_at: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          reviewer_note: string | null
          source_name: string
          source_url: string
          status: string
          suggested_changes: Json | null
          summary: string | null
        }
        Insert: {
          card_id?: string | null
          card_name_raw?: string | null
          change_type?: string | null
          confidence?: number | null
          created_at?: string
          headline: string
          id?: string
          issuer?: string | null
          published_at?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          reviewer_note?: string | null
          source_name: string
          source_url: string
          status?: string
          suggested_changes?: Json | null
          summary?: string | null
        }
        Update: {
          card_id?: string | null
          card_name_raw?: string | null
          change_type?: string | null
          confidence?: number | null
          created_at?: string
          headline?: string
          id?: string
          issuer?: string | null
          published_at?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          reviewer_note?: string | null
          source_name?: string
          source_url?: string
          status?: string
          suggested_changes?: Json | null
          summary?: string | null
        }
        Relationships: []
      }
      rate_change_log: {
        Row: {
          applied_at: string
          applied_by: string | null
          card_id: string
          changed_fields: Json
          id: string
          source_report_id: string | null
        }
        Insert: {
          applied_at?: string
          applied_by?: string | null
          card_id: string
          changed_fields: Json
          id?: string
          source_report_id?: string | null
        }
        Update: {
          applied_at?: string
          applied_by?: string | null
          card_id?: string
          changed_fields?: Json
          id?: string
          source_report_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "rate_change_log_source_report_id_fkey"
            columns: ["source_report_id"]
            isOneToOne: false
            referencedRelation: "devaluation_reports"
            referencedColumns: ["id"]
          },
        ]
      }
      request_card_submissions: {
        Row: {
          card_name: string
          card_variant: string | null
          comments: string | null
          created_at: string
          email: string | null
          id: string
          issuer: string | null
          reviewed_at: string | null
          reviewer_note: string | null
          source: string
          source_url: string | null
          status: string
          user_agent: string | null
        }
        Insert: {
          card_name: string
          card_variant?: string | null
          comments?: string | null
          created_at?: string
          email?: string | null
          id?: string
          issuer?: string | null
          reviewed_at?: string | null
          reviewer_note?: string | null
          source?: string
          source_url?: string | null
          status?: string
          user_agent?: string | null
        }
        Update: {
          card_name?: string
          card_variant?: string | null
          comments?: string | null
          created_at?: string
          email?: string | null
          id?: string
          issuer?: string | null
          reviewed_at?: string | null
          reviewer_note?: string | null
          source?: string
          source_url?: string | null
          status?: string
          user_agent?: string | null
        }
        Relationships: []
      }
      reward_feedback: {
        Row: {
          card_id: string | null
          card_name: string | null
          category: string | null
          created_at: string
          email: string | null
          id: string
          issue_type: string | null
          message: string
          reviewed_at: string | null
          reviewed_by: string | null
          reviewer_note: string | null
          source_url: string | null
          status: string
          user_agent: string | null
        }
        Insert: {
          card_id?: string | null
          card_name?: string | null
          category?: string | null
          created_at?: string
          email?: string | null
          id?: string
          issue_type?: string | null
          message: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          reviewer_note?: string | null
          source_url?: string | null
          status?: string
          user_agent?: string | null
        }
        Update: {
          card_id?: string | null
          card_name?: string | null
          category?: string | null
          created_at?: string
          email?: string | null
          id?: string
          issue_type?: string | null
          message?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          reviewer_note?: string | null
          source_url?: string | null
          status?: string
          user_agent?: string | null
        }
        Relationships: []
      }
      reward_report_events: {
        Row: {
          actor: string
          conflicting_source_url: string | null
          created_at: string
          from_status: string | null
          id: string
          report_id: string
          reviewer_note: string | null
          to_status: string
        }
        Insert: {
          actor: string
          conflicting_source_url?: string | null
          created_at?: string
          from_status?: string | null
          id?: string
          report_id: string
          reviewer_note?: string | null
          to_status: string
        }
        Update: {
          actor?: string
          conflicting_source_url?: string | null
          created_at?: string
          from_status?: string | null
          id?: string
          report_id?: string
          reviewer_note?: string | null
          to_status?: string
        }
        Relationships: [
          {
            foreignKeyName: "reward_report_events_report_id_fkey"
            columns: ["report_id"]
            isOneToOne: false
            referencedRelation: "reward_reports"
            referencedColumns: ["id"]
          },
        ]
      }
      reward_reports: {
        Row: {
          amount: number | null
          calculated_at: string | null
          card_id: string | null
          card_name: string | null
          category: string | null
          comment: string | null
          conflicting_source_url: string | null
          created_at: string
          displayed_status: string | null
          email: string | null
          expected_reward: string | null
          id: string
          merchant: string | null
          questioned_field: string | null
          resolved_at: string | null
          resolved_by: string | null
          reviewer_note: string | null
          shown_reward: number | null
          source_url: string | null
          status: string
          user_agent: string | null
        }
        Insert: {
          amount?: number | null
          calculated_at?: string | null
          card_id?: string | null
          card_name?: string | null
          category?: string | null
          comment?: string | null
          conflicting_source_url?: string | null
          created_at?: string
          displayed_status?: string | null
          email?: string | null
          expected_reward?: string | null
          id?: string
          merchant?: string | null
          questioned_field?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          reviewer_note?: string | null
          shown_reward?: number | null
          source_url?: string | null
          status?: string
          user_agent?: string | null
        }
        Update: {
          amount?: number | null
          calculated_at?: string | null
          card_id?: string | null
          card_name?: string | null
          category?: string | null
          comment?: string | null
          conflicting_source_url?: string | null
          created_at?: string
          displayed_status?: string | null
          email?: string | null
          expected_reward?: string | null
          id?: string
          merchant?: string | null
          questioned_field?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          reviewer_note?: string | null
          shown_reward?: number | null
          source_url?: string | null
          status?: string
          user_agent?: string | null
        }
        Relationships: []
      }
      user_card_preferences: {
        Row: {
          card_id: string
          created_at: string
          id: string
          preference_key: string
          preference_value: Json
          session_id: string | null
          updated_at: string
          user_id: string | null
        }
        Insert: {
          card_id: string
          created_at?: string
          id?: string
          preference_key: string
          preference_value: Json
          session_id?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          card_id?: string
          created_at?: string
          id?: string
          preference_key?: string
          preference_value?: Json
          session_id?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      user_spend_log: {
        Row: {
          amount: number
          card_id: string
          category: string
          created_at: string
          cycle_key: string
          entry_id: string
          logged_at: string
          session_id: string
        }
        Insert: {
          amount: number
          card_id: string
          category: string
          created_at?: string
          cycle_key: string
          entry_id: string
          logged_at?: string
          session_id: string
        }
        Update: {
          amount?: number
          card_id?: string
          category?: string
          created_at?: string
          cycle_key?: string
          entry_id?: string
          logged_at?: string
          session_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      clear_test_override_hdfc_swiggy: {
        Args: never
        Returns: {
          error_message: string
          success: boolean
        }[]
      }
      community_report_flags: {
        Args: never
        Returns: {
          card_id: string
          category: string
          report_count: number
        }[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_admin: { Args: never; Returns: boolean }
      resolve_reward_report: {
        Args: {
          p_conflicting_url: string
          p_note: string
          p_report_id: string
          p_status: string
        }
        Returns: undefined
      }
    }
    Enums: {
      app_role: "admin" | "user"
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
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
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "user"],
    },
  },
} as const
