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
    PostgrestVersion: "14.4"
  }
  public: {
    Tables: {
      admin_audit_log: {
        Row: {
          action: string
          created_at: string
          details: Json | null
          id: string
          ip_address: string | null
          target: string
        }
        Insert: {
          action: string
          created_at?: string
          details?: Json | null
          id?: string
          ip_address?: string | null
          target: string
        }
        Update: {
          action?: string
          created_at?: string
          details?: Json | null
          id?: string
          ip_address?: string | null
          target?: string
        }
        Relationships: []
      }
      analysis_history: {
        Row: {
          created_at: string
          id: string
          input_type: string
          input_value: string
          is_scam: boolean
          reported: boolean
          risk: string
          scam_types: string[]
          score: number
          verification_count: number
        }
        Insert: {
          created_at?: string
          id: string
          input_type: string
          input_value: string
          is_scam?: boolean
          reported?: boolean
          risk: string
          scam_types?: string[]
          score: number
          verification_count?: number
        }
        Update: {
          created_at?: string
          id?: string
          input_type?: string
          input_value?: string
          is_scam?: boolean
          reported?: boolean
          risk?: string
          scam_types?: string[]
          score?: number
          verification_count?: number
        }
        Relationships: []
      }
      analyzer_blacklist: {
        Row: {
          added_at: string
          added_by: string
          id: string
          reason: string
          type: string
          value: string
        }
        Insert: {
          added_at?: string
          added_by?: string
          id?: string
          reason: string
          type: string
          value: string
        }
        Update: {
          added_at?: string
          added_by?: string
          id?: string
          reason?: string
          type?: string
          value?: string
        }
        Relationships: []
      }
      analyzer_whitelist: {
        Row: {
          added_at: string
          added_by: string
          id: string
          reason: string
          type: string
          value: string
        }
        Insert: {
          added_at?: string
          added_by?: string
          id?: string
          reason: string
          type: string
          value: string
        }
        Update: {
          added_at?: string
          added_by?: string
          id?: string
          reason?: string
          type?: string
          value?: string
        }
        Relationships: []
      }
      api_key_requests: {
        Row: {
          api_key_id: string | null
          comments: string | null
          contact_name: string
          created_at: string
          email: string
          expected_volume: string
          id: string
          ip_address: unknown
          organization_name: string
          review_notes: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
          use_case: string
          user_agent: string | null
          website: string
        }
        Insert: {
          api_key_id?: string | null
          comments?: string | null
          contact_name: string
          created_at?: string
          email: string
          expected_volume?: string
          id?: string
          ip_address?: unknown
          organization_name: string
          review_notes?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          use_case: string
          user_agent?: string | null
          website: string
        }
        Update: {
          api_key_id?: string | null
          comments?: string | null
          contact_name?: string
          created_at?: string
          email?: string
          expected_volume?: string
          id?: string
          ip_address?: unknown
          organization_name?: string
          review_notes?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          use_case?: string
          user_agent?: string | null
          website?: string
        }
        Relationships: [
          {
            foreignKeyName: "api_key_requests_api_key_id_fkey"
            columns: ["api_key_id"]
            isOneToOne: false
            referencedRelation: "api_keys"
            referencedColumns: ["id"]
          },
        ]
      }
      api_key_usage_daily: {
        Row: {
          api_key_id: string
          date: string
          id: string
          request_count: number
        }
        Insert: {
          api_key_id: string
          date?: string
          id?: string
          request_count?: number
        }
        Update: {
          api_key_id?: string
          date?: string
          id?: string
          request_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "api_key_usage_daily_api_key_id_fkey"
            columns: ["api_key_id"]
            isOneToOne: false
            referencedRelation: "api_keys"
            referencedColumns: ["id"]
          },
        ]
      }
      api_key_usage_monthly: {
        Row: {
          api_key_id: string
          id: string
          request_count: number
          year_month: string
        }
        Insert: {
          api_key_id: string
          id?: string
          request_count?: number
          year_month: string
        }
        Update: {
          api_key_id?: string
          id?: string
          request_count?: number
          year_month?: string
        }
        Relationships: [
          {
            foreignKeyName: "api_key_usage_monthly_api_key_id_fkey"
            columns: ["api_key_id"]
            isOneToOne: false
            referencedRelation: "api_keys"
            referencedColumns: ["id"]
          },
        ]
      }
      api_keys: {
        Row: {
          allowed_domains: string[]
          allowed_ips: string[]
          created_at: string
          expires_at: string | null
          id: string
          is_active: boolean
          key_hash: string
          key_prefix: string
          last_used_at: string | null
          name: string
          quota_daily: number
          quota_monthly: number
          rate_limit: number
          usage_this_month: number
          usage_today: number
        }
        Insert: {
          allowed_domains?: string[]
          allowed_ips?: string[]
          created_at?: string
          expires_at?: string | null
          id?: string
          is_active?: boolean
          key_hash: string
          key_prefix: string
          last_used_at?: string | null
          name: string
          quota_daily?: number
          quota_monthly?: number
          rate_limit?: number
          usage_this_month?: number
          usage_today?: number
        }
        Update: {
          allowed_domains?: string[]
          allowed_ips?: string[]
          created_at?: string
          expires_at?: string | null
          id?: string
          is_active?: boolean
          key_hash?: string
          key_prefix?: string
          last_used_at?: string | null
          name?: string
          quota_daily?: number
          quota_monthly?: number
          rate_limit?: number
          usage_this_month?: number
          usage_today?: number
        }
        Relationships: []
      }
      contacts: {
        Row: {
          created_at: string
          email: string
          expires_at: string
          fullname: string
          id: number
          ip_address: string | null
          message: string
          status: string
          subject: string
          user_agent: string | null
        }
        Insert: {
          created_at?: string
          email: string
          expires_at?: string
          fullname: string
          id?: never
          ip_address?: string | null
          message: string
          status?: string
          subject: string
          user_agent?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          expires_at?: string
          fullname?: string
          id?: never
          ip_address?: string | null
          message?: string
          status?: string
          subject?: string
          user_agent?: string | null
        }
        Relationships: []
      }
      newsletter_subscriptions: {
        Row: {
          created_at: string
          email: string
          id: string
          is_active: boolean
          subscribed_at: string
          unsubscribe_token: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          email: string
          id?: string
          is_active?: boolean
          subscribed_at?: string
          unsubscribe_token?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          is_active?: boolean
          subscribed_at?: string
          unsubscribe_token?: string
          updated_at?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          created_at: string
          email: string | null
          full_name: string | null
          id: string
          last_sign_in_at: string | null
          reports_count: number
          role: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          email?: string | null
          full_name?: string | null
          id: string
          last_sign_in_at?: string | null
          reports_count?: number
          role?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          email?: string | null
          full_name?: string | null
          id?: string
          last_sign_in_at?: string | null
          reports_count?: number
          role?: string
          updated_at?: string
        }
        Relationships: []
      }
      push_tokens: {
        Row: {
          created_at: string
          device_id: string
          platform: string
          token: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          device_id: string
          platform: string
          token: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          device_id?: string
          platform?: string
          token?: string
          updated_at?: string
        }
        Relationships: []
      }
      quiz_answers: {
        Row: {
          answer_order: number
          answer_text: string
          created_at: string | null
          id: string
          is_correct: boolean | null
          question_id: string
        }
        Insert: {
          answer_order: number
          answer_text: string
          created_at?: string | null
          id?: string
          is_correct?: boolean | null
          question_id: string
        }
        Update: {
          answer_order?: number
          answer_text?: string
          created_at?: string | null
          id?: string
          is_correct?: boolean | null
          question_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "quiz_answers_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: false
            referencedRelation: "quiz_questions"
            referencedColumns: ["id"]
          },
        ]
      }
      quiz_categories: {
        Row: {
          color: string | null
          created_at: string | null
          description: string | null
          icon: string | null
          id: string
          name: string
          updated_at: string | null
        }
        Insert: {
          color?: string | null
          created_at?: string | null
          description?: string | null
          icon?: string | null
          id?: string
          name: string
          updated_at?: string | null
        }
        Update: {
          color?: string | null
          created_at?: string | null
          description?: string | null
          icon?: string | null
          id?: string
          name?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      quiz_questions: {
        Row: {
          created_at: string | null
          explanation: string | null
          id: string
          question_order: number
          question_text: string
          quiz_id: string
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          explanation?: string | null
          id?: string
          question_order: number
          question_text: string
          quiz_id: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          explanation?: string | null
          id?: string
          question_order?: number
          question_text?: string
          quiz_id?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "quiz_questions_quiz_id_fkey"
            columns: ["quiz_id"]
            isOneToOne: false
            referencedRelation: "quizzes"
            referencedColumns: ["id"]
          },
        ]
      }
      quiz_results: {
        Row: {
          completed_at: string | null
          correct_answers: number
          id: string
          quiz_id: string
          score: number
          total_questions: number
          user_id: string | null
        }
        Insert: {
          completed_at?: string | null
          correct_answers: number
          id?: string
          quiz_id: string
          score: number
          total_questions: number
          user_id?: string | null
        }
        Update: {
          completed_at?: string | null
          correct_answers?: number
          id?: string
          quiz_id?: string
          score?: number
          total_questions?: number
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "quiz_results_quiz_id_fkey"
            columns: ["quiz_id"]
            isOneToOne: false
            referencedRelation: "quizzes"
            referencedColumns: ["id"]
          },
        ]
      }
      quizzes: {
        Row: {
          category_id: string
          created_at: string | null
          description: string | null
          difficulty: string | null
          id: string
          questions_count: number | null
          title: string
          updated_at: string | null
        }
        Insert: {
          category_id: string
          created_at?: string | null
          description?: string | null
          difficulty?: string | null
          id?: string
          questions_count?: number | null
          title: string
          updated_at?: string | null
        }
        Update: {
          category_id?: string
          created_at?: string | null
          description?: string | null
          difficulty?: string | null
          id?: string
          questions_count?: number | null
          title?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "quizzes_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "quiz_categories"
            referencedColumns: ["id"]
          },
        ]
      }
      reported_scams: {
        Row: {
          details: string
          id: string
          reported_at: string
          scam_types: string[]
          score: number
          type: string
          value: string
        }
        Insert: {
          details?: string
          id: string
          reported_at?: string
          scam_types?: string[]
          score: number
          type: string
          value: string
        }
        Update: {
          details?: string
          id?: string
          reported_at?: string
          scam_types?: string[]
          score?: number
          type?: string
          value?: string
        }
        Relationships: []
      }
      reports: {
        Row: {
          amount: number | null
          contact_email: string | null
          content_hash: string | null
          created_at: string
          description: string
          expires_at: string
          id: number
          incident_date: string
          ip_address: string | null
          need_help: boolean
          receive_copy: boolean
          scam_type: string
          status: string
          user_agent: string | null
        }
        Insert: {
          amount?: number | null
          contact_email?: string | null
          content_hash?: string | null
          created_at?: string
          description: string
          expires_at?: string
          id?: never
          incident_date: string
          ip_address?: string | null
          need_help?: boolean
          receive_copy?: boolean
          scam_type: string
          status?: string
          user_agent?: string | null
        }
        Update: {
          amount?: number | null
          contact_email?: string | null
          content_hash?: string | null
          created_at?: string
          description?: string
          expires_at?: string
          id?: never
          incident_date?: string
          ip_address?: string | null
          need_help?: boolean
          receive_copy?: boolean
          scam_type?: string
          status?: string
          user_agent?: string | null
        }
        Relationships: []
      }
      scam_entity_reports: {
        Row: {
          first_seen: string
          id: string
          last_seen: string
          report_count: number
          report_ids: number[]
          type: string
          value: string
        }
        Insert: {
          first_seen?: string
          id?: string
          last_seen?: string
          report_count?: number
          report_ids?: number[]
          type: string
          value: string
        }
        Update: {
          first_seen?: string
          id?: string
          last_seen?: string
          report_count?: number
          report_ids?: number[]
          type?: string
          value?: string
        }
        Relationships: []
      }
      siret_misuse_alerts: {
        Row: {
          analysis_id: string
          claimed_name: string
          company_address: string | null
          company_name: string
          contact_search_note: string | null
          contact_searched_at: string | null
          contact_sources: string[] | null
          contacted: boolean
          created_at: string
          creation_date: string | null
          found_email: string | null
          found_phone: string | null
          id: string
          legal_form: string | null
          notes: string | null
          similarity: number
          siren: string
          siret: string | null
        }
        Insert: {
          analysis_id: string
          claimed_name: string
          company_address?: string | null
          company_name: string
          contact_search_note?: string | null
          contact_searched_at?: string | null
          contact_sources?: string[] | null
          contacted?: boolean
          created_at?: string
          creation_date?: string | null
          found_email?: string | null
          found_phone?: string | null
          id?: string
          legal_form?: string | null
          notes?: string | null
          similarity: number
          siren: string
          siret?: string | null
        }
        Update: {
          analysis_id?: string
          claimed_name?: string
          company_address?: string | null
          company_name?: string
          contact_search_note?: string | null
          contact_searched_at?: string | null
          contact_sources?: string[] | null
          contacted?: boolean
          created_at?: string
          creation_date?: string | null
          found_email?: string | null
          found_phone?: string | null
          id?: string
          legal_form?: string | null
          notes?: string | null
          similarity?: number
          siren?: string
          siret?: string | null
        }
        Relationships: []
      }
      system_settings: {
        Row: {
          description: string | null
          key: string
          updated_at: string
          value: string
        }
        Insert: {
          description?: string | null
          key: string
          updated_at?: string
          value: string
        }
        Update: {
          description?: string | null
          key?: string
          updated_at?: string
          value?: string
        }
        Relationships: []
      }
      temoignages: {
        Row: {
          age: number
          content: string
          created_at: string
          expires_at: string
          id: number
          incident_date: string
          ip_address: string | null
          prenom: string
          scam_type: string
          status: string
          user_agent: string | null
        }
        Insert: {
          age: number
          content: string
          created_at?: string
          expires_at?: string
          id?: never
          incident_date: string
          ip_address?: string | null
          prenom: string
          scam_type: string
          status?: string
          user_agent?: string | null
        }
        Update: {
          age?: number
          content?: string
          created_at?: string
          expires_at?: string
          id?: never
          incident_date?: string
          ip_address?: string | null
          prenom?: string
          scam_type?: string
          status?: string
          user_agent?: string | null
        }
        Relationships: []
      }
      workshop_registrations: {
        Row: {
          created_at: string
          id: string
          session_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          session_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          session_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "workshop_registrations_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "workshop_sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "workshop_registrations_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "workshop_sessions_with_seats"
            referencedColumns: ["id"]
          },
        ]
      }
      workshop_sessions: {
        Row: {
          ends_at: string
          id: string
          is_published: boolean
          location: string | null
          max_seats: number
          online: boolean
          price_cents: number | null
          price_label: string | null
          starts_at: string
          workshop_id: string
        }
        Insert: {
          ends_at: string
          id?: string
          is_published?: boolean
          location?: string | null
          max_seats?: number
          online?: boolean
          price_cents?: number | null
          price_label?: string | null
          starts_at: string
          workshop_id: string
        }
        Update: {
          ends_at?: string
          id?: string
          is_published?: boolean
          location?: string | null
          max_seats?: number
          online?: boolean
          price_cents?: number | null
          price_label?: string | null
          starts_at?: string
          workshop_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "workshop_sessions_workshop_id_fkey"
            columns: ["workshop_id"]
            isOneToOne: false
            referencedRelation: "workshops"
            referencedColumns: ["id"]
          },
        ]
      }
      workshops: {
        Row: {
          category: string | null
          created_at: string
          description: string | null
          id: string
          is_free: boolean
          level: string | null
          price_cents: number
          price_label: string | null
          title: string
        }
        Insert: {
          category?: string | null
          created_at?: string
          description?: string | null
          id?: string
          is_free?: boolean
          level?: string | null
          price_cents?: number
          price_label?: string | null
          title: string
        }
        Update: {
          category?: string | null
          created_at?: string
          description?: string | null
          id?: string
          is_free?: boolean
          level?: string | null
          price_cents?: number
          price_label?: string | null
          title?: string
        }
        Relationships: []
      }
    }
    Views: {
      workshop_sessions_with_seats: {
        Row: {
          ends_at: string | null
          id: string | null
          is_free: boolean | null
          is_published: boolean | null
          location: string | null
          max_seats: number | null
          online: boolean | null
          price_cents: number | null
          price_label: string | null
          seats_left: number | null
          starts_at: string | null
          workshop_category: string | null
          workshop_description: string | null
          workshop_level: string | null
          workshop_title: string | null
        }
        Relationships: []
      }
    }
    Functions: {
      clean_expired_abuse_logs: { Args: never; Returns: number }
      clean_expired_audit_logs: { Args: never; Returns: number }
      clean_expired_contacts: { Args: never; Returns: number }
      hash_ip: { Args: { ip_address: string }; Returns: string }
      increment_scam_entity_report: {
        Args: { p_report_id: number; p_type: string; p_value: string }
        Returns: number
      }
      is_admin: { Args: never; Returns: boolean }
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
