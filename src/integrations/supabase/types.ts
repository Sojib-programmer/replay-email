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
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      account_plans: {
        Row: {
          coupon_id: string | null
          created_at: string
          current_period_end: string | null
          payment_request_id: string | null
          plan: string
          source: string
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          coupon_id?: string | null
          created_at?: string
          current_period_end?: string | null
          payment_request_id?: string | null
          plan: string
          source: string
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          coupon_id?: string | null
          created_at?: string
          current_period_end?: string | null
          payment_request_id?: string | null
          plan?: string
          source?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "account_plans_coupon_fk"
            columns: ["coupon_id"]
            isOneToOne: false
            referencedRelation: "coupons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "account_plans_payment_request_id_fkey"
            columns: ["payment_request_id"]
            isOneToOne: false
            referencedRelation: "payment_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      api_keys: {
        Row: {
          created_at: string
          id: string
          key_hash: string
          key_prefix: string
          last_used_at: string | null
          name: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          key_hash: string
          key_prefix: string
          last_used_at?: string | null
          name: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          key_hash?: string
          key_prefix?: string
          last_used_at?: string | null
          name?: string
          user_id?: string
        }
        Relationships: []
      }
      auth_login_attempts: {
        Row: {
          created_at: string
          email_hash: string
          id: string
          ip_hash: string
          success: boolean
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email_hash: string
          id?: string
          ip_hash: string
          success: boolean
        }
        Update: {
          created_at?: string
          email_hash?: string
          id?: string
          ip_hash?: string
          success?: boolean
        }
        Relationships: []
      }
      coupon_redemptions: {
        Row: {
          coupon_id: string
          domain: string
          id: string
          redeemed_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          coupon_id: string
          domain: string
          id?: string
          redeemed_at?: string
          user_id: string
        }
        Update: {
          coupon_id?: string
          domain?: string
          id?: string
          redeemed_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "coupon_redemptions_coupon_id_fkey"
            columns: ["coupon_id"]
            isOneToOne: false
            referencedRelation: "coupons"
            referencedColumns: ["id"]
          },
        ]
      }
      coupons: {
        Row: {
          active: boolean
          code_hash: string
          created_at: string
          duration_days: number
          expires_at: string | null
          id: string
          max_redemptions: number | null
          percent_off: number
          plan: string
          redeemed_count: number
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          code_hash: string
          created_at?: string
          duration_days?: number
          expires_at?: string | null
          id?: string
          max_redemptions?: number | null
          percent_off: number
          plan: string
          redeemed_count?: number
        }
        Update: {
          active?: boolean
          code_hash?: string
          created_at?: string
          duration_days?: number
          expires_at?: string | null
          id?: string
          max_redemptions?: number | null
          percent_off?: number
          plan?: string
          redeemed_count?: number
        }
        Relationships: []
      }
      credit_grants: {
        Row: {
          created_at: string
          credits: number
          expires_at: string
          id: string
          pack: string
          payment_request_id: string | null
          remaining: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          credits: number
          expires_at: string
          id?: string
          pack: string
          payment_request_id?: string | null
          remaining: number
          user_id: string
        }
        Update: {
          created_at?: string
          credits?: number
          expires_at?: string
          id?: string
          pack?: string
          payment_request_id?: string | null
          remaining?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "credit_grants_payment_request_id_fkey"
            columns: ["payment_request_id"]
            isOneToOne: true
            referencedRelation: "payment_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      domains: {
        Row: {
          created_at: string
          id: string
          name: string
          status: string
          user_id: string
          verification_token: string
          verified_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
          status?: string
          user_id: string
          verification_token: string
          verified_at?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          status?: string
          user_id?: string
          verification_token?: string
          verified_at?: string | null
        }
        Relationships: []
      }
      emails: {
        Row: {
          api_key_id: string | null
          bcc_addresses: string[]
          cc_addresses: string[]
          created_at: string
          delivery_attempts: number
          error: string | null
          from_address: string
          html: string | null
          id: string
          idempotency_key: string | null
          next_attempt_at: string | null
          provider_id: string | null
          recipient_count: number
          reputation_event: string | null
          status: string
          subject: string
          text_body: string | null
          to_addresses: string[]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          api_key_id?: string | null
          bcc_addresses?: string[]
          cc_addresses?: string[]
          created_at?: string
          delivery_attempts?: number
          error?: string | null
          from_address: string
          html?: string | null
          id?: string
          idempotency_key?: string | null
          next_attempt_at?: string | null
          provider_id?: string | null
          recipient_count?: number
          reputation_event?: string | null
          status?: string
          subject: string
          text_body?: string | null
          to_addresses: string[]
          user_id: string
        }
        Update: {
          api_key_id?: string | null
          bcc_addresses?: string[]
          cc_addresses?: string[]
          created_at?: string
          delivery_attempts?: number
          error?: string | null
          from_address?: string
          html?: string | null
          id?: string
          idempotency_key?: string | null
          next_attempt_at?: string | null
          provider_id?: string | null
          recipient_count?: number
          reputation_event?: string | null
          status?: string
          subject?: string
          text_body?: string | null
          to_addresses?: string[]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "emails_api_key_id_fkey"
            columns: ["api_key_id"]
            isOneToOne: false
            referencedRelation: "api_keys"
            referencedColumns: ["id"]
          },
        ]
      }
      mailbox_drafts: {
        Row: {
          body: string
          created_at: string
          from_domain: string | null
          from_local: string
          id: string
          in_reply_to: string | null
          subject: string
          to_address: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body?: string
          created_at?: string
          from_domain?: string | null
          from_local?: string
          id?: string
          in_reply_to?: string | null
          subject?: string
          to_address?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          body?: string
          created_at?: string
          from_domain?: string | null
          from_local?: string
          id?: string
          in_reply_to?: string | null
          subject?: string
          to_address?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      mailbox_messages: {
        Row: {
          attachments_meta: NonNullable<Json>
          auth_verdicts: Json | null
          body_html: string | null
          body_text: string
          cc_addresses: string[]
          created_at: string
          folder: string
          from_address: string
          id: string
          in_reply_to: string | null
          is_read: boolean
          is_starred: boolean
          message_id: string | null
          snippet: string
          spam_verdict: string | null
          subject: string
          thread_key: string
          to_addresses: string[]
          user_id: string
          virus_verdict: string | null
        }
        ComputedFields: never
        Insert: {
          attachments_meta?: NonNullable<Json>
          auth_verdicts?: Json | null
          body_html?: string | null
          body_text?: string
          cc_addresses?: string[]
          created_at?: string
          folder?: string
          from_address: string
          id?: string
          in_reply_to?: string | null
          is_read?: boolean
          is_starred?: boolean
          message_id?: string | null
          snippet?: string
          spam_verdict?: string | null
          subject?: string
          thread_key: string
          to_addresses?: string[]
          user_id: string
          virus_verdict?: string | null
        }
        Update: {
          attachments_meta?: NonNullable<Json>
          auth_verdicts?: Json | null
          body_html?: string | null
          body_text?: string
          cc_addresses?: string[]
          created_at?: string
          folder?: string
          from_address?: string
          id?: string
          in_reply_to?: string | null
          is_read?: boolean
          is_starred?: boolean
          message_id?: string | null
          snippet?: string
          spam_verdict?: string | null
          subject?: string
          thread_key?: string
          to_addresses?: string[]
          user_id?: string
          virus_verdict?: string | null
        }
        Relationships: []
      }
      mailbox_threads: {
        Row: {
          id: string
          last_at: string
          subject: string
          thread_key: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          last_at?: string
          subject?: string
          thread_key: string
          user_id: string
        }
        Update: {
          id?: string
          last_at?: string
          subject?: string
          thread_key?: string
          user_id?: string
        }
        Relationships: []
      }
      mcp_oauth_clients: {
        Row: {
          client_id: string
          client_name: string
          client_secret_hash: string | null
          created_at: string
          grant_types: string[]
          redirect_uris: string[]
          registration_ip_hash: string | null
          token_endpoint_auth_method: string
        }
        ComputedFields: never
        Insert: {
          client_id: string
          client_name?: string
          client_secret_hash?: string | null
          created_at?: string
          grant_types?: string[]
          redirect_uris: string[]
          registration_ip_hash?: string | null
          token_endpoint_auth_method?: string
        }
        Update: {
          client_id?: string
          client_name?: string
          client_secret_hash?: string | null
          created_at?: string
          grant_types?: string[]
          redirect_uris?: string[]
          registration_ip_hash?: string | null
          token_endpoint_auth_method?: string
        }
        Relationships: []
      }
      mcp_oauth_codes: {
        Row: {
          client_id: string
          code_challenge: string
          code_hash: string
          created_at: string
          expires_at: string
          redirect_uri: string
          resource: string
          scopes: string[]
          used_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          client_id: string
          code_challenge: string
          code_hash: string
          created_at?: string
          expires_at: string
          redirect_uri: string
          resource: string
          scopes?: string[]
          used_at?: string | null
          user_id: string
        }
        Update: {
          client_id?: string
          code_challenge?: string
          code_hash?: string
          created_at?: string
          expires_at?: string
          redirect_uri?: string
          resource?: string
          scopes?: string[]
          used_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "mcp_oauth_codes_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "mcp_oauth_clients"
            referencedColumns: ["client_id"]
          },
        ]
      }
      mcp_oauth_tokens: {
        Row: {
          client_id: string
          created_at: string
          expires_at: string
          family_id: string
          kind: string
          last_used_at: string | null
          resource: string
          revoked_at: string | null
          scopes: string[]
          token_hash: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          client_id: string
          created_at?: string
          expires_at: string
          family_id: string
          kind: string
          last_used_at?: string | null
          resource: string
          revoked_at?: string | null
          scopes?: string[]
          token_hash: string
          user_id: string
        }
        Update: {
          client_id?: string
          created_at?: string
          expires_at?: string
          family_id?: string
          kind?: string
          last_used_at?: string | null
          resource?: string
          revoked_at?: string | null
          scopes?: string[]
          token_hash?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "mcp_oauth_tokens_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "mcp_oauth_clients"
            referencedColumns: ["client_id"]
          },
        ]
      }
      payment_requests: {
        Row: {
          amount: number
          created_at: string
          currency: string
          id: string
          plan: string
          proof_note: string | null
          provider_event_id: string | null
          rail: string
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          currency: string
          id?: string
          plan: string
          proof_note?: string | null
          provider_event_id?: string | null
          rail: string
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          currency?: string
          id?: string
          plan?: string
          proof_note?: string | null
          provider_event_id?: string | null
          rail?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      suppressions: {
        Row: {
          address: string
          created_at: string
          detail: string | null
          email_id: string | null
          id: string
          reason: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          address: string
          created_at?: string
          detail?: string | null
          email_id?: string | null
          id?: string
          reason: string
          user_id: string
        }
        Update: {
          address?: string
          created_at?: string
          detail?: string | null
          email_id?: string | null
          id?: string
          reason?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "suppressions_email_id_fkey"
            columns: ["email_id"]
            isOneToOne: false
            referencedRelation: "emails"
            referencedColumns: ["id"]
          },
        ]
      }
      webhook_challenges: {
        Row: {
          code_hash: string
          created_at: string
          id: string
          user_id: string
          webhook_id: string
        }
        ComputedFields: never
        Insert: {
          code_hash: string
          created_at?: string
          id?: string
          user_id: string
          webhook_id: string
        }
        Update: {
          code_hash?: string
          created_at?: string
          id?: string
          user_id?: string
          webhook_id?: string
        }
        Relationships: []
      }
      webhook_deliveries: {
        Row: {
          attempt: number
          created_at: string
          event_id: string
          event_type: string
          id: string
          latency_ms: number | null
          next_attempt_at: string | null
          outcome: string
          payload: string | null
          status_code: number
          user_id: string
          webhook_id: string
        }
        ComputedFields: never
        Insert: {
          attempt: number
          created_at?: string
          event_id: string
          event_type: string
          id?: string
          latency_ms?: number | null
          next_attempt_at?: string | null
          outcome: string
          payload?: string | null
          status_code: number
          user_id: string
          webhook_id: string
        }
        Update: {
          attempt?: number
          created_at?: string
          event_id?: string
          event_type?: string
          id?: string
          latency_ms?: number | null
          next_attempt_at?: string | null
          outcome?: string
          payload?: string | null
          status_code?: number
          user_id?: string
          webhook_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "webhook_deliveries_webhook_id_fkey"
            columns: ["webhook_id"]
            isOneToOne: false
            referencedRelation: "webhooks"
            referencedColumns: ["id"]
          },
        ]
      }
      webhooks: {
        Row: {
          consecutive_dead: number
          created_at: string
          disabled_at: string | null
          events: string[]
          id: string
          last_delivery_at: string | null
          last_delivery_status: number | null
          secret: string
          url: string
          user_id: string
          verified_at: string | null
        }
        ComputedFields: never
        Insert: {
          consecutive_dead?: number
          created_at?: string
          disabled_at?: string | null
          events?: string[]
          id?: string
          last_delivery_at?: string | null
          last_delivery_status?: number | null
          secret: string
          url: string
          user_id: string
          verified_at?: string | null
        }
        Update: {
          consecutive_dead?: number
          created_at?: string
          disabled_at?: string | null
          events?: string[]
          id?: string
          last_delivery_at?: string | null
          last_delivery_status?: number | null
          secret?: string
          url?: string
          user_id?: string
          verified_at?: string | null
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      replay_activate_payment: {
        Args: {
          p_base_plan: string
          p_credits: number
          p_event_id: string
          p_period_end: string
          p_request: string
        }
        Returns: string
      }
      replay_bare_address: { Args: { p: string }; Returns: string }
      replay_claim_send: {
        Args: {
          p_api_key: string
          p_bcc: string[]
          p_cc: string[]
          p_from: string
          p_html: string
          p_idempotency_key: string
          p_quota: number
          p_quota_end: string
          p_quota_start: string
          p_rate_max: number
          p_recipient_count: number
          p_subject: string
          p_text: string
          p_to: string[]
          p_user: string
        }
        Returns: Json
      }
      replay_claim_send_capped: {
        Args: {
          p_api_key: string
          p_bcc: string[]
          p_cc: string[]
          p_from: string
          p_html: string
          p_idempotency_key: string
          p_outside_cap: number
          p_own_domains: string[]
          p_own_email: string
          p_quota: number
          p_quota_end: string
          p_quota_start: string
          p_rate_max: number
          p_recipient_count: number
          p_subject: string
          p_text: string
          p_to: string[]
          p_user: string
        }
        Returns: Json
      }
      replay_claim_webhook_challenge: {
        Args: {
          p_code_hash: string
          p_max: number
          p_user: string
          p_webhook: string
        }
        Returns: boolean
      }
      replay_redeem_coupon: {
        Args: { p_coupon: string; p_domain: string; p_user: string }
        Returns: string
      }
      replay_reverse_payment: { Args: { p_request: string }; Returns: string }
      replay_sending_health: { Args: { p_user: string }; Returns: Json }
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
    Enums: {},
  },
} as const
