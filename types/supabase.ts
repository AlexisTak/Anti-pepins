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
      chat_messages: {
        Row: {
          deleted_at: string | null
          deleted_by: string | null
          edit_count: number | null
          edited_at: string | null
          edited_by: string | null
          id: string
          sender: string
          session_id: string
          text: string
          timestamp: string
        }
        Insert: {
          deleted_at?: string | null
          deleted_by?: string | null
          edit_count?: number | null
          edited_at?: string | null
          edited_by?: string | null
          id?: string
          sender: string
          session_id: string
          text: string
          timestamp?: string
        }
        Update: {
          deleted_at?: string | null
          deleted_by?: string | null
          edit_count?: number | null
          edited_at?: string | null
          edited_by?: string | null
          id?: string
          sender?: string
          session_id?: string
          text?: string
          timestamp?: string
        }
        Relationships: []
      }
      chat_sessions: {
        Row: {
          created_at: string
          expires_at: string
          last_activity_at: string
          session_id: string
          session_secret: string
        }
        Insert: {
          created_at?: string
          expires_at?: string
          last_activity_at?: string
          session_id: string
          session_secret: string
        }
        Update: {
          created_at?: string
          expires_at?: string
          last_activity_at?: string
          session_id?: string
          session_secret?: string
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
      volunteer_applications: {
        Row: {
          availability: string
          created_at: string | null
          email: string
          experience: string | null
          first_name: string
          id: string
          ip_address: unknown
          last_name: string
          motivation: string
          phone: string
          reviewed: boolean | null
          status: string | null
          user_agent: string | null
        }
        Insert: {
          availability: string
          created_at?: string | null
          email: string
          experience?: string | null
          first_name: string
          id?: string
          ip_address?: unknown
          last_name: string
          motivation: string
          phone: string
          reviewed?: boolean | null
          status?: string | null
          user_agent?: string | null
        }
        Update: {
          availability?: string
          created_at?: string | null
          email?: string
          experience?: string | null
          first_name?: string
          id?: string
          ip_address?: unknown
          last_name?: string
          motivation?: string
          phone?: string
          reviewed?: boolean | null
          status?: string | null
          user_agent?: string | null
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      clean_expired_abuse_logs: { Args: never; Returns: number }
      clean_expired_audit_logs: { Args: never; Returns: number }
      clean_expired_contacts: { Args: never; Returns: number }
      hash_ip: { Args: { ip_address: string }; Returns: string }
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
