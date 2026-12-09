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
      agents: {
        Row: {
          created_at: string
          creator: string
          description: string
          estimated_human_hours_per_run: number
          id: string
          name: string
        }
        Insert: {
          created_at: string
          creator: string
          description: string
          estimated_human_hours_per_run?: number
          id: string
          name: string
        }
        Update: {
          created_at?: string
          creator?: string
          description?: string
          estimated_human_hours_per_run?: number
          id?: string
          name?: string
        }
        Relationships: []
      }
      ai_sessions: {
        Row: {
          agent_id: string | null
          ai_cost_zar: number
          ai_duration_minutes: number
          ai_input_tokens: number
          ai_output_tokens: number
          clickup_task_id: string | null
          concurrent_sessions: number
          created_at: string
          engagement_type: string
          human_minutes: number
          id: string
          jsonl_id: string | null
          logged_by: string
          project_slug: string | null
          session_date: string
        }
        Insert: {
          agent_id?: string | null
          ai_cost_zar?: number
          ai_duration_minutes?: number
          ai_input_tokens?: number
          ai_output_tokens?: number
          clickup_task_id?: string | null
          concurrent_sessions?: number
          created_at?: string
          engagement_type?: string
          human_minutes?: number
          id?: string
          jsonl_id?: string | null
          logged_by: string
          project_slug?: string | null
          session_date: string
        }
        Update: {
          agent_id?: string | null
          ai_cost_zar?: number
          ai_duration_minutes?: number
          ai_input_tokens?: number
          ai_output_tokens?: number
          clickup_task_id?: string | null
          concurrent_sessions?: number
          created_at?: string
          engagement_type?: string
          human_minutes?: number
          id?: string
          jsonl_id?: string | null
          logged_by?: string
          project_slug?: string | null
          session_date?: string
        }
        Relationships: [
          {
            foreignKeyName: "ai_sessions_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "agents"
            referencedColumns: ["id"]
          },
        ]
      }
      baseline_lists: {
        Row: {
          archived_at: string | null
          created_at: string
          description: string | null
          display_order: number
          group_id: string
          id: string
          label: string
          updated_at: string
        }
        Insert: {
          archived_at?: string | null
          created_at?: string
          description?: string | null
          display_order?: number
          group_id: string
          id?: string
          label: string
          updated_at?: string
        }
        Update: {
          archived_at?: string | null
          created_at?: string
          description?: string | null
          display_order?: number
          group_id?: string
          id?: string
          label?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "baseline_lists_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "task_groups"
            referencedColumns: ["id"]
          },
        ]
      }
      baseline_tasks: {
        Row: {
          archived_at: string | null
          baseline_list_id: string
          created_at: string
          description: string | null
          display_order: number
          id: string
          name: string
          updated_at: string
        }
        Insert: {
          archived_at?: string | null
          baseline_list_id: string
          created_at?: string
          description?: string | null
          display_order?: number
          id?: string
          name: string
          updated_at?: string
        }
        Update: {
          archived_at?: string | null
          baseline_list_id?: string
          created_at?: string
          description?: string | null
          display_order?: number
          id?: string
          name?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "baseline_tasks_baseline_list_id_fkey"
            columns: ["baseline_list_id"]
            isOneToOne: false
            referencedRelation: "baseline_lists"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "baseline_tasks_baseline_list_id_fkey"
            columns: ["baseline_list_id"]
            isOneToOne: false
            referencedRelation: "v_foundations_coverage"
            referencedColumns: ["baseline_list_id"]
          },
        ]
      }
      brief_extensions: {
        Row: {
          applied: boolean
          billable: boolean
          brief_id: string
          client_approval_status: string
          created_at: string
          created_by: string | null
          id: string
          new_due_date: string | null
          new_points: number | null
          prev_due_date: string | null
          prev_points: number | null
          reason: string
        }
        Insert: {
          applied?: boolean
          billable?: boolean
          brief_id: string
          client_approval_status?: string
          created_at?: string
          created_by?: string | null
          id?: string
          new_due_date?: string | null
          new_points?: number | null
          prev_due_date?: string | null
          prev_points?: number | null
          reason: string
        }
        Update: {
          applied?: boolean
          billable?: boolean
          brief_id?: string
          client_approval_status?: string
          created_at?: string
          created_by?: string | null
          id?: string
          new_due_date?: string | null
          new_points?: number | null
          prev_due_date?: string | null
          prev_points?: number | null
          reason?: string
        }
        Relationships: [
          {
            foreignKeyName: "brief_extensions_brief_id_fkey"
            columns: ["brief_id"]
            isOneToOne: false
            referencedRelation: "briefs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "brief_extensions_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "team_members"
            referencedColumns: ["id"]
          },
        ]
      }
      brief_feedback: {
        Row: {
          applied_at: string | null
          applied_note: string | null
          author_id: string | null
          body: string
          brief_id: string
          created_at: string
          id: string
          section_key: string
          status: string
          target: string
          updated_at: string
        }
        Insert: {
          applied_at?: string | null
          applied_note?: string | null
          author_id?: string | null
          body: string
          brief_id: string
          created_at?: string
          id?: string
          section_key: string
          status?: string
          target?: string
          updated_at?: string
        }
        Update: {
          applied_at?: string | null
          applied_note?: string | null
          author_id?: string | null
          body?: string
          brief_id?: string
          created_at?: string
          id?: string
          section_key?: string
          status?: string
          target?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "brief_feedback_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "team_members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "brief_feedback_brief_id_fkey"
            columns: ["brief_id"]
            isOneToOne: false
            referencedRelation: "briefs"
            referencedColumns: ["id"]
          },
        ]
      }
      brief_intelligence: {
        Row: {
          am_notes: string | null
          am_reviewed_at: string | null
          am_reviewed_by: string | null
          am_status: string
          assumed_exclusions: Json | null
          audit_trail: Json
          brief_id: string
          business_objective: string | null
          client_context_snap: Json | null
          confidence_level: string | null
          created_at: string
          estimated_price_cents: number | null
          id: string
          inferred_deadline: string | null
          inferred_start_date: string | null
          open_questions: Json | null
          pipeline_version: string | null
          priority_tier: string | null
          requirements: Json | null
          services_snapshot: Json | null
          suggested_services: Json | null
          summary: string | null
          total_ai_hours: number | null
          total_human_hours_high: number | null
          total_human_hours_low: number | null
          total_human_hours_mid: number | null
          updated_at: string
          work_breakdown: Json | null
        }
        Insert: {
          am_notes?: string | null
          am_reviewed_at?: string | null
          am_reviewed_by?: string | null
          am_status?: string
          assumed_exclusions?: Json | null
          audit_trail?: Json
          brief_id: string
          business_objective?: string | null
          client_context_snap?: Json | null
          confidence_level?: string | null
          created_at?: string
          estimated_price_cents?: number | null
          id?: string
          inferred_deadline?: string | null
          inferred_start_date?: string | null
          open_questions?: Json | null
          pipeline_version?: string | null
          priority_tier?: string | null
          requirements?: Json | null
          services_snapshot?: Json | null
          suggested_services?: Json | null
          summary?: string | null
          total_ai_hours?: number | null
          total_human_hours_high?: number | null
          total_human_hours_low?: number | null
          total_human_hours_mid?: number | null
          updated_at?: string
          work_breakdown?: Json | null
        }
        Update: {
          am_notes?: string | null
          am_reviewed_at?: string | null
          am_reviewed_by?: string | null
          am_status?: string
          assumed_exclusions?: Json | null
          audit_trail?: Json
          brief_id?: string
          business_objective?: string | null
          client_context_snap?: Json | null
          confidence_level?: string | null
          created_at?: string
          estimated_price_cents?: number | null
          id?: string
          inferred_deadline?: string | null
          inferred_start_date?: string | null
          open_questions?: Json | null
          pipeline_version?: string | null
          priority_tier?: string | null
          requirements?: Json | null
          services_snapshot?: Json | null
          suggested_services?: Json | null
          summary?: string | null
          total_ai_hours?: number | null
          total_human_hours_high?: number | null
          total_human_hours_low?: number | null
          total_human_hours_mid?: number | null
          updated_at?: string
          work_breakdown?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "brief_intelligence_am_reviewed_by_fkey"
            columns: ["am_reviewed_by"]
            isOneToOne: false
            referencedRelation: "team_members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "brief_intelligence_brief_id_fkey"
            columns: ["brief_id"]
            isOneToOne: true
            referencedRelation: "briefs"
            referencedColumns: ["id"]
          },
        ]
      }
      brief_messages: {
        Row: {
          attachments: Json
          body_html: string | null
          body_text: string | null
          brief_id: string
          cc_emails: string[]
          created_at: string
          direction: string
          from_email: string | null
          from_name: string | null
          gmail_message_id: string
          id: string
          relayed_by: string | null
          sent_at: string
          subject: string | null
          to_emails: string[]
        }
        Insert: {
          attachments?: Json
          body_html?: string | null
          body_text?: string | null
          brief_id: string
          cc_emails?: string[]
          created_at?: string
          direction: string
          from_email?: string | null
          from_name?: string | null
          gmail_message_id: string
          id?: string
          relayed_by?: string | null
          sent_at: string
          subject?: string | null
          to_emails?: string[]
        }
        Update: {
          attachments?: Json
          body_html?: string | null
          body_text?: string | null
          brief_id?: string
          cc_emails?: string[]
          created_at?: string
          direction?: string
          from_email?: string | null
          from_name?: string | null
          gmail_message_id?: string
          id?: string
          relayed_by?: string | null
          sent_at?: string
          subject?: string | null
          to_emails?: string[]
        }
        Relationships: [
          {
            foreignKeyName: "brief_messages_brief_id_fkey"
            columns: ["brief_id"]
            isOneToOne: false
            referencedRelation: "briefs"
            referencedColumns: ["id"]
          },
        ]
      }
      brief_task_sow_placements: {
        Row: {
          ai_confidence: number | null
          ai_match_quote: string | null
          approved_at: string | null
          approved_by: string | null
          brief_id: string
          client_reason: string | null
          created_at: string
          disposition: string | null
          estimated_cents: number | null
          excluded: boolean
          grounding_quote: string | null
          id: string
          is_assumed: boolean
          is_inside: boolean
          item_description: string | null
          item_name: string | null
          needs_review: boolean | null
          override_reason: string | null
          quantity: number | null
          service_area_id: string | null
          sow_slug: string | null
          suggested_service_id: string | null
          task_ref: string
          updated_at: string
        }
        Insert: {
          ai_confidence?: number | null
          ai_match_quote?: string | null
          approved_at?: string | null
          approved_by?: string | null
          brief_id: string
          client_reason?: string | null
          created_at?: string
          disposition?: string | null
          estimated_cents?: number | null
          excluded?: boolean
          grounding_quote?: string | null
          id?: string
          is_assumed?: boolean
          is_inside: boolean
          item_description?: string | null
          item_name?: string | null
          needs_review?: boolean | null
          override_reason?: string | null
          quantity?: number | null
          service_area_id?: string | null
          sow_slug?: string | null
          suggested_service_id?: string | null
          task_ref: string
          updated_at?: string
        }
        Update: {
          ai_confidence?: number | null
          ai_match_quote?: string | null
          approved_at?: string | null
          approved_by?: string | null
          brief_id?: string
          client_reason?: string | null
          created_at?: string
          disposition?: string | null
          estimated_cents?: number | null
          excluded?: boolean
          grounding_quote?: string | null
          id?: string
          is_assumed?: boolean
          is_inside?: boolean
          item_description?: string | null
          item_name?: string | null
          needs_review?: boolean | null
          override_reason?: string | null
          quantity?: number | null
          service_area_id?: string | null
          sow_slug?: string | null
          suggested_service_id?: string | null
          task_ref?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "brief_task_sow_placements_approved_by_fkey"
            columns: ["approved_by"]
            isOneToOne: false
            referencedRelation: "team_members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "brief_task_sow_placements_brief_id_fkey"
            columns: ["brief_id"]
            isOneToOne: false
            referencedRelation: "briefs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "brief_task_sow_placements_service_area_id_fkey"
            columns: ["service_area_id"]
            isOneToOne: false
            referencedRelation: "sow_service_areas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "brief_task_sow_placements_sow_slug_fkey"
            columns: ["sow_slug"]
            isOneToOne: false
            referencedRelation: "master_sows"
            referencedColumns: ["slug"]
          },
          {
            foreignKeyName: "brief_task_sow_placements_suggested_service_id_fkey"
            columns: ["suggested_service_id"]
            isOneToOne: false
            referencedRelation: "service_totals"
            referencedColumns: ["service_id"]
          },
          {
            foreignKeyName: "brief_task_sow_placements_suggested_service_id_fkey"
            columns: ["suggested_service_id"]
            isOneToOne: false
            referencedRelation: "services"
            referencedColumns: ["id"]
          },
        ]
      }
      briefs: {
        Row: {
          actual_hours: number | null
          actual_points: number | null
          assignee_id: string | null
          billing_type: string
          clickup_points: number | null
          clickup_status_synced_at: string | null
          clickup_task_id: string | null
          clickup_task_status: string | null
          clickup_task_url: string | null
          client_delay_manual: boolean
          client_id: string | null
          client_wait_ms: number | null
          closed_late: boolean | null
          completed_at: string | null
          created_at: string
          draft_reply: string | null
          gmail_thread_id: string | null
          gmail_thread_id_unique: string | null
          id: string
          intent_type: string | null
          internal_wait_ms: number | null
          invoiced_at: string | null
          invoiced_by: string | null
          last_message_at: string | null
          message_count: number
          original_due_date: string | null
          original_points: number | null
          over_budget: boolean | null
          parent_project_id: string | null
          quick_task_suggestion: Json | null
          raw_attachments: Json | null
          raw_body: string
          raw_subject: string | null
          received_at: string
          rejection_reason: string | null
          scope_confirmed_at: string | null
          scope_confirmed_by: string | null
          sender_email: string | null
          source: Database["public"]["Enums"]["brief_source"]
          status: Database["public"]["Enums"]["brief_status"]
          triaged_at: string | null
          triaged_by: string | null
          updated_at: string
        }
        Insert: {
          actual_hours?: number | null
          actual_points?: number | null
          assignee_id?: string | null
          billing_type?: string
          clickup_status_synced_at?: string | null
          clickup_task_id?: string | null
          clickup_task_status?: string | null
          clickup_task_url?: string | null
          client_delay_manual?: boolean
          client_id?: string | null
          client_wait_ms?: number | null
          closed_late?: boolean | null
          completed_at?: string | null
          created_at?: string
          draft_reply?: string | null
          gmail_thread_id?: string | null
          gmail_thread_id_unique?: string | null
          id?: string
          intent_type?: string | null
          internal_wait_ms?: number | null
          invoiced_at?: string | null
          invoiced_by?: string | null
          last_message_at?: string | null
          message_count?: number
          original_due_date?: string | null
          original_points?: number | null
          over_budget?: boolean | null
          parent_project_id?: string | null
          quick_task_suggestion?: Json | null
          raw_attachments?: Json | null
          raw_body: string
          raw_subject?: string | null
          received_at?: string
          rejection_reason?: string | null
          scope_confirmed_at?: string | null
          scope_confirmed_by?: string | null
          sender_email?: string | null
          source: Database["public"]["Enums"]["brief_source"]
          status?: Database["public"]["Enums"]["brief_status"]
          triaged_at?: string | null
          triaged_by?: string | null
          updated_at?: string
        }
        Update: {
          actual_hours?: number | null
          actual_points?: number | null
          assignee_id?: string | null
          billing_type?: string
          clickup_status_synced_at?: string | null
          clickup_task_id?: string | null
          clickup_task_status?: string | null
          clickup_task_url?: string | null
          client_delay_manual?: boolean
          client_id?: string | null
          client_wait_ms?: number | null
          closed_late?: boolean | null
          completed_at?: string | null
          created_at?: string
          draft_reply?: string | null
          gmail_thread_id?: string | null
          gmail_thread_id_unique?: string | null
          id?: string
          intent_type?: string | null
          internal_wait_ms?: number | null
          invoiced_at?: string | null
          invoiced_by?: string | null
          last_message_at?: string | null
          message_count?: number
          original_due_date?: string | null
          original_points?: number | null
          over_budget?: boolean | null
          parent_project_id?: string | null
          quick_task_suggestion?: Json | null
          raw_attachments?: Json | null
          raw_body?: string
          raw_subject?: string | null
          received_at?: string
          rejection_reason?: string | null
          scope_confirmed_at?: string | null
          scope_confirmed_by?: string | null
          sender_email?: string | null
          source?: Database["public"]["Enums"]["brief_source"]
          status?: Database["public"]["Enums"]["brief_status"]
          triaged_at?: string | null
          triaged_by?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "briefs_assignee_id_fkey"
            columns: ["assignee_id"]
            isOneToOne: false
            referencedRelation: "team_members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "briefs_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "briefs_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "v_foundations_coverage"
            referencedColumns: ["client_id"]
          },
          {
            foreignKeyName: "briefs_invoiced_by_fkey"
            columns: ["invoiced_by"]
            isOneToOne: false
            referencedRelation: "team_members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "briefs_parent_project_id_fkey"
            columns: ["parent_project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "briefs_scope_confirmed_by_fkey"
            columns: ["scope_confirmed_by"]
            isOneToOne: false
            referencedRelation: "team_members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "briefs_triaged_by_fkey"
            columns: ["triaged_by"]
            isOneToOne: false
            referencedRelation: "team_members"
            referencedColumns: ["id"]
          },
        ]
      }
      change_estimate_line_items: {
        Row: {
          change_estimate_id: string
          description: string
          detail: string | null
          id: string
          line_kind: string
          qty: number
          service_id: string | null
          sort_order: number
          target_task_id: string | null
          unit_points: number
          unit_value_cents: number
        }
        Insert: {
          change_estimate_id: string
          description: string
          detail?: string | null
          id?: string
          line_kind: string
          qty?: number
          service_id?: string | null
          sort_order?: number
          target_task_id?: string | null
          unit_points: number
          unit_value_cents: number
        }
        Update: {
          change_estimate_id?: string
          description?: string
          detail?: string | null
          id?: string
          line_kind?: string
          qty?: number
          service_id?: string | null
          sort_order?: number
          target_task_id?: string | null
          unit_points?: number
          unit_value_cents?: number
        }
        Relationships: [
          {
            foreignKeyName: "change_estimate_line_items_change_estimate_id_fkey"
            columns: ["change_estimate_id"]
            isOneToOne: false
            referencedRelation: "change_estimates"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "change_estimate_line_items_service_id_fkey"
            columns: ["service_id"]
            isOneToOne: false
            referencedRelation: "service_totals"
            referencedColumns: ["service_id"]
          },
          {
            foreignKeyName: "change_estimate_line_items_service_id_fkey"
            columns: ["service_id"]
            isOneToOne: false
            referencedRelation: "services"
            referencedColumns: ["id"]
          },
        ]
      }
      change_estimates: {
        Row: {
          approval_note: string | null
          approved_at: string | null
          approver_email: string | null
          brief_id: string | null
          client_id: string
          created_at: string
          created_by: string | null
          delta_points: number
          delta_value_cents: number
          external_approval_id: string | null
          id: string
          outbound_email_id: string | null
          pdf_url: string | null
          project_id: string | null
          reason: string | null
          rejected_at: string | null
          rejected_reason: string | null
          source: string
          status: string
          summary: string | null
          updated_at: string
        }
        Insert: {
          approval_note?: string | null
          approved_at?: string | null
          approver_email?: string | null
          brief_id?: string | null
          client_id: string
          created_at?: string
          created_by?: string | null
          delta_points?: number
          delta_value_cents?: number
          external_approval_id?: string | null
          id?: string
          outbound_email_id?: string | null
          pdf_url?: string | null
          project_id?: string | null
          reason?: string | null
          rejected_at?: string | null
          rejected_reason?: string | null
          source: string
          status?: string
          summary?: string | null
          updated_at?: string
        }
        Update: {
          approval_note?: string | null
          approved_at?: string | null
          approver_email?: string | null
          brief_id?: string | null
          client_id?: string
          created_at?: string
          created_by?: string | null
          delta_points?: number
          delta_value_cents?: number
          external_approval_id?: string | null
          id?: string
          outbound_email_id?: string | null
          pdf_url?: string | null
          project_id?: string | null
          reason?: string | null
          rejected_at?: string | null
          rejected_reason?: string | null
          source?: string
          status?: string
          summary?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "change_estimates_brief_id_fkey"
            columns: ["brief_id"]
            isOneToOne: false
            referencedRelation: "briefs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "change_estimates_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "change_estimates_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "v_foundations_coverage"
            referencedColumns: ["client_id"]
          },
          {
            foreignKeyName: "change_estimates_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "team_members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "change_estimates_outbound_email_id_fkey"
            columns: ["outbound_email_id"]
            isOneToOne: false
            referencedRelation: "outbound_emails"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "change_estimates_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      clause_schema: {
        Row: {
          key: string
          label: string
          merge_strategy: string
          section: string
          sort_order: number
          value_type: string
        }
        Insert: {
          key: string
          label: string
          merge_strategy?: string
          section: string
          sort_order?: number
          value_type: string
        }
        Update: {
          key?: string
          label?: string
          merge_strategy?: string
          section?: string
          sort_order?: number
          value_type?: string
        }
        Relationships: []
      }
      clause_values: {
        Row: {
          clause_key: string
          id: string
          level_id: string
          scope_id: string | null
          updated_at: string
          value_bool: boolean | null
          value_number: number | null
          value_text: string | null
        }
        Insert: {
          clause_key: string
          id?: string
          level_id: string
          scope_id?: string | null
          updated_at?: string
          value_bool?: boolean | null
          value_number?: number | null
          value_text?: string | null
        }
        Update: {
          clause_key?: string
          id?: string
          level_id?: string
          scope_id?: string | null
          updated_at?: string
          value_bool?: boolean | null
          value_number?: number | null
          value_text?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "clause_values_clause_key_fkey"
            columns: ["clause_key"]
            isOneToOne: false
            referencedRelation: "clause_schema"
            referencedColumns: ["key"]
          },
          {
            foreignKeyName: "clause_values_level_id_fkey"
            columns: ["level_id"]
            isOneToOne: false
            referencedRelation: "sow_levels"
            referencedColumns: ["id"]
          },
        ]
      }
      clickup_user_tokens: {
        Row: {
          access_token: string
          clickup_user_id: string | null
          clickup_username: string | null
          connected_at: string
          id: string
          team_member_id: string
        }
        Insert: {
          access_token: string
          clickup_user_id?: string | null
          clickup_username?: string | null
          connected_at?: string
          id?: string
          team_member_id: string
        }
        Update: {
          access_token?: string
          clickup_user_id?: string | null
          clickup_username?: string | null
          connected_at?: string
          id?: string
          team_member_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "clickup_user_tokens_team_member_id_fkey"
            columns: ["team_member_id"]
            isOneToOne: true
            referencedRelation: "team_members"
            referencedColumns: ["id"]
          },
        ]
      }
      client_activity: {
        Row: {
          approval_id: string
          author_name: string | null
          body: string | null
          client_id: string
          contact_id: string | null
          created_at: string
          created_by: string | null
          from_state: string | null
          id: string
          kind: string
          outbound_email_id: string | null
          to_state: string | null
        }
        Insert: {
          approval_id: string
          author_name?: string | null
          body?: string | null
          client_id: string
          contact_id?: string | null
          created_at?: string
          created_by?: string | null
          from_state?: string | null
          id?: string
          kind?: string
          outbound_email_id?: string | null
          to_state?: string | null
        }
        Update: {
          approval_id?: string
          author_name?: string | null
          body?: string | null
          client_id?: string
          contact_id?: string | null
          created_at?: string
          created_by?: string | null
          from_state?: string | null
          id?: string
          kind?: string
          outbound_email_id?: string | null
          to_state?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "client_activity_approval_id_fkey"
            columns: ["approval_id"]
            isOneToOne: false
            referencedRelation: "client_approvals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_activity_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_activity_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "v_foundations_coverage"
            referencedColumns: ["client_id"]
          },
          {
            foreignKeyName: "client_activity_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_activity_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "team_members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_activity_outbound_email_id_fkey"
            columns: ["outbound_email_id"]
            isOneToOne: false
            referencedRelation: "outbound_emails"
            referencedColumns: ["id"]
          },
        ]
      }
      client_approvals: {
        Row: {
          agreed_at: string | null
          agreed_via: string | null
          ask: string
          brief_id: string | null
          client_id: string
          client_note: string | null
          client_title: string
          created_at: string
          created_by: string | null
          decided_ask: string | null
          decided_at: string | null
          decided_by_contact_id: string | null
          decided_by_email: string | null
          decided_by_name: string | null
          decided_ip: string | null
          decided_title: string | null
          decided_user_agent: string | null
          detail: string | null
          due_date: string | null
          id: string
          item_id: string | null
          item_type: string
          links: string[]
          handed_over_at: string | null
          handed_over_by: string | null
          proof: Json
          done_list: string[]
          outbound_email_id: string | null
          owed_by: string
          raised_by: string
          raised_by_name: string | null
          state: string
          weighty: boolean
        }
        Insert: {
          agreed_at?: string | null
          agreed_via?: string | null
          ask: string
          brief_id?: string | null
          client_id: string
          client_note?: string | null
          client_title: string
          created_at?: string
          created_by?: string | null
          decided_ask?: string | null
          decided_at?: string | null
          decided_by_contact_id?: string | null
          decided_by_email?: string | null
          decided_by_name?: string | null
          decided_ip?: string | null
          decided_title?: string | null
          decided_user_agent?: string | null
          detail?: string | null
          due_date?: string | null
          id?: string
          item_id?: string | null
          item_type?: string
          links?: string[]
          handed_over_at?: string | null
          handed_over_by?: string | null
          proof?: Json
          done_list?: string[]
          outbound_email_id?: string | null
          owed_by?: string
          raised_by?: string
          raised_by_name?: string | null
          state?: string
          weighty?: boolean
        }
        Update: {
          agreed_at?: string | null
          agreed_via?: string | null
          ask?: string
          brief_id?: string | null
          client_id?: string
          client_note?: string | null
          client_title?: string
          created_at?: string
          created_by?: string | null
          decided_ask?: string | null
          decided_at?: string | null
          decided_by_contact_id?: string | null
          decided_by_email?: string | null
          decided_by_name?: string | null
          decided_ip?: string | null
          decided_title?: string | null
          decided_user_agent?: string | null
          detail?: string | null
          due_date?: string | null
          id?: string
          item_id?: string | null
          item_type?: string
          links?: string[]
          handed_over_at?: string | null
          handed_over_by?: string | null
          proof?: Json
          done_list?: string[]
          outbound_email_id?: string | null
          owed_by?: string
          raised_by?: string
          raised_by_name?: string | null
          state?: string
          weighty?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "client_approvals_brief_id_fkey"
            columns: ["brief_id"]
            isOneToOne: false
            referencedRelation: "briefs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_approvals_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_approvals_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "v_foundations_coverage"
            referencedColumns: ["client_id"]
          },
          {
            foreignKeyName: "client_approvals_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "team_members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_approvals_decided_by_contact_id_fkey"
            columns: ["decided_by_contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_approvals_outbound_email_id_fkey"
            columns: ["outbound_email_id"]
            isOneToOne: false
            referencedRelation: "outbound_emails"
            referencedColumns: ["id"]
          },
        ]
      }
      client_baseline_tasks_log: {
        Row: {
          baseline_task_id: string
          clickup_task_id: string
          client_id: string
          created_at: string
          id: string
        }
        Insert: {
          baseline_task_id: string
          clickup_task_id: string
          client_id: string
          created_at?: string
          id?: string
        }
        Update: {
          baseline_task_id?: string
          clickup_task_id?: string
          client_id?: string
          created_at?: string
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "client_baseline_tasks_log_baseline_task_id_fkey"
            columns: ["baseline_task_id"]
            isOneToOne: false
            referencedRelation: "baseline_tasks"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_baseline_tasks_log_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_baseline_tasks_log_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "v_foundations_coverage"
            referencedColumns: ["client_id"]
          },
        ]
      }
      client_domains: {
        Row: {
          client_id: string
          created_at: string
          domain: string
          id: string
        }
        Insert: {
          client_id: string
          created_at?: string
          domain: string
          id?: string
        }
        Update: {
          client_id?: string
          created_at?: string
          domain?: string
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "client_domains_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_domains_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "v_foundations_coverage"
            referencedColumns: ["client_id"]
          },
        ]
      }
      client_lists: {
        Row: {
          archived_at: string | null
          clickup_list_id: string
          clickup_list_name: string
          client_id: string
          created_at: string
          custom_label: string | null
          default_project_id: string | null
          discovered_at: string | null
          group_id: string | null
          id: string
        }
        Insert: {
          archived_at?: string | null
          clickup_list_id: string
          clickup_list_name: string
          client_id: string
          created_at?: string
          custom_label?: string | null
          default_project_id?: string | null
          discovered_at?: string | null
          group_id?: string | null
          id?: string
        }
        Update: {
          archived_at?: string | null
          clickup_list_id?: string
          clickup_list_name?: string
          client_id?: string
          created_at?: string
          custom_label?: string | null
          default_project_id?: string | null
          discovered_at?: string | null
          group_id?: string | null
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "client_lists_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_lists_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "v_foundations_coverage"
            referencedColumns: ["client_id"]
          },
          {
            foreignKeyName: "client_lists_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "task_groups"
            referencedColumns: ["id"]
          },
        ]
      }
      client_review_tokens: {
        Row: {
          client_id: string
          contact_id: string | null
          created_at: string
          created_by: string | null
          expires_at: string | null
          id: string
          label: string | null
          last_used_at: string | null
          revoked_at: string | null
          token_hash: string
        }
        Insert: {
          client_id: string
          contact_id?: string | null
          created_at?: string
          created_by?: string | null
          expires_at?: string | null
          id?: string
          label?: string | null
          last_used_at?: string | null
          revoked_at?: string | null
          token_hash: string
        }
        Update: {
          client_id?: string
          contact_id?: string | null
          created_at?: string
          created_by?: string | null
          expires_at?: string | null
          id?: string
          label?: string | null
          last_used_at?: string | null
          revoked_at?: string | null
          token_hash?: string
        }
        Relationships: [
          {
            foreignKeyName: "client_review_tokens_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_review_tokens_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "v_foundations_coverage"
            referencedColumns: ["client_id"]
          },
          {
            foreignKeyName: "client_review_tokens_contact_fkey"
            columns: ["contact_id", "client_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id", "client_id"]
          },
          {
            foreignKeyName: "client_review_tokens_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "team_members"
            referencedColumns: ["id"]
          },
        ]
      }
      client_sender_rules: {
        Row: {
          client_id: string
          created_at: string
          id: string
          mode: Database["public"]["Enums"]["sender_rule_mode"]
          note: string | null
          pattern: string
          updated_at: string
        }
        Insert: {
          client_id: string
          created_at?: string
          id?: string
          mode: Database["public"]["Enums"]["sender_rule_mode"]
          note?: string | null
          pattern: string
          updated_at?: string
        }
        Update: {
          client_id?: string
          created_at?: string
          id?: string
          mode?: Database["public"]["Enums"]["sender_rule_mode"]
          note?: string | null
          pattern?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "client_sender_rules_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_sender_rules_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "v_foundations_coverage"
            referencedColumns: ["client_id"]
          },
        ]
      }
      client_sows: {
        Row: {
          client_id: string
          created_at: string
          sow_slug: string
          status: string
        }
        Insert: {
          client_id: string
          created_at?: string
          sow_slug: string
          status?: string
        }
        Update: {
          client_id?: string
          created_at?: string
          sow_slug?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "client_sows_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_sows_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "v_foundations_coverage"
            referencedColumns: ["client_id"]
          },
          {
            foreignKeyName: "client_sows_sow_slug_fkey"
            columns: ["sow_slug"]
            isOneToOne: false
            referencedRelation: "master_sows"
            referencedColumns: ["slug"]
          },
        ]
      }
      client_touchpoints: {
        Row: {
          client_id: string
          created_at: string
          id: string
          notes: string | null
          occurred_at: string
          type: string
        }
        Insert: {
          client_id: string
          created_at?: string
          id?: string
          notes?: string | null
          occurred_at?: string
          type: string
        }
        Update: {
          client_id?: string
          created_at?: string
          id?: string
          notes?: string | null
          occurred_at?: string
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "client_touchpoints_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_touchpoints_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "v_foundations_coverage"
            referencedColumns: ["client_id"]
          },
        ]
      }
      clients: {
        Row: {
          archived_at: string | null
          clickup_chat_channel_id: string | null
          clickup_client_name: string | null
          clickup_folder_id: string | null
          created_at: string
          id: string
          is_internal: boolean
          is_school: boolean
          margin_target_pct: number | null
          name: string
          notes: string | null
          primary_domain: string | null
          short_name: string
          town: string | null
          updated_at: string
          variable_overrides: Json
          wiki_path: string | null
          xero_contact_id: string | null
          xero_contact_name: string | null
        }
        Insert: {
          archived_at?: string | null
          clickup_chat_channel_id?: string | null
          clickup_client_name?: string | null
          clickup_folder_id?: string | null
          created_at?: string
          id?: string
          is_internal?: boolean
          is_school?: boolean
          margin_target_pct?: number | null
          name: string
          notes?: string | null
          primary_domain?: string | null
          short_name: string
          town?: string | null
          updated_at?: string
          variable_overrides?: Json
          wiki_path?: string | null
          xero_contact_id?: string | null
          xero_contact_name?: string | null
        }
        Update: {
          archived_at?: string | null
          clickup_chat_channel_id?: string | null
          clickup_client_name?: string | null
          clickup_folder_id?: string | null
          created_at?: string
          id?: string
          is_internal?: boolean
          is_school?: boolean
          margin_target_pct?: number | null
          name?: string
          notes?: string | null
          primary_domain?: string | null
          short_name?: string
          town?: string | null
          updated_at?: string
          variable_overrides?: Json
          wiki_path?: string | null
          xero_contact_id?: string | null
          xero_contact_name?: string | null
        }
        Relationships: []
      }
      contact_moment_asks: {
        Row: {
          asked_at: string
          asked_by: string | null
          moment_id: string
          occurs_on: string
          stage: string
        }
        Insert: {
          asked_at?: string
          asked_by?: string | null
          moment_id: string
          occurs_on: string
          stage?: string
        }
        Update: {
          asked_at?: string
          asked_by?: string | null
          moment_id?: string
          occurs_on?: string
          stage?: string
        }
        Relationships: [
          {
            foreignKeyName: "contact_moment_asks_moment_id_fkey"
            columns: ["moment_id"]
            isOneToOne: false
            referencedRelation: "contact_moments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contact_moment_asks_asked_by_fkey"
            columns: ["asked_by"]
            isOneToOne: false
            referencedRelation: "team_members"
            referencedColumns: ["id"]
          },
        ]
      }
      contact_moments: {
        Row: {
          ask_about: string | null
          client_id: string
          contact_id: string
          created_at: string
          created_by: string | null
          id: string
          kind: string
          notes: string | null
          on_date: string
          repeats_yearly: boolean
          title: string | null
          updated_at: string
        }
        Insert: {
          ask_about?: string | null
          client_id: string
          contact_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          kind: string
          notes?: string | null
          on_date: string
          repeats_yearly?: boolean
          title?: string | null
          updated_at?: string
        }
        Update: {
          ask_about?: string | null
          client_id?: string
          contact_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          kind?: string
          notes?: string | null
          on_date?: string
          repeats_yearly?: boolean
          title?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "contact_moments_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contact_moments_contact_fk"
            columns: ["contact_id", "client_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id", "client_id"]
          },
          {
            foreignKeyName: "contact_moments_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "team_members"
            referencedColumns: ["id"]
          },
        ]
      }
      contacts: {
        Row: {
          client_id: string
          created_at: string
          email: string
          full_name: string | null
          id: string
          is_primary: boolean
          role: string | null
          updated_at: string
        }
        Insert: {
          client_id: string
          created_at?: string
          email: string
          full_name?: string | null
          id?: string
          is_primary?: boolean
          role?: string | null
          updated_at?: string
        }
        Update: {
          client_id?: string
          created_at?: string
          email?: string
          full_name?: string | null
          id?: string
          is_primary?: boolean
          role?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "contacts_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contacts_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "v_foundations_coverage"
            referencedColumns: ["client_id"]
          },
        ]
      }
      departments: {
        Row: {
          archived_at: string | null
          clickup_work_stream: string | null
          color: string | null
          cost_rate_cents: number | null
          created_at: string
          display_order: number
          hourly_rate_cents: number
          id: string
          name: string
          primary_team_member_id: string | null
          updated_at: string
          xero_code: string | null
        }
        Insert: {
          archived_at?: string | null
          clickup_work_stream?: string | null
          color?: string | null
          cost_rate_cents?: number | null
          created_at?: string
          display_order?: number
          hourly_rate_cents?: number
          id?: string
          name: string
          primary_team_member_id?: string | null
          updated_at?: string
          xero_code?: string | null
        }
        Update: {
          archived_at?: string | null
          clickup_work_stream?: string | null
          color?: string | null
          cost_rate_cents?: number | null
          created_at?: string
          display_order?: number
          hourly_rate_cents?: number
          id?: string
          name?: string
          primary_team_member_id?: string | null
          updated_at?: string
          xero_code?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "departments_primary_team_member_id_fkey"
            columns: ["primary_team_member_id"]
            isOneToOne: false
            referencedRelation: "team_members"
            referencedColumns: ["id"]
          },
        ]
      }
      email_templates: {
        Row: {
          body_html: string
          body_text: string
          created_at: string
          id: string
          name: string
          slug: string
          subject: string
          updated_at: string
          variables: string[]
        }
        Insert: {
          body_html: string
          body_text: string
          created_at?: string
          id?: string
          name: string
          slug: string
          subject: string
          updated_at?: string
          variables?: string[]
        }
        Update: {
          body_html?: string
          body_text?: string
          created_at?: string
          id?: string
          name?: string
          slug?: string
          subject?: string
          updated_at?: string
          variables?: string[]
        }
        Relationships: []
      }
      extension_requests: {
        Row: {
          admin_approved_at: string | null
          admin_approver_id: string | null
          approved_at: string | null
          approved_extra_points: number | null
          approver_id: string | null
          clickup_subtask_id: string | null
          clickup_subtask_url: string | null
          client_id: string
          created_at: string
          delta_pct: number | null
          due_date_reason: string | null
          extra_points: number | null
          id: string
          info_request: string | null
          info_requested_at: string | null
          info_requested_by: string | null
          info_responded_at: string | null
          info_response: string | null
          original_due_date: string | null
          original_points: number | null
          owner_notified_at: string | null
          parent_clickup_task_id: string
          parent_task_name: string
          reason: string | null
          rejected_at: string | null
          rejected_by: string | null
          rejected_reason: string | null
          requested_due_date: string | null
          requester_id: string
          status: string
          tier: string
          updated_at: string
        }
        Insert: {
          admin_approved_at?: string | null
          admin_approver_id?: string | null
          approved_at?: string | null
          approved_extra_points?: number | null
          approver_id?: string | null
          clickup_subtask_id?: string | null
          clickup_subtask_url?: string | null
          client_id: string
          created_at?: string
          delta_pct?: number | null
          due_date_reason?: string | null
          extra_points?: number | null
          id?: string
          info_request?: string | null
          info_requested_at?: string | null
          info_requested_by?: string | null
          info_responded_at?: string | null
          info_response?: string | null
          original_due_date?: string | null
          original_points?: number | null
          owner_notified_at?: string | null
          parent_clickup_task_id: string
          parent_task_name: string
          reason?: string | null
          rejected_at?: string | null
          rejected_by?: string | null
          rejected_reason?: string | null
          requested_due_date?: string | null
          requester_id: string
          status: string
          tier: string
          updated_at?: string
        }
        Update: {
          admin_approved_at?: string | null
          admin_approver_id?: string | null
          approved_at?: string | null
          approved_extra_points?: number | null
          approver_id?: string | null
          clickup_subtask_id?: string | null
          clickup_subtask_url?: string | null
          client_id?: string
          created_at?: string
          delta_pct?: number | null
          due_date_reason?: string | null
          extra_points?: number | null
          id?: string
          info_request?: string | null
          info_requested_at?: string | null
          info_requested_by?: string | null
          info_responded_at?: string | null
          info_response?: string | null
          original_due_date?: string | null
          original_points?: number | null
          owner_notified_at?: string | null
          parent_clickup_task_id?: string
          parent_task_name?: string
          reason?: string | null
          rejected_at?: string | null
          rejected_by?: string | null
          rejected_reason?: string | null
          requested_due_date?: string | null
          requester_id?: string
          status?: string
          tier?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "extension_requests_admin_approver_id_fkey"
            columns: ["admin_approver_id"]
            isOneToOne: false
            referencedRelation: "team_members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "extension_requests_approver_id_fkey"
            columns: ["approver_id"]
            isOneToOne: false
            referencedRelation: "team_members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "extension_requests_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "extension_requests_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "v_foundations_coverage"
            referencedColumns: ["client_id"]
          },
          {
            foreignKeyName: "extension_requests_info_requested_by_fkey"
            columns: ["info_requested_by"]
            isOneToOne: false
            referencedRelation: "team_members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "extension_requests_rejected_by_fkey"
            columns: ["rejected_by"]
            isOneToOne: false
            referencedRelation: "team_members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "extension_requests_requester_id_fkey"
            columns: ["requester_id"]
            isOneToOne: false
            referencedRelation: "team_members"
            referencedColumns: ["id"]
          },
        ]
      }
      feedback_reports: {
        Row: {
          created_at: string
          created_by: string
          created_by_email: string | null
          details: string
          id: string
          kind: string
          page_path: string | null
          reporter_member_id: string | null
          resolution_note: string | null
          resolved_at: string | null
          resolved_by: string | null
          screenshot_paths: string[]
          status: string
          summary: string
          user_agent: string | null
        }
        Insert: {
          created_at?: string
          created_by?: string
          created_by_email?: string | null
          details?: string
          id?: string
          kind?: string
          page_path?: string | null
          reporter_member_id?: string | null
          resolution_note?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          screenshot_paths?: string[]
          status?: string
          summary: string
          user_agent?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string
          created_by_email?: string | null
          details?: string
          id?: string
          kind?: string
          page_path?: string | null
          reporter_member_id?: string | null
          resolution_note?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          screenshot_paths?: string[]
          status?: string
          summary?: string
          user_agent?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "feedback_reports_reporter_member_id_fkey"
            columns: ["reporter_member_id"]
            isOneToOne: false
            referencedRelation: "team_members"
            referencedColumns: ["id"]
          },
        ]
      }
      google_user_tokens: {
        Row: {
          access_token: string | null
          connected_at: string
          expires_at: string | null
          google_email: string | null
          id: string
          refresh_token: string
          scope: string | null
          team_member_id: string
          updated_at: string
        }
        Insert: {
          access_token?: string | null
          connected_at?: string
          expires_at?: string | null
          google_email?: string | null
          id?: string
          refresh_token: string
          scope?: string | null
          team_member_id: string
          updated_at?: string
        }
        Update: {
          access_token?: string | null
          connected_at?: string
          expires_at?: string | null
          google_email?: string | null
          id?: string
          refresh_token?: string
          scope?: string | null
          team_member_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "google_user_tokens_team_member_id_fkey"
            columns: ["team_member_id"]
            isOneToOne: true
            referencedRelation: "team_members"
            referencedColumns: ["id"]
          },
        ]
      }
      internal_meeting_attendees: {
        Row: {
          id: string
          meeting_id: string
          response_status: string
          team_member_id: string
        }
        Insert: {
          id?: string
          meeting_id: string
          response_status?: string
          team_member_id: string
        }
        Update: {
          id?: string
          meeting_id?: string
          response_status?: string
          team_member_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "internal_meeting_attendees_meeting_id_fkey"
            columns: ["meeting_id"]
            isOneToOne: false
            referencedRelation: "internal_meetings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "internal_meeting_attendees_team_member_id_fkey"
            columns: ["team_member_id"]
            isOneToOne: false
            referencedRelation: "team_members"
            referencedColumns: ["id"]
          },
        ]
      }
      internal_meeting_tasks: {
        Row: {
          clickup_closed_at: string | null
          clickup_points: number | null
          clickup_status: string | null
          clickup_sync_error: string | null
          clickup_synced_at: string | null
          clickup_task_id: string | null
          clickup_task_url: string | null
          clickup_tracked_hours: number | null
          created_at: string
          id: string
          meeting_id: string
          team_member_id: string
          updated_at: string
        }
        Insert: {
          clickup_tracked_hours?: number | null
          clickup_sync_error?: string | null
          clickup_task_id?: string | null
          clickup_task_url?: string | null
          created_at?: string
          id?: string
          meeting_id: string
          team_member_id: string
          updated_at?: string
        }
        Update: {
          clickup_tracked_hours?: number | null
          clickup_sync_error?: string | null
          clickup_task_id?: string | null
          clickup_task_url?: string | null
          created_at?: string
          id?: string
          meeting_id?: string
          team_member_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "internal_meeting_tasks_meeting_id_fkey"
            columns: ["meeting_id"]
            isOneToOne: false
            referencedRelation: "internal_meetings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "internal_meeting_tasks_team_member_id_fkey"
            columns: ["team_member_id"]
            isOneToOne: false
            referencedRelation: "team_members"
            referencedColumns: ["id"]
          },
        ]
      }
      internal_meetings: {
        Row: {
          agenda: string | null
          calendar_synced_at: string | null
          clickup_status_override: string | null
          clickup_sync_error: string | null
          clickup_task_id: string | null
          clickup_task_url: string | null
          client_id: string
          created_at: string
          ends_at: string
          external_emails: Json
          google_calendar_email: string | null
          google_event_id: string | null
          google_html_link: string | null
          google_meet_url: string | null
          google_sync_error: string | null
          id: string
          matched_domain: string | null
          meeting_type: string
          organiser_email: string | null
          organiser_id: string
          project_id: string | null
          source: string
          starts_at: string
          status: string
          title: string
          updated_at: string
          work_stream_override: string | null
        }
        Insert: {
          agenda?: string | null
          calendar_synced_at?: string | null
          clickup_status_override?: string | null
          clickup_sync_error?: string | null
          clickup_task_id?: string | null
          clickup_task_url?: string | null
          client_id: string
          created_at?: string
          ends_at: string
          external_emails?: Json
          google_calendar_email?: string | null
          google_event_id?: string | null
          google_html_link?: string | null
          google_meet_url?: string | null
          google_sync_error?: string | null
          id?: string
          matched_domain?: string | null
          meeting_type?: string
          organiser_email?: string | null
          organiser_id: string
          project_id?: string | null
          source?: string
          starts_at: string
          status?: string
          title: string
          updated_at?: string
          work_stream_override?: string | null
        }
        Update: {
          agenda?: string | null
          calendar_synced_at?: string | null
          clickup_status_override?: string | null
          clickup_sync_error?: string | null
          clickup_task_id?: string | null
          clickup_task_url?: string | null
          client_id?: string
          created_at?: string
          ends_at?: string
          external_emails?: Json
          google_calendar_email?: string | null
          google_event_id?: string | null
          google_html_link?: string | null
          google_meet_url?: string | null
          google_sync_error?: string | null
          id?: string
          matched_domain?: string | null
          meeting_type?: string
          organiser_email?: string | null
          organiser_id?: string
          project_id?: string | null
          source?: string
          starts_at?: string
          status?: string
          title?: string
          updated_at?: string
          work_stream_override?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "internal_meetings_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "internal_meetings_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "v_foundations_coverage"
            referencedColumns: ["client_id"]
          },
          {
            foreignKeyName: "internal_meetings_organiser_id_fkey"
            columns: ["organiser_id"]
            isOneToOne: false
            referencedRelation: "team_members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "internal_meetings_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      list_alias_overrides: {
        Row: {
          client_id: string
          created_at: string
          id: string
          list_name: string
          work_stream: string
        }
        Insert: {
          client_id: string
          created_at?: string
          id?: string
          list_name: string
          work_stream: string
        }
        Update: {
          client_id?: string
          created_at?: string
          id?: string
          list_name?: string
          work_stream?: string
        }
        Relationships: [
          {
            foreignKeyName: "list_alias_overrides_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "list_alias_overrides_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "v_foundations_coverage"
            referencedColumns: ["client_id"]
          },
        ]
      }
      list_aliases: {
        Row: {
          aliases: string[]
          id: string
          updated_at: string
          work_stream: string
        }
        Insert: {
          aliases: string[]
          id?: string
          updated_at?: string
          work_stream: string
        }
        Update: {
          aliases?: string[]
          id?: string
          updated_at?: string
          work_stream?: string
        }
        Relationships: []
      }
      master_sows: {
        Row: {
          body_md: string
          slug: string
          title: string
          updated_at: string
        }
        Insert: {
          body_md: string
          slug: string
          title: string
          updated_at?: string
        }
        Update: {
          body_md?: string
          slug?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      ongoing_actuals: {
        Row: {
          clickup_task_id: string
          cumulative_hours: number
          id: string
          ongoing_task_id: string
          synced_at: string
          time_entries: Json | null
        }
        Insert: {
          clickup_task_id: string
          cumulative_hours?: number
          id?: string
          ongoing_task_id: string
          synced_at?: string
          time_entries?: Json | null
        }
        Update: {
          clickup_task_id?: string
          cumulative_hours?: number
          id?: string
          ongoing_task_id?: string
          synced_at?: string
          time_entries?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "ongoing_actuals_ongoing_task_id_fkey"
            columns: ["ongoing_task_id"]
            isOneToOne: false
            referencedRelation: "ongoing_tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      ongoing_tasks: {
        Row: {
          adopted: boolean
          archived_at: string | null
          billable: boolean | null
          clickup_task_id: string
          client_id: string | null
          client_list_id: string | null
          id: string
          provisioned_at: string
          task_name: string
          team_member_id: string
          time_category_id: string
        }
        Insert: {
          adopted?: boolean
          archived_at?: string | null
          billable?: boolean | null
          clickup_task_id: string
          client_id?: string | null
          client_list_id?: string | null
          id?: string
          provisioned_at?: string
          task_name: string
          team_member_id: string
          time_category_id: string
        }
        Update: {
          adopted?: boolean
          archived_at?: string | null
          billable?: boolean | null
          clickup_task_id?: string
          client_id?: string | null
          client_list_id?: string | null
          id?: string
          provisioned_at?: string
          task_name?: string
          team_member_id?: string
          time_category_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ongoing_tasks_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ongoing_tasks_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "v_foundations_coverage"
            referencedColumns: ["client_id"]
          },
          {
            foreignKeyName: "ongoing_tasks_client_list_id_fkey"
            columns: ["client_list_id"]
            isOneToOne: false
            referencedRelation: "client_lists"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ongoing_tasks_team_member_id_fkey"
            columns: ["team_member_id"]
            isOneToOne: false
            referencedRelation: "team_members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ongoing_tasks_time_category_id_fkey"
            columns: ["time_category_id"]
            isOneToOne: false
            referencedRelation: "time_categories"
            referencedColumns: ["id"]
          },
        ]
      }
      outbound_emails: {
        Row: {
          approval_link: string | null
          bcc_addresses: string[]
          body_html: string
          body_text: string
          brief_id: string | null
          cc_addresses: string[]
          client_id: string | null
          composed_by: string
          created_at: string
          drive_link: string | null
          gmail_message_id: string | null
          gmail_thread_id: string | null
          id: string
          project_id: string | null
          send_error: string | null
          sent_at: string | null
          status: string
          subject: string
          template: string | null
          to_addresses: string[]
          updated_at: string
        }
        Insert: {
          approval_link?: string | null
          bcc_addresses?: string[]
          body_html: string
          body_text: string
          brief_id?: string | null
          cc_addresses?: string[]
          client_id?: string | null
          composed_by: string
          created_at?: string
          drive_link?: string | null
          gmail_message_id?: string | null
          gmail_thread_id?: string | null
          id?: string
          project_id?: string | null
          send_error?: string | null
          sent_at?: string | null
          status?: string
          subject: string
          template?: string | null
          to_addresses: string[]
          updated_at?: string
        }
        Update: {
          approval_link?: string | null
          bcc_addresses?: string[]
          body_html?: string
          body_text?: string
          brief_id?: string | null
          cc_addresses?: string[]
          client_id?: string | null
          composed_by?: string
          created_at?: string
          drive_link?: string | null
          gmail_message_id?: string | null
          gmail_thread_id?: string | null
          id?: string
          project_id?: string | null
          send_error?: string | null
          sent_at?: string | null
          status?: string
          subject?: string
          template?: string | null
          to_addresses?: string[]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "outbound_emails_brief_id_fkey"
            columns: ["brief_id"]
            isOneToOne: false
            referencedRelation: "briefs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "outbound_emails_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "outbound_emails_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "v_foundations_coverage"
            referencedColumns: ["client_id"]
          },
          {
            foreignKeyName: "outbound_emails_composed_by_fkey"
            columns: ["composed_by"]
            isOneToOne: false
            referencedRelation: "team_members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "outbound_emails_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      pending_clients: {
        Row: {
          dismissed_at: string | null
          domain: string
          first_seen_at: string
          id: string
          last_seen_at: string
          sample_sender: string | null
          sample_subject: string | null
          seen_count: number
        }
        Insert: {
          dismissed_at?: string | null
          domain: string
          first_seen_at?: string
          id?: string
          last_seen_at?: string
          sample_sender?: string | null
          sample_subject?: string | null
          seen_count?: number
        }
        Update: {
          dismissed_at?: string | null
          domain?: string
          first_seen_at?: string
          id?: string
          last_seen_at?: string
          sample_sender?: string | null
          sample_subject?: string | null
          seen_count?: number
        }
        Relationships: []
      }
      pending_meeting_domains: {
        Row: {
          domain: string
          first_seen_at: string
          id: string
          ignored_at: string | null
          last_seen_at: string
          sample_organiser_email: string | null
          sample_title: string | null
          seen_count: number
          unattributed_hours: number
        }
        Insert: {
          domain: string
          first_seen_at?: string
          id?: string
          ignored_at?: string | null
          last_seen_at?: string
          sample_organiser_email?: string | null
          sample_title?: string | null
          seen_count?: number
          unattributed_hours?: number
        }
        Update: {
          domain?: string
          first_seen_at?: string
          id?: string
          ignored_at?: string | null
          last_seen_at?: string
          sample_organiser_email?: string | null
          sample_title?: string | null
          seen_count?: number
          unattributed_hours?: number
        }
        Relationships: []
      }
      pending_senders: {
        Row: {
          client_id: string
          email: string
          first_seen_at: string
          id: string
          last_seen_at: string
          sample_brief_id: string | null
          sample_subject: string | null
          seen_count: number
        }
        Insert: {
          client_id: string
          email: string
          first_seen_at?: string
          id?: string
          last_seen_at?: string
          sample_brief_id?: string | null
          sample_subject?: string | null
          seen_count?: number
        }
        Update: {
          client_id?: string
          email?: string
          first_seen_at?: string
          id?: string
          last_seen_at?: string
          sample_brief_id?: string | null
          sample_subject?: string | null
          seen_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "pending_senders_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pending_senders_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "v_foundations_coverage"
            referencedColumns: ["client_id"]
          },
          {
            foreignKeyName: "pending_senders_sample_brief_id_fkey"
            columns: ["sample_brief_id"]
            isOneToOne: false
            referencedRelation: "briefs"
            referencedColumns: ["id"]
          },
        ]
      }
      pipeline_group_styles: {
        Row: {
          client_id: string
          colour: string | null
          icon: string | null
          name: string
          section: string | null
          updated_at: string
        }
        Insert: {
          section?: string | null
          client_id: string
          colour?: string | null
          icon?: string | null
          name: string
          updated_at?: string
        }
        Update: {
          client_id?: string
          colour?: string | null
          icon?: string | null
          name?: string
          section?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      pipeline_template_tasks: {
        Row: {
          created_at: string
          department_id: string | null
          description: string | null
          est_hours: number | null
          id: string
          is_deliverable: boolean
          is_gate: boolean
          label: string
          ordinal: number
          plan_group: string | null
          plan_row: string | null
          side: string
          theme_id: string
        }
        Insert: {
          created_at?: string
          department_id?: string | null
          description?: string | null
          est_hours?: number | null
          id?: string
          is_deliverable?: boolean
          is_gate?: boolean
          label: string
          ordinal?: number
          plan_group?: string | null
          plan_row?: string | null
          side: string
          theme_id: string
        }
        Update: {
          created_at?: string
          department_id?: string | null
          description?: string | null
          est_hours?: number | null
          id?: string
          is_deliverable?: boolean
          is_gate?: boolean
          label?: string
          ordinal?: number
          plan_group?: string | null
          plan_row?: string | null
          side?: string
          theme_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "pipeline_template_tasks_department_id_fkey"
            columns: ["department_id"]
            isOneToOne: false
            referencedRelation: "departments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pipeline_template_tasks_theme_id_fkey"
            columns: ["theme_id"]
            isOneToOne: false
            referencedRelation: "pipeline_template_themes"
            referencedColumns: ["id"]
          },
        ]
      }
      pipeline_template_themes: {
        Row: {
          created_at: string
          id: string
          months: number[] | null
          ordinal: number
          pinned_month: number | null
          role: string
          template_id: string
          theme: string
        }
        Insert: {
          created_at?: string
          id?: string
          months?: number[] | null
          ordinal?: number
          pinned_month?: number | null
          role: string
          template_id: string
          theme: string
        }
        Update: {
          created_at?: string
          id?: string
          months?: number[] | null
          ordinal?: number
          pinned_month?: number | null
          role?: string
          template_id?: string
          theme?: string
        }
        Relationships: [
          {
            foreignKeyName: "pipeline_template_themes_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "pipeline_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      pipeline_templates: {
        Row: {
          created_at: string
          id: string
          name: string
          notes: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          name: string
          notes?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          notes?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      placement_tasks: {
        Row: {
          ai_generated: boolean
          brief_id: string
          clickup_status: string | null
          clickup_status_synced_at: string | null
          clickup_task_id: string | null
          clickup_task_url: string | null
          created_at: string
          department_id: string | null
          hours: number
          id: string
          placement_id: string
          points: number
          points_overridden: boolean
          sort_order: number
          title: string
          updated_at: string
        }
        Insert: {
          ai_generated?: boolean
          brief_id: string
          clickup_status?: string | null
          clickup_status_synced_at?: string | null
          clickup_task_id?: string | null
          clickup_task_url?: string | null
          created_at?: string
          department_id?: string | null
          hours?: number
          id?: string
          placement_id: string
          points?: number
          points_overridden?: boolean
          sort_order?: number
          title?: string
          updated_at?: string
        }
        Update: {
          ai_generated?: boolean
          brief_id?: string
          clickup_status?: string | null
          clickup_status_synced_at?: string | null
          clickup_task_id?: string | null
          clickup_task_url?: string | null
          created_at?: string
          department_id?: string | null
          hours?: number
          id?: string
          placement_id?: string
          points?: number
          points_overridden?: boolean
          sort_order?: number
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "placement_tasks_brief_id_fkey"
            columns: ["brief_id"]
            isOneToOne: false
            referencedRelation: "briefs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "placement_tasks_department_id_fkey"
            columns: ["department_id"]
            isOneToOne: false
            referencedRelation: "departments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "placement_tasks_placement_id_fkey"
            columns: ["placement_id"]
            isOneToOne: false
            referencedRelation: "brief_task_sow_placements"
            referencedColumns: ["id"]
          },
        ]
      }
      process_step_instances: {
        Row: {
          actual_hours: number
          assignee_id: string | null
          blocked_reason: string | null
          clickup_task_id: string | null
          completed_at: string | null
          created_at: string
          department_id: string | null
          description: string | null
          due_at: string | null
          estimated_hours: number | null
          id: string
          last_synced_at: string | null
          manual_override: boolean
          ordinal: number
          project_id: string
          service_id: string | null
          started_at: string | null
          status: string
          template_step_id: string | null
          title: string
          updated_at: string
        }
        Insert: {
          actual_hours?: number
          assignee_id?: string | null
          blocked_reason?: string | null
          clickup_task_id?: string | null
          completed_at?: string | null
          created_at?: string
          department_id?: string | null
          description?: string | null
          due_at?: string | null
          estimated_hours?: number | null
          id?: string
          last_synced_at?: string | null
          manual_override?: boolean
          ordinal: number
          project_id: string
          service_id?: string | null
          started_at?: string | null
          status?: string
          template_step_id?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          actual_hours?: number
          assignee_id?: string | null
          blocked_reason?: string | null
          clickup_task_id?: string | null
          completed_at?: string | null
          created_at?: string
          department_id?: string | null
          description?: string | null
          due_at?: string | null
          estimated_hours?: number | null
          id?: string
          last_synced_at?: string | null
          manual_override?: boolean
          ordinal?: number
          project_id?: string
          service_id?: string | null
          started_at?: string | null
          status?: string
          template_step_id?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "process_step_instances_assignee_id_fkey"
            columns: ["assignee_id"]
            isOneToOne: false
            referencedRelation: "team_members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "process_step_instances_department_id_fkey"
            columns: ["department_id"]
            isOneToOne: false
            referencedRelation: "departments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "process_step_instances_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "process_step_instances_service_id_fkey"
            columns: ["service_id"]
            isOneToOne: false
            referencedRelation: "service_totals"
            referencedColumns: ["service_id"]
          },
          {
            foreignKeyName: "process_step_instances_service_id_fkey"
            columns: ["service_id"]
            isOneToOne: false
            referencedRelation: "services"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "process_step_instances_template_step_id_fkey"
            columns: ["template_step_id"]
            isOneToOne: false
            referencedRelation: "process_steps"
            referencedColumns: ["id"]
          },
        ]
      }
      process_step_notes: {
        Row: {
          assigned_to: string | null
          body: string
          created_at: string
          created_by: string | null
          done_at: string | null
          done_by: string | null
          id: string
          step_id: string
          system_id: string
        }
        Insert: {
          assigned_to?: string | null
          body: string
          created_at?: string
          created_by?: string | null
          done_at?: string | null
          done_by?: string | null
          id?: string
          step_id: string
          system_id: string
        }
        Update: {
          assigned_to?: string | null
          body?: string
          created_at?: string
          created_by?: string | null
          done_at?: string | null
          done_by?: string | null
          id?: string
          step_id?: string
          system_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "process_step_notes_assigned_to_fkey"
            columns: ["assigned_to"]
            isOneToOne: false
            referencedRelation: "team_members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "process_step_notes_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "team_members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "process_step_notes_done_by_fkey"
            columns: ["done_by"]
            isOneToOne: false
            referencedRelation: "team_members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "process_step_notes_step_id_fkey"
            columns: ["step_id"]
            isOneToOne: false
            referencedRelation: "process_steps"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "process_step_notes_system_id_fkey"
            columns: ["system_id"]
            isOneToOne: false
            referencedRelation: "system_definitions"
            referencedColumns: ["id"]
          },
        ]
      }
      process_step_procedures: {
        Row: {
          created_at: string
          id: string
          ordinal: number
          step_id: string
          system_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          ordinal?: number
          step_id: string
          system_id: string
        }
        Update: {
          created_at?: string
          id?: string
          ordinal?: number
          step_id?: string
          system_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "process_step_procedures_step_id_fkey"
            columns: ["step_id"]
            isOneToOne: false
            referencedRelation: "process_steps"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "process_step_procedures_system_id_fkey"
            columns: ["system_id"]
            isOneToOne: false
            referencedRelation: "system_definitions"
            referencedColumns: ["id"]
          },
        ]
      }
      process_steps: {
        Row: {
          ai_generated: boolean
          created_at: string
          definition_of_done: string | null
          department_id: string | null
          description: string | null
          doc_links: string[]
          email_template_id: string | null
          estimated_hours: number | null
          goal_statement: string | null
          id: string
          keep_decision: string
          materialise_as: Database["public"]["Enums"]["materialise_mode"]
          ordinal: number
          owner_id: string | null
          parent_id: string | null
          pos_x: number | null
          pos_y: number | null
          service_id: string | null
          signal_q1: boolean | null
          signal_q2: boolean | null
          signal_q3: boolean | null
          signal_q4: boolean | null
          signal_q5: boolean | null
          system_id: string | null
          title: string
          updated_at: string
          verb: string | null
        }
        Insert: {
          ai_generated?: boolean
          created_at?: string
          definition_of_done?: string | null
          department_id?: string | null
          description?: string | null
          doc_links?: string[]
          email_template_id?: string | null
          estimated_hours?: number | null
          goal_statement?: string | null
          id?: string
          keep_decision?: string
          materialise_as?: Database["public"]["Enums"]["materialise_mode"]
          ordinal: number
          owner_id?: string | null
          parent_id?: string | null
          pos_x?: number | null
          pos_y?: number | null
          service_id?: string | null
          signal_q1?: boolean | null
          signal_q2?: boolean | null
          signal_q3?: boolean | null
          signal_q4?: boolean | null
          signal_q5?: boolean | null
          system_id?: string | null
          title: string
          updated_at?: string
          verb?: string | null
        }
        Update: {
          ai_generated?: boolean
          created_at?: string
          definition_of_done?: string | null
          department_id?: string | null
          description?: string | null
          doc_links?: string[]
          email_template_id?: string | null
          estimated_hours?: number | null
          goal_statement?: string | null
          id?: string
          keep_decision?: string
          materialise_as?: Database["public"]["Enums"]["materialise_mode"]
          ordinal?: number
          owner_id?: string | null
          parent_id?: string | null
          pos_x?: number | null
          pos_y?: number | null
          service_id?: string | null
          signal_q1?: boolean | null
          signal_q2?: boolean | null
          signal_q3?: boolean | null
          signal_q4?: boolean | null
          signal_q5?: boolean | null
          system_id?: string | null
          title?: string
          updated_at?: string
          verb?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "process_steps_department_id_fkey"
            columns: ["department_id"]
            isOneToOne: false
            referencedRelation: "departments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "process_steps_email_template_id_fkey"
            columns: ["email_template_id"]
            isOneToOne: false
            referencedRelation: "email_templates"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "process_steps_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "team_members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "process_steps_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "process_steps"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "process_steps_service_id_fkey"
            columns: ["service_id"]
            isOneToOne: false
            referencedRelation: "service_totals"
            referencedColumns: ["service_id"]
          },
          {
            foreignKeyName: "process_steps_service_id_fkey"
            columns: ["service_id"]
            isOneToOne: false
            referencedRelation: "services"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "process_steps_system_id_fkey"
            columns: ["system_id"]
            isOneToOne: false
            referencedRelation: "system_definitions"
            referencedColumns: ["id"]
          },
        ]
      }
      process_steps_pre_0123: {
        Row: {
          ai_generated: boolean | null
          created_at: string | null
          definition_of_done: string | null
          department_id: string | null
          description: string | null
          estimated_hours: number | null
          goal_statement: string | null
          id: string | null
          keep_decision: string | null
          materialise_as: Database["public"]["Enums"]["materialise_mode"] | null
          ordinal: number | null
          owner_id: string | null
          parent_id: string | null
          pos_x: number | null
          pos_y: number | null
          service_id: string | null
          signal_q1: boolean | null
          signal_q2: boolean | null
          signal_q3: boolean | null
          signal_q4: boolean | null
          signal_q5: boolean | null
          system_id: string | null
          title: string | null
          updated_at: string | null
          verb: string | null
        }
        Insert: {
          ai_generated?: boolean | null
          created_at?: string | null
          definition_of_done?: string | null
          department_id?: string | null
          description?: string | null
          estimated_hours?: number | null
          goal_statement?: string | null
          id?: string | null
          keep_decision?: string | null
          materialise_as?:
            | Database["public"]["Enums"]["materialise_mode"]
            | null
          ordinal?: number | null
          owner_id?: string | null
          parent_id?: string | null
          pos_x?: number | null
          pos_y?: number | null
          service_id?: string | null
          signal_q1?: boolean | null
          signal_q2?: boolean | null
          signal_q3?: boolean | null
          signal_q4?: boolean | null
          signal_q5?: boolean | null
          system_id?: string | null
          title?: string | null
          updated_at?: string | null
          verb?: string | null
        }
        Update: {
          ai_generated?: boolean | null
          created_at?: string | null
          definition_of_done?: string | null
          department_id?: string | null
          description?: string | null
          estimated_hours?: number | null
          goal_statement?: string | null
          id?: string | null
          keep_decision?: string | null
          materialise_as?:
            | Database["public"]["Enums"]["materialise_mode"]
            | null
          ordinal?: number | null
          owner_id?: string | null
          parent_id?: string | null
          pos_x?: number | null
          pos_y?: number | null
          service_id?: string | null
          signal_q1?: boolean | null
          signal_q2?: boolean | null
          signal_q3?: boolean | null
          signal_q4?: boolean | null
          signal_q5?: boolean | null
          system_id?: string | null
          title?: string | null
          updated_at?: string | null
          verb?: string | null
        }
        Relationships: []
      }
      project_actuals: {
        Row: {
          actual_hours: number
          clickup_task_id: string
          cost_cents: number | null
          date_closed: string | null
          dept_id: string | null
          id: string
          is_productized: boolean | null
          planned_hours: number
          project_id: string
          recorded_at: string
          status_at_sync: string | null
          synced_at: string
          task_name: string | null
          time_entries: Json | null
        }
        Insert: {
          actual_hours?: number
          clickup_task_id: string
          cost_cents?: number | null
          dept_id?: string | null
          id?: string
          is_productized?: boolean | null
          planned_hours: number
          project_id: string
          recorded_at?: string
          status_at_sync?: string | null
          synced_at?: string
          task_name?: string | null
          time_entries?: Json | null
        }
        Update: {
          actual_hours?: number
          clickup_task_id?: string
          cost_cents?: number | null
          dept_id?: string | null
          id?: string
          is_productized?: boolean | null
          planned_hours?: number
          project_id?: string
          recorded_at?: string
          status_at_sync?: string | null
          synced_at?: string
          task_name?: string | null
          time_entries?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "project_actuals_dept_id_fkey"
            columns: ["dept_id"]
            isOneToOne: false
            referencedRelation: "departments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_actuals_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      project_events: {
        Row: {
          actor_team_member_id: string | null
          clickup_task_id: string | null
          event_type: string
          id: string
          occurred_at: string
          payload: Json
          project_id: string
          synced_at: string
        }
        Insert: {
          actor_team_member_id?: string | null
          clickup_task_id?: string | null
          event_type: string
          id?: string
          occurred_at: string
          payload?: Json
          project_id: string
          synced_at?: string
        }
        Update: {
          actor_team_member_id?: string | null
          clickup_task_id?: string | null
          event_type?: string
          id?: string
          occurred_at?: string
          payload?: Json
          project_id?: string
          synced_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_events_actor_team_member_id_fkey"
            columns: ["actor_team_member_id"]
            isOneToOne: false
            referencedRelation: "team_members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_events_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      project_problems: {
        Row: {
          acknowledged_at: string | null
          acknowledged_by: string | null
          details: Json
          first_detected_at: string
          id: string
          last_detected_at: string
          problem_type: string
          project_id: string
          resolved_at: string | null
          severity: string
        }
        Insert: {
          acknowledged_at?: string | null
          acknowledged_by?: string | null
          details?: Json
          first_detected_at?: string
          id?: string
          last_detected_at?: string
          problem_type: string
          project_id: string
          resolved_at?: string | null
          severity: string
        }
        Update: {
          acknowledged_at?: string | null
          acknowledged_by?: string | null
          details?: Json
          first_detected_at?: string
          id?: string
          last_detected_at?: string
          problem_type?: string
          project_id?: string
          resolved_at?: string | null
          severity?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_problems_acknowledged_by_fkey"
            columns: ["acknowledged_by"]
            isOneToOne: false
            referencedRelation: "team_members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_problems_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      projects: {
        Row: {
          clickup_list_id: string | null
          clickup_parent_task_id: string
          clickup_work_stream_override: string | null
          client_id: string | null
          completed_at: string | null
          created_at: string
          due_date: string | null
          engagement_type: string
          first_delivery_at: string | null
          git_remote_url: string | null
          id: string
          invoiced_at: string | null
          invoiced_by: string | null
          is_recurring: boolean
          is_internal: boolean
          is_recurring_task: boolean
          last_recurring_cycle_at: string | null
          name: string
          project_code: string
          quote_id: string | null
          recurrence_end: string | null
          recurrence_interval:
            | Database["public"]["Enums"]["recurrence_interval"]
            | null
          recurrence_mode: Database["public"]["Enums"]["recurrence_mode"]
          recurrence_start: string | null
          retainer_hours_target: number | null
          retainer_monthly_fee_cents: number | null
          revenue_source: string | null
          scope_status: string
          started_at: string
          status: Database["public"]["Enums"]["project_status"]
          updated_at: string
          xero_invoice_id: string | null
        }
        Insert: {
          clickup_list_id?: string | null
          clickup_parent_task_id: string
          clickup_work_stream_override?: string | null
          client_id?: string | null
          completed_at?: string | null
          created_at?: string
          due_date?: string | null
          engagement_type?: string
          first_delivery_at?: string | null
          git_remote_url?: string | null
          id?: string
          invoiced_at?: string | null
          invoiced_by?: string | null
          is_recurring?: boolean
          is_internal?: boolean
          is_recurring_task?: boolean
          last_recurring_cycle_at?: string | null
          name: string
          project_code: string
          quote_id?: string | null
          recurrence_end?: string | null
          recurrence_interval?:
            | Database["public"]["Enums"]["recurrence_interval"]
            | null
          recurrence_mode?: Database["public"]["Enums"]["recurrence_mode"]
          recurrence_start?: string | null
          retainer_hours_target?: number | null
          retainer_monthly_fee_cents?: number | null
          revenue_source?: string | null
          scope_status?: string
          started_at?: string
          status?: Database["public"]["Enums"]["project_status"]
          updated_at?: string
          xero_invoice_id?: string | null
        }
        Update: {
          clickup_list_id?: string | null
          clickup_parent_task_id?: string
          clickup_work_stream_override?: string | null
          client_id?: string | null
          completed_at?: string | null
          created_at?: string
          due_date?: string | null
          engagement_type?: string
          first_delivery_at?: string | null
          git_remote_url?: string | null
          id?: string
          invoiced_at?: string | null
          invoiced_by?: string | null
          is_recurring?: boolean
          is_internal?: boolean
          is_recurring_task?: boolean
          last_recurring_cycle_at?: string | null
          name?: string
          project_code?: string
          quote_id?: string | null
          recurrence_end?: string | null
          recurrence_interval?:
            | Database["public"]["Enums"]["recurrence_interval"]
            | null
          recurrence_mode?: Database["public"]["Enums"]["recurrence_mode"]
          recurrence_start?: string | null
          retainer_hours_target?: number | null
          retainer_monthly_fee_cents?: number | null
          revenue_source?: string | null
          scope_status?: string
          started_at?: string
          status?: Database["public"]["Enums"]["project_status"]
          updated_at?: string
          xero_invoice_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "projects_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "projects_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "v_foundations_coverage"
            referencedColumns: ["client_id"]
          },
          {
            foreignKeyName: "projects_invoiced_by_fkey"
            columns: ["invoiced_by"]
            isOneToOne: false
            referencedRelation: "team_members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "projects_quote_id_fkey"
            columns: ["quote_id"]
            isOneToOne: true
            referencedRelation: "quotes"
            referencedColumns: ["id"]
          },
        ]
      }
      provisioned_tasks: {
        Row: {
          assignee_id: string
          clickup_task_ids: string[]
          created_at: string
          id: string
          mode: string
          period_end: string
          period_start: string
          project_id: string
          recurring_service_id: string
        }
        Insert: {
          assignee_id: string
          clickup_task_ids?: string[]
          created_at?: string
          id?: string
          mode: string
          period_end: string
          period_start: string
          project_id: string
          recurring_service_id: string
        }
        Update: {
          assignee_id?: string
          clickup_task_ids?: string[]
          created_at?: string
          id?: string
          mode?: string
          period_end?: string
          period_start?: string
          project_id?: string
          recurring_service_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "provisioned_tasks_assignee_id_fkey"
            columns: ["assignee_id"]
            isOneToOne: false
            referencedRelation: "team_members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "provisioned_tasks_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "provisioned_tasks_recurring_service_id_fkey"
            columns: ["recurring_service_id"]
            isOneToOne: false
            referencedRelation: "retainer_recurring_services"
            referencedColumns: ["id"]
          },
        ]
      }
      quote_line_item_allocations: {
        Row: {
          cost_share_cents: number
          created_at: string
          dept_id: string
          dept_name: string
          hours: number
          id: string
          ordinal: number
          qty: number
          quote_id: string
          service_id: string
          service_name: string
          snapshot_version: number
          subtotal_cents: number
          unit_price_cents: number
          xero_code: string | null
        }
        Insert: {
          cost_share_cents?: number
          created_at?: string
          dept_id: string
          dept_name: string
          hours?: number
          id?: string
          ordinal: number
          qty: number
          quote_id: string
          service_id: string
          service_name: string
          snapshot_version?: number
          subtotal_cents: number
          unit_price_cents: number
          xero_code?: string | null
        }
        Update: {
          cost_share_cents?: number
          created_at?: string
          dept_id?: string
          dept_name?: string
          hours?: number
          id?: string
          ordinal?: number
          qty?: number
          quote_id?: string
          service_id?: string
          service_name?: string
          snapshot_version?: number
          subtotal_cents?: number
          unit_price_cents?: number
          xero_code?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "quote_line_item_allocations_dept_id_fkey"
            columns: ["dept_id"]
            isOneToOne: false
            referencedRelation: "departments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quote_line_item_allocations_quote_id_fkey"
            columns: ["quote_id"]
            isOneToOne: false
            referencedRelation: "quotes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quote_line_item_allocations_service_id_fkey"
            columns: ["service_id"]
            isOneToOne: false
            referencedRelation: "service_totals"
            referencedColumns: ["service_id"]
          },
          {
            foreignKeyName: "quote_line_item_allocations_service_id_fkey"
            columns: ["service_id"]
            isOneToOne: false
            referencedRelation: "services"
            referencedColumns: ["id"]
          },
        ]
      }
      quote_service_overrides: {
        Row: {
          created_at: string
          dept_id: string
          hours_override: number | null
          pct_override: number | null
          quote_service_id: string
        }
        Insert: {
          created_at?: string
          dept_id: string
          hours_override?: number | null
          pct_override?: number | null
          quote_service_id: string
        }
        Update: {
          created_at?: string
          dept_id?: string
          hours_override?: number | null
          pct_override?: number | null
          quote_service_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "quote_service_overrides_dept_id_fkey"
            columns: ["dept_id"]
            isOneToOne: false
            referencedRelation: "departments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quote_service_overrides_quote_service_id_fkey"
            columns: ["quote_service_id"]
            isOneToOne: false
            referencedRelation: "quote_services"
            referencedColumns: ["id"]
          },
        ]
      }
      quote_services: {
        Row: {
          created_at: string
          id: string
          is_recurring: boolean
          notes: string | null
          ordinal: number
          qty: number
          quote_id: string
          recurrence_end: string | null
          recurrence_interval:
            | Database["public"]["Enums"]["recurrence_interval"]
            | null
          recurrence_start: string | null
          service_id: string
          unit_price_override_cents: number | null
        }
        Insert: {
          created_at?: string
          id?: string
          is_recurring?: boolean
          notes?: string | null
          ordinal: number
          qty?: number
          quote_id: string
          recurrence_end?: string | null
          recurrence_interval?:
            | Database["public"]["Enums"]["recurrence_interval"]
            | null
          recurrence_start?: string | null
          service_id: string
          unit_price_override_cents?: number | null
        }
        Update: {
          created_at?: string
          id?: string
          is_recurring?: boolean
          notes?: string | null
          ordinal?: number
          qty?: number
          quote_id?: string
          recurrence_end?: string | null
          recurrence_interval?:
            | Database["public"]["Enums"]["recurrence_interval"]
            | null
          recurrence_start?: string | null
          service_id?: string
          unit_price_override_cents?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "quote_services_quote_id_fkey"
            columns: ["quote_id"]
            isOneToOne: false
            referencedRelation: "quotes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quote_services_service_id_fkey"
            columns: ["service_id"]
            isOneToOne: false
            referencedRelation: "service_totals"
            referencedColumns: ["service_id"]
          },
          {
            foreignKeyName: "quote_services_service_id_fkey"
            columns: ["service_id"]
            isOneToOne: false
            referencedRelation: "services"
            referencedColumns: ["id"]
          },
        ]
      }
      quotes: {
        Row: {
          accepted_at: string | null
          accepted_by: string | null
          cost_estimate_pdf_url: string | null
          created_at: string
          discount_room_pct: number
          id: string
          is_recurring: boolean
          margin_pct: number
          recurrence_end: string | null
          recurrence_interval:
            | Database["public"]["Enums"]["recurrence_interval"]
            | null
          recurrence_mode: Database["public"]["Enums"]["recurrence_mode"]
          recurrence_start: string | null
          rejection_reason: string | null
          scope_id: string
          sent_at: string | null
          sow_html: string | null
          sow_pdf_url: string | null
          status: Database["public"]["Enums"]["quote_status"]
          subtotal_cents: number
          total_cents: number
          updated_at: string
          version: number
          xero_quote_id: string | null
          xero_quote_number: string | null
          xero_quote_status: string | null
        }
        Insert: {
          accepted_at?: string | null
          accepted_by?: string | null
          cost_estimate_pdf_url?: string | null
          created_at?: string
          discount_room_pct?: number
          id?: string
          is_recurring?: boolean
          margin_pct?: number
          recurrence_end?: string | null
          recurrence_interval?:
            | Database["public"]["Enums"]["recurrence_interval"]
            | null
          recurrence_mode?: Database["public"]["Enums"]["recurrence_mode"]
          recurrence_start?: string | null
          rejection_reason?: string | null
          scope_id: string
          sent_at?: string | null
          sow_html?: string | null
          sow_pdf_url?: string | null
          status?: Database["public"]["Enums"]["quote_status"]
          subtotal_cents?: number
          total_cents?: number
          updated_at?: string
          version?: number
          xero_quote_id?: string | null
          xero_quote_number?: string | null
          xero_quote_status?: string | null
        }
        Update: {
          accepted_at?: string | null
          accepted_by?: string | null
          cost_estimate_pdf_url?: string | null
          created_at?: string
          discount_room_pct?: number
          id?: string
          is_recurring?: boolean
          margin_pct?: number
          recurrence_end?: string | null
          recurrence_interval?:
            | Database["public"]["Enums"]["recurrence_interval"]
            | null
          recurrence_mode?: Database["public"]["Enums"]["recurrence_mode"]
          recurrence_start?: string | null
          rejection_reason?: string | null
          scope_id?: string
          sent_at?: string | null
          sow_html?: string | null
          sow_pdf_url?: string | null
          status?: Database["public"]["Enums"]["quote_status"]
          subtotal_cents?: number
          total_cents?: number
          updated_at?: string
          version?: number
          xero_quote_id?: string | null
          xero_quote_number?: string | null
          xero_quote_status?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "quotes_scope_id_fkey"
            columns: ["scope_id"]
            isOneToOne: false
            referencedRelation: "scopes"
            referencedColumns: ["id"]
          },
        ]
      }
      recurring_task_schedules: {
        Row: {
          clickup_list_id: string
          clickup_parent_task_id: string
          created_at: string
          dept_id: string
          id: string
          last_created_at: string | null
          next_due_at: string
          planned_hours: number
          project_id: string
          recurrence_anchor: string
          recurrence_interval: Database["public"]["Enums"]["recurrence_interval"]
          service_id: string
          source: string
          status: string
        }
        Insert: {
          clickup_list_id: string
          clickup_parent_task_id: string
          created_at?: string
          dept_id: string
          id?: string
          last_created_at?: string | null
          next_due_at: string
          planned_hours: number
          project_id: string
          recurrence_anchor: string
          recurrence_interval: Database["public"]["Enums"]["recurrence_interval"]
          service_id: string
          source?: string
          status?: string
        }
        Update: {
          clickup_list_id?: string
          clickup_parent_task_id?: string
          created_at?: string
          dept_id?: string
          id?: string
          last_created_at?: string | null
          next_due_at?: string
          planned_hours?: number
          project_id?: string
          recurrence_anchor?: string
          recurrence_interval?: Database["public"]["Enums"]["recurrence_interval"]
          service_id?: string
          source?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "recurring_task_schedules_dept_id_fkey"
            columns: ["dept_id"]
            isOneToOne: false
            referencedRelation: "departments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "recurring_task_schedules_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "recurring_task_schedules_service_id_fkey"
            columns: ["service_id"]
            isOneToOne: false
            referencedRelation: "service_totals"
            referencedColumns: ["service_id"]
          },
          {
            foreignKeyName: "recurring_task_schedules_service_id_fkey"
            columns: ["service_id"]
            isOneToOne: false
            referencedRelation: "services"
            referencedColumns: ["id"]
          },
        ]
      }
      relay_secrets: {
        Row: {
          created_at: string
          id: string
          revoked_at: string | null
          secret: string
          user_email: string
        }
        Insert: {
          created_at?: string
          id?: string
          revoked_at?: string | null
          secret: string
          user_email: string
        }
        Update: {
          created_at?: string
          id?: string
          revoked_at?: string | null
          secret?: string
          user_email?: string
        }
        Relationships: []
      }
      results_templates: {
        Row: {
          created_at: string
          id: string
          name: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          name: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          updated_at?: string
        }
        Relationships: []
      }
      results_template_fields: {
        Row: {
          created_at: string
          id: string
          label: string
          ordinal: number
          phase: string
          retired_at: string | null
          short_label: string | null
          star: boolean
          target_field_id: string | null
          template_id: string
          type: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          label: string
          ordinal?: number
          phase: string
          retired_at?: string | null
          short_label?: string | null
          star?: boolean
          target_field_id?: string | null
          template_id: string
          type: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          label?: string
          ordinal?: number
          phase?: string
          retired_at?: string | null
          short_label?: string | null
          star?: boolean
          target_field_id?: string | null
          template_id?: string
          type?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "results_template_fields_target_field_id_fkey"
            columns: ["target_field_id"]
            isOneToOne: false
            referencedRelation: "results_template_fields"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "results_template_fields_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "results_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      results_groups: {
        Row: {
          client_id: string
          colour: string
          created_at: string
          icon: string | null
          id: string
          name: string
          section: string | null
          ordinal: number
          template_id: string
          updated_at: string
        }
        Insert: {
          section?: string | null
          client_id: string
          colour: string
          created_at?: string
          icon?: string | null
          id?: string
          name: string
          ordinal?: number
          template_id: string
          updated_at?: string
        }
        Update: {
          client_id?: string
          colour?: string
          created_at?: string
          icon?: string | null
          id?: string
          name?: string
          section?: string | null
          ordinal?: number
          template_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "results_groups_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "results_groups_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "results_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      results_rows: {
        Row: {
          created_at: string
          group_id: string
          id: string
          name: string
          ordinal: number
          template_id: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          group_id: string
          id?: string
          name: string
          ordinal?: number
          template_id?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          group_id?: string
          id?: string
          name?: string
          ordinal?: number
          template_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "results_rows_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "results_groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "results_rows_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "results_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      results_task_links: {
        Row: {
          created_at: string
          created_by: string | null
          row_id: string
          school_task_id: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          row_id: string
          school_task_id: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          row_id?: string
          school_task_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "results_task_links_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "team_members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "results_task_links_row_id_fkey"
            columns: ["row_id"]
            isOneToOne: false
            referencedRelation: "results_rows"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "results_task_links_school_task_id_fkey"
            columns: ["school_task_id"]
            isOneToOne: true
            referencedRelation: "school_tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      results_entries: {
        Row: {
          created_at: string
          created_by: string | null
          day: number | null
          id: string
          month: number
          row_id: string
          updated_at: string
          updated_by: string | null
          year: number
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          day?: number | null
          id?: string
          month: number
          row_id: string
          updated_at?: string
          updated_by?: string | null
          year: number
        }
        Update: {
          created_at?: string
          created_by?: string | null
          day?: number | null
          id?: string
          month?: number
          row_id?: string
          updated_at?: string
          updated_by?: string | null
          year?: number
        }
        Relationships: [
          {
            foreignKeyName: "results_entries_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "team_members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "results_entries_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "team_members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "results_entries_row_id_fkey"
            columns: ["row_id"]
            isOneToOne: false
            referencedRelation: "results_rows"
            referencedColumns: ["id"]
          },
        ]
      }
      results_entry_values: {
        Row: {
          date_value: string | null
          entry_id: string
          field_id: string
          num_value: number | null
          text_value: string | null
        }
        Insert: {
          date_value?: string | null
          entry_id: string
          field_id: string
          num_value?: number | null
          text_value?: string | null
        }
        Update: {
          date_value?: string | null
          entry_id?: string
          field_id?: string
          num_value?: number | null
          text_value?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "results_entry_values_entry_id_fkey"
            columns: ["entry_id"]
            isOneToOne: false
            referencedRelation: "results_entries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "results_entry_values_field_id_fkey"
            columns: ["field_id"]
            isOneToOne: false
            referencedRelation: "results_template_fields"
            referencedColumns: ["id"]
          },
        ]
      }
      retainer_recurring_services: {
        Row: {
          cadence: string
          checklist_items: string[]
          clickup_task_template_id: string | null
          created_at: string
          default_assignees: string[]
          id: string
          is_live_eligible: boolean
          label_as_task_name: boolean
          occurrence_due_days: number[]
          occurrence_labels: string[]
          occurrence_start_days: number[]
          occurrences_per_month: number
          points_per_occurrence: number
          project_id: string
          recur_weekday: number | null
          roll_up_monthly: boolean
          is_ongoing: boolean
          service_id: string
          task_description: string | null
        }
        Insert: {
          cadence: string
          checklist_items?: string[]
          clickup_task_template_id?: string | null
          created_at?: string
          default_assignees?: string[]
          id?: string
          is_live_eligible?: boolean
          label_as_task_name?: boolean
          occurrence_due_days?: number[]
          occurrence_labels?: string[]
          occurrence_start_days?: number[]
          occurrences_per_month: number
          points_per_occurrence: number
          project_id: string
          recur_weekday?: number | null
          roll_up_monthly?: boolean
          is_ongoing?: boolean
          service_id: string
          task_description?: string | null
        }
        Update: {
          cadence?: string
          checklist_items?: string[]
          clickup_task_template_id?: string | null
          created_at?: string
          default_assignees?: string[]
          id?: string
          is_live_eligible?: boolean
          label_as_task_name?: boolean
          occurrence_due_days?: number[]
          occurrence_labels?: string[]
          occurrence_start_days?: number[]
          occurrences_per_month?: number
          points_per_occurrence?: number
          project_id?: string
          recur_weekday?: number | null
          roll_up_monthly?: boolean
          is_ongoing?: boolean
          service_id?: string
          task_description?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "retainer_recurring_services_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "retainer_recurring_services_service_id_fkey"
            columns: ["service_id"]
            isOneToOne: false
            referencedRelation: "service_totals"
            referencedColumns: ["service_id"]
          },
          {
            foreignKeyName: "retainer_recurring_services_service_id_fkey"
            columns: ["service_id"]
            isOneToOne: false
            referencedRelation: "services"
            referencedColumns: ["id"]
          },
        ]
      }
      revision_requests: {
        Row: {
          approved_at: string | null
          approved_points: number | null
          sprint_points: number | null
          approver_id: string | null
          clickup_new_task_id: string | null
          clickup_new_task_url: string | null
          client_id: string
          created_at: string
          id: string
          owner_notified_at: string | null
          parent_clickup_task_id: string
          parent_task_name: string
          rejected_reason: string | null
          requester_id: string
          revision_suffix: string
          status: string
          updated_at: string
        }
        Insert: {
          approved_at?: string | null
          approved_points?: number | null
          sprint_points?: number | null
          approver_id?: string | null
          clickup_new_task_id?: string | null
          clickup_new_task_url?: string | null
          client_id: string
          created_at?: string
          id?: string
          owner_notified_at?: string | null
          parent_clickup_task_id: string
          parent_task_name: string
          rejected_reason?: string | null
          requester_id: string
          revision_suffix: string
          status?: string
          updated_at?: string
        }
        Update: {
          approved_at?: string | null
          approved_points?: number | null
          sprint_points?: number | null
          approver_id?: string | null
          clickup_new_task_id?: string | null
          clickup_new_task_url?: string | null
          client_id?: string
          created_at?: string
          id?: string
          owner_notified_at?: string | null
          parent_clickup_task_id?: string
          parent_task_name?: string
          rejected_reason?: string | null
          requester_id?: string
          revision_suffix?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "revision_requests_approver_id_fkey"
            columns: ["approver_id"]
            isOneToOne: false
            referencedRelation: "team_members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "revision_requests_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "revision_requests_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "v_foundations_coverage"
            referencedColumns: ["client_id"]
          },
          {
            foreignKeyName: "revision_requests_requester_id_fkey"
            columns: ["requester_id"]
            isOneToOne: false
            referencedRelation: "team_members"
            referencedColumns: ["id"]
          },
        ]
      }
      rule_allocations: {
        Row: {
          department_id: string
          pct: number
          rule_id: string
        }
        Insert: {
          department_id: string
          pct: number
          rule_id: string
        }
        Update: {
          department_id?: string
          pct?: number
          rule_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "rule_allocations_department_id_fkey"
            columns: ["department_id"]
            isOneToOne: false
            referencedRelation: "departments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rule_allocations_rule_id_fkey"
            columns: ["rule_id"]
            isOneToOne: false
            referencedRelation: "rules"
            referencedColumns: ["id"]
          },
        ]
      }
      rules: {
        Row: {
          archived_at: string | null
          created_at: string
          description: string | null
          id: string
          name: string
          updated_at: string
        }
        Insert: {
          archived_at?: string | null
          created_at?: string
          description?: string | null
          id?: string
          name: string
          updated_at?: string
        }
        Update: {
          archived_at?: string | null
          created_at?: string
          description?: string | null
          id?: string
          name?: string
          updated_at?: string
        }
        Relationships: []
      }
      saved_reports: {
        Row: {
          client_id: string
          created_at: string
          created_by: string | null
          id: string
          name: string
          period_end: string
          period_start: string
          report_type: string
        }
        Insert: {
          client_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          name: string
          period_end: string
          period_start: string
          report_type?: string
        }
        Update: {
          client_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          name?: string
          period_end?: string
          period_start?: string
          report_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "saved_reports_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "saved_reports_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "v_foundations_coverage"
            referencedColumns: ["client_id"]
          },
          {
            foreignKeyName: "saved_reports_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "team_members"
            referencedColumns: ["id"]
          },
        ]
      }
      school_tasks: {
        Row: {
          assignee_id: string | null
          brief_id: string | null
          client_approval_id: string | null
          created_at: string
          department_id: string | null
          description: string | null
          done_at: string | null
          done_by: string | null
          due_date: string | null
          est_hours: number | null
          home_month_no: number
          id: string
          is_deliverable: boolean
          is_gate: boolean
          label: string
          month_no: number
          moved_at: string | null
          moved_by: string | null
          ordinal: number
          plan_group: string | null
          plan_row: string | null
          service_id: string | null
          side: string
          source: string
          state: string
          year_id: string
        }
        Insert: {
          assignee_id?: string | null
          brief_id?: string | null
          client_approval_id?: string | null
          created_at?: string
          department_id?: string | null
          description?: string | null
          done_at?: string | null
          done_by?: string | null
          due_date?: string | null
          est_hours?: number | null
          home_month_no: number
          id?: string
          is_deliverable?: boolean
          is_gate?: boolean
          label: string
          month_no: number
          moved_at?: string | null
          moved_by?: string | null
          ordinal?: number
          plan_group?: string | null
          plan_row?: string | null
          service_id?: string | null
          side: string
          source?: string
          state?: string
          year_id: string
        }
        Update: {
          assignee_id?: string | null
          brief_id?: string | null
          client_approval_id?: string | null
          created_at?: string
          department_id?: string | null
          description?: string | null
          done_at?: string | null
          done_by?: string | null
          due_date?: string | null
          est_hours?: number | null
          home_month_no?: number
          id?: string
          is_deliverable?: boolean
          is_gate?: boolean
          label?: string
          month_no?: number
          moved_at?: string | null
          moved_by?: string | null
          ordinal?: number
          plan_group?: string | null
          plan_row?: string | null
          service_id?: string | null
          side?: string
          source?: string
          state?: string
          year_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "school_tasks_assignee_id_fkey"
            columns: ["assignee_id"]
            isOneToOne: false
            referencedRelation: "team_members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "school_tasks_brief_id_fkey"
            columns: ["brief_id"]
            isOneToOne: false
            referencedRelation: "briefs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "school_tasks_client_approval_id_fkey"
            columns: ["client_approval_id"]
            isOneToOne: false
            referencedRelation: "client_approvals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "school_tasks_department_id_fkey"
            columns: ["department_id"]
            isOneToOne: false
            referencedRelation: "departments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "school_tasks_done_by_fkey"
            columns: ["done_by"]
            isOneToOne: false
            referencedRelation: "team_members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "school_tasks_month_fkey"
            columns: ["year_id", "month_no"]
            isOneToOne: false
            referencedRelation: "school_year_months"
            referencedColumns: ["year_id", "month_no"]
          },
          {
            foreignKeyName: "school_tasks_moved_by_fkey"
            columns: ["moved_by"]
            isOneToOne: false
            referencedRelation: "team_members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "school_tasks_service_id_fkey"
            columns: ["service_id"]
            isOneToOne: false
            referencedRelation: "service_totals"
            referencedColumns: ["service_id"]
          },
          {
            foreignKeyName: "school_tasks_service_id_fkey"
            columns: ["service_id"]
            isOneToOne: false
            referencedRelation: "services"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "school_tasks_year_id_fkey"
            columns: ["year_id"]
            isOneToOne: false
            referencedRelation: "school_years"
            referencedColumns: ["id"]
          },
        ]
      }
      school_year_months: {
        Row: {
          closed_at: string | null
          closed_by: string | null
          id: string
          month_no: number
          role: string
          starts_on: string
          theme: string
          year_id: string
        }
        Insert: {
          closed_at?: string | null
          closed_by?: string | null
          id?: string
          month_no: number
          role: string
          starts_on: string
          theme: string
          year_id: string
        }
        Update: {
          closed_at?: string | null
          closed_by?: string | null
          id?: string
          month_no?: number
          role?: string
          starts_on?: string
          theme?: string
          year_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "school_year_months_closed_by_fkey"
            columns: ["closed_by"]
            isOneToOne: false
            referencedRelation: "team_members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "school_year_months_year_id_fkey"
            columns: ["year_id"]
            isOneToOne: false
            referencedRelation: "school_years"
            referencedColumns: ["id"]
          },
        ]
      }
      school_years: {
        Row: {
          account_owner_id: string | null
          client_id: string
          completed_at: string | null
          created_at: string
          id: string
          open_days: string[]
          planned_at: string
          planned_by: string | null
          planning_answers: Json
          started_on: string
          template_id: string
          updated_at: string
        }
        Insert: {
          account_owner_id?: string | null
          client_id: string
          completed_at?: string | null
          created_at?: string
          id?: string
          open_days?: string[]
          planned_at?: string
          planned_by?: string | null
          planning_answers?: Json
          started_on: string
          template_id: string
          updated_at?: string
        }
        Update: {
          account_owner_id?: string | null
          client_id?: string
          completed_at?: string | null
          created_at?: string
          id?: string
          open_days?: string[]
          planned_at?: string
          planned_by?: string | null
          planning_answers?: Json
          started_on?: string
          template_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "school_years_account_owner_id_fkey"
            columns: ["account_owner_id"]
            isOneToOne: false
            referencedRelation: "team_members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "school_years_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "school_years_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "v_foundations_coverage"
            referencedColumns: ["client_id"]
          },
          {
            foreignKeyName: "school_years_planned_by_fkey"
            columns: ["planned_by"]
            isOneToOne: false
            referencedRelation: "team_members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "school_years_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "pipeline_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      scopes: {
        Row: {
          ai_context_snapshot: string | null
          ai_drafted: boolean
          brief_id: string
          created_at: string
          enhanced_prose: string | null
          id: string
          in_scope_md: string | null
          locked_at: string | null
          locked_by: string | null
          open_questions_md: string | null
          out_of_scope_md: string | null
          scope_type: string | null
          updated_at: string
        }
        Insert: {
          ai_context_snapshot?: string | null
          ai_drafted?: boolean
          brief_id: string
          created_at?: string
          enhanced_prose?: string | null
          id?: string
          in_scope_md?: string | null
          locked_at?: string | null
          locked_by?: string | null
          open_questions_md?: string | null
          out_of_scope_md?: string | null
          scope_type?: string | null
          updated_at?: string
        }
        Update: {
          ai_context_snapshot?: string | null
          ai_drafted?: boolean
          brief_id?: string
          created_at?: string
          enhanced_prose?: string | null
          id?: string
          in_scope_md?: string | null
          locked_at?: string | null
          locked_by?: string | null
          open_questions_md?: string | null
          out_of_scope_md?: string | null
          scope_type?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "scopes_brief_id_fkey"
            columns: ["brief_id"]
            isOneToOne: true
            referencedRelation: "briefs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "scopes_locked_by_fkey"
            columns: ["locked_by"]
            isOneToOne: false
            referencedRelation: "team_members"
            referencedColumns: ["id"]
          },
        ]
      }
      service_children: {
        Row: {
          child_id: string
          created_at: string
          ordinal: number
          parent_id: string
          quantity: number
        }
        Insert: {
          child_id: string
          created_at?: string
          ordinal: number
          parent_id: string
          quantity?: number
        }
        Update: {
          child_id?: string
          created_at?: string
          ordinal?: number
          parent_id?: string
          quantity?: number
        }
        Relationships: [
          {
            foreignKeyName: "service_children_child_id_fkey"
            columns: ["child_id"]
            isOneToOne: false
            referencedRelation: "service_totals"
            referencedColumns: ["service_id"]
          },
          {
            foreignKeyName: "service_children_child_id_fkey"
            columns: ["child_id"]
            isOneToOne: false
            referencedRelation: "services"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "service_children_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "service_totals"
            referencedColumns: ["service_id"]
          },
          {
            foreignKeyName: "service_children_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "services"
            referencedColumns: ["id"]
          },
        ]
      }
      services: {
        Row: {
          checklist_items: string[]
          clickup_work_stream: string | null
          code: string | null
          completion_definition: string | null
          created_at: string
          default_due_days: number | null
          id: string
          included_revisions: string | null
          is_deliverable: boolean
          is_productized: boolean
          name: string
          notes: string | null
          owner_role: string | null
          percentage_value: number | null
          pricing_model: string
          primary_team_member_id: string | null
          procedure_id: string | null
          rule_id: string | null
          scope_definition: string | null
          sell_price_cents: number
          status: string
          trigger_to_start: string | null
          unit_of_sale: string | null
          updated_at: string
          xero_item_code: string | null
        }
        Insert: {
          checklist_items?: string[]
          clickup_work_stream?: string | null
          code?: string | null
          completion_definition?: string | null
          created_at?: string
          default_due_days?: number | null
          id?: string
          included_revisions?: string | null
          is_deliverable?: boolean
          is_productized?: boolean
          name: string
          notes?: string | null
          owner_role?: string | null
          percentage_value?: number | null
          pricing_model: string
          primary_team_member_id?: string | null
          procedure_id?: string | null
          rule_id?: string | null
          scope_definition?: string | null
          sell_price_cents?: number
          status?: string
          trigger_to_start?: string | null
          unit_of_sale?: string | null
          updated_at?: string
          xero_item_code?: string | null
        }
        Update: {
          checklist_items?: string[]
          clickup_work_stream?: string | null
          code?: string | null
          completion_definition?: string | null
          created_at?: string
          default_due_days?: number | null
          id?: string
          included_revisions?: string | null
          is_deliverable?: boolean
          is_productized?: boolean
          name?: string
          notes?: string | null
          owner_role?: string | null
          percentage_value?: number | null
          pricing_model?: string
          primary_team_member_id?: string | null
          procedure_id?: string | null
          rule_id?: string | null
          scope_definition?: string | null
          sell_price_cents?: number
          status?: string
          trigger_to_start?: string | null
          unit_of_sale?: string | null
          updated_at?: string
          xero_item_code?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "services_primary_team_member_id_fkey"
            columns: ["primary_team_member_id"]
            isOneToOne: false
            referencedRelation: "team_members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "services_rule_id_fkey"
            columns: ["rule_id"]
            isOneToOne: false
            referencedRelation: "rules"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "services_xero_item_code_fkey"
            columns: ["xero_item_code"]
            isOneToOne: false
            referencedRelation: "xero_items"
            referencedColumns: ["code"]
          },
        ]
      }
      settings: {
        Row: {
          account_manager_email: string
          anthropic_enabled: boolean
          anthropic_model: string
          approval_program_base_url: string | null
          blended_hourly_rate_zar: number
          clickup_clients_space_id: string | null
          clickup_enabled: boolean
          clickup_internal_list_id: string | null
          clickup_workspace_id: string | null
          default_pipeline_template_id: string | null
          id: number
          inbound_email_secret: string | null
          productivity_goal_points: number
          standard_point_rate_cents: number | null
          unallocated_ai_clickup_task_id: string | null
          updated_at: string
          waiting_on_client_statuses: string[]
          xero_enabled: boolean
          xero_oauth_tokens: Json | null
          zar_per_point: number
        }
        Insert: {
          account_manager_email?: string
          anthropic_enabled?: boolean
          anthropic_model?: string
          approval_program_base_url?: string | null
          blended_hourly_rate_zar?: number
          clickup_clients_space_id?: string | null
          clickup_enabled?: boolean
          clickup_internal_list_id?: string | null
          clickup_workspace_id?: string | null
          default_pipeline_template_id?: string | null
          id?: number
          inbound_email_secret?: string | null
          productivity_goal_points?: number
          standard_point_rate_cents?: number | null
          unallocated_ai_clickup_task_id?: string | null
          updated_at?: string
          waiting_on_client_statuses?: string[]
          xero_enabled?: boolean
          xero_oauth_tokens?: Json | null
          zar_per_point?: number
        }
        Update: {
          account_manager_email?: string
          anthropic_enabled?: boolean
          anthropic_model?: string
          approval_program_base_url?: string | null
          blended_hourly_rate_zar?: number
          clickup_clients_space_id?: string | null
          clickup_enabled?: boolean
          clickup_internal_list_id?: string | null
          clickup_workspace_id?: string | null
          default_pipeline_template_id?: string | null
          id?: number
          inbound_email_secret?: string | null
          productivity_goal_points?: number
          standard_point_rate_cents?: number | null
          unallocated_ai_clickup_task_id?: string | null
          updated_at?: string
          waiting_on_client_statuses?: string[]
          xero_enabled?: boolean
          xero_oauth_tokens?: Json | null
          zar_per_point?: number
        }
        Relationships: [
          {
            foreignKeyName: "settings_default_pipeline_template_id_fkey"
            columns: ["default_pipeline_template_id"]
            isOneToOne: false
            referencedRelation: "pipeline_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      sow_documents: {
        Row: {
          body: Json
          brief_id: string | null
          client_id: string | null
          created_at: string
          id: string
          quote_id: string | null
          rendered_pdf_url: string | null
          schema_version: number
          status: string
          template_id: string | null
          title: string
          updated_at: string
          variable_overrides: Json
        }
        Insert: {
          body?: Json
          brief_id?: string | null
          client_id?: string | null
          created_at?: string
          id?: string
          quote_id?: string | null
          rendered_pdf_url?: string | null
          schema_version?: number
          status?: string
          template_id?: string | null
          title?: string
          updated_at?: string
          variable_overrides?: Json
        }
        Update: {
          body?: Json
          brief_id?: string | null
          client_id?: string | null
          created_at?: string
          id?: string
          quote_id?: string | null
          rendered_pdf_url?: string | null
          schema_version?: number
          status?: string
          template_id?: string | null
          title?: string
          updated_at?: string
          variable_overrides?: Json
        }
        Relationships: [
          {
            foreignKeyName: "sow_documents_brief_id_fkey"
            columns: ["brief_id"]
            isOneToOne: false
            referencedRelation: "briefs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sow_documents_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sow_documents_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "v_foundations_coverage"
            referencedColumns: ["client_id"]
          },
          {
            foreignKeyName: "sow_documents_quote_id_fkey"
            columns: ["quote_id"]
            isOneToOne: false
            referencedRelation: "quotes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sow_documents_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "sow_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      sow_levels: {
        Row: {
          created_at: string
          id: string
          level_type: string
          name: string
          priority: number
          slug: string
        }
        Insert: {
          created_at?: string
          id?: string
          level_type: string
          name: string
          priority: number
          slug: string
        }
        Update: {
          created_at?: string
          id?: string
          level_type?: string
          name?: string
          priority?: number
          slug?: string
        }
        Relationships: []
      }
      sow_library_items: {
        Row: {
          created_at: string
          id: string
          name: string
          node: Json
          tags: string[]
          type: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          name: string
          node: Json
          tags?: string[]
          type: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          node?: Json
          tags?: string[]
          type?: string
          updated_at?: string
        }
        Relationships: []
      }
      sow_service_areas: {
        Row: {
          created_at: string
          description: string | null
          id: string
          name: string
          sort_order: number
          sow_slug: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          name: string
          sort_order?: number
          sow_slug: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          name?: string
          sort_order?: number
          sow_slug?: string
        }
        Relationships: [
          {
            foreignKeyName: "sow_service_areas_sow_slug_fkey"
            columns: ["sow_slug"]
            isOneToOne: false
            referencedRelation: "master_sows"
            referencedColumns: ["slug"]
          },
        ]
      }
      sow_templates: {
        Row: {
          archived_at: string | null
          body: Json
          created_at: string
          department: string | null
          id: string
          kind: string
          master_sow_slug: string | null
          name: string
          schema_version: number
          slug: string | null
          updated_at: string
        }
        Insert: {
          archived_at?: string | null
          body?: Json
          created_at?: string
          department?: string | null
          id?: string
          kind?: string
          master_sow_slug?: string | null
          name: string
          schema_version?: number
          slug?: string | null
          updated_at?: string
        }
        Update: {
          archived_at?: string | null
          body?: Json
          created_at?: string
          department?: string | null
          id?: string
          kind?: string
          master_sow_slug?: string | null
          name?: string
          schema_version?: number
          slug?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "sow_templates_master_sow_slug_fkey"
            columns: ["master_sow_slug"]
            isOneToOne: false
            referencedRelation: "master_sows"
            referencedColumns: ["slug"]
          },
        ]
      }
      sow_variables: {
        Row: {
          created_at: string
          default_value: Json | null
          enum_options: Json | null
          expression: string | null
          id: string
          key: string
          label: string | null
          scope: string
          template_id: string | null
          type: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          default_value?: Json | null
          enum_options?: Json | null
          expression?: string | null
          id?: string
          key: string
          label?: string | null
          scope: string
          template_id?: string | null
          type: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          default_value?: Json | null
          enum_options?: Json | null
          expression?: string | null
          id?: string
          key?: string
          label?: string | null
          scope?: string
          template_id?: string | null
          type?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "sow_variables_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "sow_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      staff_briefs: {
        Row: {
          approved_at: string | null
          approved_points: number | null
          approved_by: string | null
          auto_approved: boolean
          change_request: string | null
          clickup_list_id: string
          clickup_list_name: string
          clickup_task_id: string | null
          clickup_task_url: string | null
          client_id: string
          created_at: string
          goal: string
          id: string
          is_internal: boolean
          measurable_outcome: string
          owner_notified_at: string | null
          project_id: string | null
          rejected_reason: string | null
          sprint_points: number
          status: string
          submitter_id: string
          success_criteria: string
          system_id: string | null
          task_name: string
          updated_at: string
        }
        Insert: {
          approved_at?: string | null
          approved_points?: number | null
          approved_by?: string | null
          auto_approved?: boolean
          change_request?: string | null
          clickup_list_id: string
          clickup_list_name: string
          clickup_task_id?: string | null
          clickup_task_url?: string | null
          client_id: string
          created_at?: string
          goal: string
          id?: string
          is_internal?: boolean
          measurable_outcome: string
          owner_notified_at?: string | null
          project_id?: string | null
          rejected_reason?: string | null
          sprint_points: number
          status?: string
          submitter_id: string
          success_criteria: string
          system_id?: string | null
          task_name: string
          updated_at?: string
        }
        Update: {
          approved_at?: string | null
          approved_points?: number | null
          approved_by?: string | null
          auto_approved?: boolean
          change_request?: string | null
          clickup_list_id?: string
          clickup_list_name?: string
          clickup_task_id?: string | null
          clickup_task_url?: string | null
          client_id?: string
          created_at?: string
          goal?: string
          id?: string
          is_internal?: boolean
          measurable_outcome?: string
          owner_notified_at?: string | null
          project_id?: string | null
          rejected_reason?: string | null
          sprint_points?: number
          status?: string
          submitter_id?: string
          success_criteria?: string
          system_id?: string | null
          task_name?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "staff_briefs_approved_by_fkey"
            columns: ["approved_by"]
            isOneToOne: false
            referencedRelation: "team_members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "staff_briefs_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "staff_briefs_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "v_foundations_coverage"
            referencedColumns: ["client_id"]
          },
          {
            foreignKeyName: "staff_briefs_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "staff_briefs_submitter_id_fkey"
            columns: ["submitter_id"]
            isOneToOne: false
            referencedRelation: "team_members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "staff_briefs_system_id_fkey"
            columns: ["system_id"]
            isOneToOne: false
            referencedRelation: "system_definitions"
            referencedColumns: ["id"]
          },
        ]
      }
      system_definitions: {
        Row: {
          archived_at: string | null
          band: string | null
          created_at: string
          current_revision_id: string | null
          definition_of_done: string | null
          doc_links: string[]
          exceptions_md: string | null
          expert_id: string | null
          goal_metric: string | null
          goal_statement: string
          id: string
          kind: Database["public"]["Enums"]["system_kind"]
          name: string
          owner_id: string | null
          priority_at: string | null
          recurring_service_id: string | null
          review_due_at: string | null
          service_id: string | null
          time_category_id: string | null
          trigger_text: string | null
          updated_at: string
        }
        Insert: {
          archived_at?: string | null
          band?: string | null
          created_at?: string
          current_revision_id?: string | null
          definition_of_done?: string | null
          doc_links?: string[]
          exceptions_md?: string | null
          expert_id?: string | null
          goal_metric?: string | null
          goal_statement: string
          id?: string
          kind: Database["public"]["Enums"]["system_kind"]
          name: string
          owner_id?: string | null
          priority_at?: string | null
          recurring_service_id?: string | null
          review_due_at?: string | null
          service_id?: string | null
          time_category_id?: string | null
          trigger_text?: string | null
          updated_at?: string
        }
        Update: {
          archived_at?: string | null
          band?: string | null
          created_at?: string
          current_revision_id?: string | null
          definition_of_done?: string | null
          doc_links?: string[]
          exceptions_md?: string | null
          expert_id?: string | null
          goal_metric?: string | null
          goal_statement?: string
          id?: string
          kind?: Database["public"]["Enums"]["system_kind"]
          name?: string
          owner_id?: string | null
          priority_at?: string | null
          recurring_service_id?: string | null
          review_due_at?: string | null
          service_id?: string | null
          time_category_id?: string | null
          trigger_text?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "system_definitions_current_revision_id_fkey"
            columns: ["current_revision_id"]
            isOneToOne: false
            referencedRelation: "system_revisions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "system_definitions_expert_id_fkey"
            columns: ["expert_id"]
            isOneToOne: false
            referencedRelation: "team_members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "system_definitions_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "team_members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "system_definitions_recurring_service_id_fkey"
            columns: ["recurring_service_id"]
            isOneToOne: false
            referencedRelation: "retainer_recurring_services"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "system_definitions_service_id_fkey"
            columns: ["service_id"]
            isOneToOne: false
            referencedRelation: "service_totals"
            referencedColumns: ["service_id"]
          },
          {
            foreignKeyName: "system_definitions_service_id_fkey"
            columns: ["service_id"]
            isOneToOne: false
            referencedRelation: "services"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "system_definitions_time_category_id_fkey"
            columns: ["time_category_id"]
            isOneToOne: false
            referencedRelation: "time_categories"
            referencedColumns: ["id"]
          },
        ]
      }
      system_edges: {
        Row: {
          created_at: string
          id: string
          label: string | null
          source_handle: string | null
          source_step_id: string
          system_id: string
          target_step_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          label?: string | null
          source_handle?: string | null
          source_step_id: string
          system_id: string
          target_step_id: string
        }
        Update: {
          created_at?: string
          id?: string
          label?: string | null
          source_handle?: string | null
          source_step_id?: string
          system_id?: string
          target_step_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "system_edges_source_step_id_fkey"
            columns: ["source_step_id"]
            isOneToOne: false
            referencedRelation: "process_steps"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "system_edges_system_id_fkey"
            columns: ["system_id"]
            isOneToOne: false
            referencedRelation: "system_definitions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "system_edges_target_step_id_fkey"
            columns: ["target_step_id"]
            isOneToOne: false
            referencedRelation: "process_steps"
            referencedColumns: ["id"]
          },
        ]
      }
      system_edges_pre_0123: {
        Row: {
          created_at: string | null
          id: string | null
          label: string | null
          source_handle: string | null
          source_step_id: string | null
          system_id: string | null
          target_step_id: string | null
        }
        Insert: {
          created_at?: string | null
          id?: string | null
          label?: string | null
          source_handle?: string | null
          source_step_id?: string | null
          system_id?: string | null
          target_step_id?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string | null
          label?: string | null
          source_handle?: string | null
          source_step_id?: string | null
          system_id?: string | null
          target_step_id?: string | null
        }
        Relationships: []
      }
      system_revision_approvals: {
        Row: {
          approved_at: string | null
          created_at: string
          id: string
          required: boolean
          revision_id: string
          team_member_id: string
        }
        Insert: {
          approved_at?: string | null
          created_at?: string
          id?: string
          required?: boolean
          revision_id: string
          team_member_id: string
        }
        Update: {
          approved_at?: string | null
          created_at?: string
          id?: string
          required?: boolean
          revision_id?: string
          team_member_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "system_revision_approvals_revision_id_fkey"
            columns: ["revision_id"]
            isOneToOne: false
            referencedRelation: "system_revisions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "system_revision_approvals_team_member_id_fkey"
            columns: ["team_member_id"]
            isOneToOne: false
            referencedRelation: "team_members"
            referencedColumns: ["id"]
          },
        ]
      }
      system_revisions: {
        Row: {
          approved_at: string | null
          approved_by: string | null
          body: Json
          created_at: string
          diff_summary: Json | null
          effective_date: string | null
          id: string
          proposed_at: string | null
          proposed_by: string | null
          reason_for_change: string
          revision: number
          schema_version: number
          state: string
          supersedes_id: string | null
          system_id: string
        }
        Insert: {
          approved_at?: string | null
          approved_by?: string | null
          body: Json
          created_at?: string
          diff_summary?: Json | null
          effective_date?: string | null
          id?: string
          proposed_at?: string | null
          proposed_by?: string | null
          reason_for_change: string
          revision: number
          schema_version?: number
          state: string
          supersedes_id?: string | null
          system_id: string
        }
        Update: {
          approved_at?: string | null
          approved_by?: string | null
          body?: Json
          created_at?: string
          diff_summary?: Json | null
          effective_date?: string | null
          id?: string
          proposed_at?: string | null
          proposed_by?: string | null
          reason_for_change?: string
          revision?: number
          schema_version?: number
          state?: string
          supersedes_id?: string | null
          system_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "system_revisions_approved_by_fkey"
            columns: ["approved_by"]
            isOneToOne: false
            referencedRelation: "team_members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "system_revisions_proposed_by_fkey"
            columns: ["proposed_by"]
            isOneToOne: false
            referencedRelation: "team_members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "system_revisions_supersedes_id_fkey"
            columns: ["supersedes_id"]
            isOneToOne: false
            referencedRelation: "system_revisions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "system_revisions_system_id_fkey"
            columns: ["system_id"]
            isOneToOne: false
            referencedRelation: "system_definitions"
            referencedColumns: ["id"]
          },
        ]
      }
      task_groups: {
        Row: {
          archived_at: string | null
          created_at: string
          description: string | null
          display_order: number
          id: string
          label: string
          label_key: string
          updated_at: string
        }
        Insert: {
          archived_at?: string | null
          created_at?: string
          description?: string | null
          display_order?: number
          id?: string
          label: string
          label_key: string
          updated_at?: string
        }
        Update: {
          archived_at?: string | null
          created_at?: string
          description?: string | null
          display_order?: number
          id?: string
          label?: string
          label_key?: string
          updated_at?: string
        }
        Relationships: []
      }
      team_member_departments: {
        Row: {
          department_id: string
          team_member_id: string
        }
        Insert: {
          department_id: string
          team_member_id: string
        }
        Update: {
          department_id?: string
          team_member_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "team_member_departments_department_id_fkey"
            columns: ["department_id"]
            isOneToOne: false
            referencedRelation: "departments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "team_member_departments_team_member_id_fkey"
            columns: ["team_member_id"]
            isOneToOne: false
            referencedRelation: "team_members"
            referencedColumns: ["id"]
          },
        ]
      }
      team_days_off: {
        Row: {
          created_at: string
          created_by: string | null
          day: string
          fraction: number
          kind: string
          note: string | null
          team_member_id: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          day: string
          fraction?: number
          kind: string
          note?: string | null
          team_member_id: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          day?: string
          fraction?: number
          kind?: string
          note?: string | null
          team_member_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "team_days_off_team_member_id_fkey"
            columns: ["team_member_id"]
            isOneToOne: false
            referencedRelation: "team_members"
            referencedColumns: ["id"]
          },
        ]
      }
      team_members: {
        Row: {
          archived_at: string | null
          auth_user_id: string | null
          clickup_user_id: number | null
          cost_rate_cents: number | null
          created_at: string
          email: string | null
          email_signature: string | null
          email_signature_html: string | null
          full_name: string
          id: string
          primary_department_id: string | null
          role: string
          skills: string[]
          tracking_mode: string
          updated_at: string
        }
        Insert: {
          archived_at?: string | null
          auth_user_id?: string | null
          clickup_user_id?: number | null
          cost_rate_cents?: number | null
          created_at?: string
          email?: string | null
          email_signature?: string | null
          email_signature_html?: string | null
          full_name: string
          id?: string
          primary_department_id?: string | null
          role?: string
          skills?: string[]
          tracking_mode?: string
          updated_at?: string
        }
        Update: {
          archived_at?: string | null
          auth_user_id?: string | null
          clickup_user_id?: number | null
          cost_rate_cents?: number | null
          created_at?: string
          email?: string | null
          email_signature?: string | null
          email_signature_html?: string | null
          full_name?: string
          id?: string
          primary_department_id?: string | null
          role?: string
          skills?: string[]
          tracking_mode?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "team_members_primary_department_id_fkey"
            columns: ["primary_department_id"]
            isOneToOne: false
            referencedRelation: "departments"
            referencedColumns: ["id"]
          },
        ]
      }
      time_categories: {
        Row: {
          archived_at: string | null
          billable: boolean
          client_id: string | null
          created_at: string
          description: string | null
          display_order: number
          group_id: string
          id: string
          is_custom: boolean
          label: string
          label_key: string
          updated_at: string
          weekly_budget_hours: number | null
        }
        Insert: {
          archived_at?: string | null
          billable?: boolean
          client_id?: string | null
          created_at?: string
          description?: string | null
          display_order?: number
          group_id: string
          id?: string
          is_custom?: boolean
          label: string
          label_key: string
          updated_at?: string
          weekly_budget_hours?: number | null
        }
        Update: {
          archived_at?: string | null
          billable?: boolean
          client_id?: string | null
          created_at?: string
          description?: string | null
          display_order?: number
          group_id?: string
          id?: string
          is_custom?: boolean
          label?: string
          label_key?: string
          updated_at?: string
          weekly_budget_hours?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "time_categories_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "time_categories_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "v_foundations_coverage"
            referencedColumns: ["client_id"]
          },
          {
            foreignKeyName: "time_categories_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "task_groups"
            referencedColumns: ["id"]
          },
        ]
      }
      xero_connection: {
        Row: {
          access_token: string
          expires_at: string
          id: string
          refresh_token: string
          tenant_id: string
          tenant_name: string | null
          updated_at: string
        }
        Insert: {
          access_token: string
          expires_at: string
          id?: string
          refresh_token: string
          tenant_id: string
          tenant_name?: string | null
          updated_at?: string
        }
        Update: {
          access_token?: string
          expires_at?: string
          id?: string
          refresh_token?: string
          tenant_id?: string
          tenant_name?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      xero_invoices: {
        Row: {
          amount_cents: number
          client_id: string | null
          created_at: string
          due_date: string | null
          id: string
          invoice_number: string | null
          paid_at: string | null
          project_id: string | null
          quote_id: string | null
          quote_match_confidence: string | null
          status: string
          synced_at: string
          xero_contact_id: string | null
          xero_contact_name: string | null
          xero_invoice_id: string
          amount_net_cents: number | null
          issued_on: string | null
          kind: string
          reference: string | null
          source: string
        }
        Insert: {
          amount_cents?: number
          client_id?: string | null
          created_at?: string
          due_date?: string | null
          id?: string
          invoice_number?: string | null
          paid_at?: string | null
          project_id?: string | null
          quote_id?: string | null
          quote_match_confidence?: string | null
          status: string
          synced_at?: string
          xero_contact_id?: string | null
          xero_contact_name?: string | null
          xero_invoice_id: string
          amount_net_cents: number | null
          issued_on: string | null
          kind: string
          reference: string | null
          source: string
        }
        Update: {
          amount_cents?: number
          client_id?: string | null
          created_at?: string
          due_date?: string | null
          id?: string
          invoice_number?: string | null
          paid_at?: string | null
          project_id?: string | null
          quote_id?: string | null
          quote_match_confidence?: string | null
          status?: string
          synced_at?: string
          xero_contact_id?: string | null
          xero_contact_name?: string | null
          xero_invoice_id?: string
          amount_net_cents?: number | null
          issued_on?: string | null
          kind?: string
          reference?: string | null
          source?: string
        }
        Relationships: [
          {
            foreignKeyName: "xero_invoices_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "xero_invoices_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "v_foundations_coverage"
            referencedColumns: ["client_id"]
          },
          {
            foreignKeyName: "xero_invoices_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "xero_invoices_quote_id_fkey"
            columns: ["quote_id"]
            isOneToOne: false
            referencedRelation: "quotes"
            referencedColumns: ["id"]
          },
        ]
      }
      xero_items: {
        Row: {
          code: string
          created_at: string
          name: string
          sales_unit_price_cents: number
          status: string
          updated_at: string
        }
        Insert: {
          code: string
          created_at?: string
          name: string
          sales_unit_price_cents?: number
          status?: string
          updated_at?: string
        }
        Update: {
          code?: string
          created_at?: string
          name?: string
          sales_unit_price_cents?: number
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      retainer_templates: {
        Row: {
          archived_at: string | null
          created_at: string
          created_by: string | null
          id: string
          is_internal: boolean
          name: string
          notes: string | null
        }
        Insert: {
          archived_at?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          is_internal?: boolean
          name: string
          notes?: string | null
        }
        Update: {
          archived_at?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          is_internal?: boolean
          name?: string
          notes?: string | null
        }
        Relationships: []
      }
      retainer_template_services: {
        Row: {
          cadence: string
          checklist_items: string[]
          id: string
          is_live_eligible: boolean
          label_as_task_name: boolean
          occurrence_due_days: number[]
          occurrence_labels: string[]
          occurrence_start_days: number[]
          occurrences_per_month: number
          points_per_occurrence: number
          recur_weekday: number | null
          roll_up_monthly: boolean
          service_id: string
          sort_order: number
          task_description: string | null
          template_id: string
        }
        Insert: {
          cadence?: string
          checklist_items?: string[]
          id?: string
          is_live_eligible?: boolean
          label_as_task_name?: boolean
          occurrence_due_days?: number[]
          occurrence_labels?: string[]
          occurrence_start_days?: number[]
          occurrences_per_month: number
          points_per_occurrence: number
          recur_weekday?: number | null
          roll_up_monthly?: boolean
          service_id: string
          sort_order?: number
          task_description?: string | null
          template_id: string
        }
        Update: {
          cadence?: string
          checklist_items?: string[]
          id?: string
          is_live_eligible?: boolean
          label_as_task_name?: boolean
          occurrence_due_days?: number[]
          occurrence_labels?: string[]
          occurrence_start_days?: number[]
          occurrences_per_month?: number
          points_per_occurrence?: number
          recur_weekday?: number | null
          roll_up_monthly?: boolean
          service_id?: string
          sort_order?: number
          task_description?: string | null
          template_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "retainer_template_services_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "retainer_templates"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "retainer_template_services_service_id_fkey"
            columns: ["service_id"]
            isOneToOne: false
            referencedRelation: "services"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      retainer_recurring_delivery: {
        Row: {
          actual_hours: number | null
          clickup_task_id: string | null
          closed_at: string | null
          closed_month: string | null
          is_closed: boolean | null
          month: string | null
          period_start: string | null
          planned_hours: number | null
          points: number | null
          project_id: string | null
        }
        Relationships: [
          {
            foreignKeyName: "provisioned_tasks_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      client_pipeline_schedule: {
        Row: {
          client_id: string | null
          completed_at: string | null
          id: string | null
          label: string | null
          month_no: number | null
          shows_on: string | null
          side: string | null
          theme: string | null
        }
        Relationships: [
          {
            foreignKeyName: "school_years_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "school_years_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "v_foundations_coverage"
            referencedColumns: ["client_id"]
          },
        ]
      }
      results_linked_tasks: {
        Row: {
          client_id: string | null
          day: number | null
          done_at: string | null
          effective_date: string | null
          label: string | null
          month: number | null
          row_id: string | null
          side: string | null
          state: string | null
          task_id: string | null
          year: number | null
          year_id: string | null
        }
        Relationships: [
          {
            foreignKeyName: "results_task_links_row_id_fkey"
            columns: ["row_id"]
            isOneToOne: false
            referencedRelation: "results_rows"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "results_task_links_school_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: true
            referencedRelation: "school_tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      actuals_intervals: {
        Row: {
          billable: boolean | null
          clickup_task_id: string | null
          clickup_user_id: number | null
          client_id: string | null
          entry_id: string | null
          entry_start: string | null
          hours: number | null
          ongoing_task_id: string | null
          project_id: string | null
          source: string | null
          task_name: string | null
          team_member_id: string | null
        }
        Relationships: []
      }
      client_meeting_hours: {
        Row: {
          client_id: string | null
          meeting_type: string | null
          meetings: number | null
          month: string | null
          participant_slots: number | null
          person_hours: number | null
          project_id: string | null
          source: string | null
        }
        Relationships: [
          {
            foreignKeyName: "internal_meetings_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "internal_meetings_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "v_foundations_coverage"
            referencedColumns: ["client_id"]
          },
          {
            foreignKeyName: "internal_meetings_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      live_actuals_by_period: {
        Row: {
          billable: boolean | null
          clickup_task_id: string | null
          client_id: string | null
          department_id: string | null
          entry_id: string | null
          entry_start: string | null
          hours: number | null
          team_member_id: string | null
          time_category_id: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ongoing_tasks_time_category_id_fkey"
            columns: ["time_category_id"]
            isOneToOne: false
            referencedRelation: "time_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "team_members_primary_department_id_fkey"
            columns: ["department_id"]
            isOneToOne: false
            referencedRelation: "departments"
            referencedColumns: ["id"]
          },
        ]
      }
      meeting_participants: {
        Row: {
          meeting_id: string | null
          response_status: string | null
          team_member_id: string | null
        }
        Relationships: []
      }
      ongoing_actuals_current: {
        Row: {
          time_entries: Json | null
          clickup_task_id: string | null
          cumulative_hours: number | null
          ongoing_task_id: string | null
          synced_at: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ongoing_actuals_ongoing_task_id_fkey"
            columns: ["ongoing_task_id"]
            isOneToOne: false
            referencedRelation: "ongoing_tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      process_step_handoffs: {
        Row: {
          from_completed_at: string | null
          from_ordinal: number | null
          from_step_id: string | null
          from_title: string | null
          handoff_hours: number | null
          project_id: string | null
          to_started_at: string | null
          to_step_id: string | null
          to_title: string | null
        }
        Relationships: [
          {
            foreignKeyName: "process_step_instances_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      project_actuals_current: {
        Row: {
          actual_hours: number | null
          clickup_task_id: string | null
          cost_cents: number | null
          dept_id: string | null
          id: string | null
          planned_hours: number | null
          project_id: string | null
          recorded_at: string | null
          status_at_sync: string | null
          synced_at: string | null
          task_name: string | null
          time_entries: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "project_actuals_dept_id_fkey"
            columns: ["dept_id"]
            isOneToOne: false
            referencedRelation: "departments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_actuals_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      project_task_rollup: {
        Row: {
          actual_hours: number | null
          clickup_task_id: string | null
          closed_at: string | null
          cost_cents: number | null
          last_seen_at: string | null
          project_id: string | null
          status_at_sync: string | null
          task_name: string | null
        }
        Relationships: [
          {
            foreignKeyName: "project_actuals_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      service_allocation_resolved: {
        Row: {
          department_id: string | null
          hours: number | null
          pct: number | null
          price_share_cents: number | null
          service_id: string | null
        }
        Relationships: []
      }
      service_totals: {
        Row: {
          service_id: string | null
          total_hours: number | null
          total_price_cents: number | null
        }
        Relationships: []
      }
      system_handoffs: {
        Row: {
          created_at: string | null
          id: string | null
          is_handoff: boolean | null
          label: string | null
          source_step_id: string | null
          system_id: string | null
          target_step_id: string | null
        }
        Relationships: [
          {
            foreignKeyName: "system_edges_source_step_id_fkey"
            columns: ["source_step_id"]
            isOneToOne: false
            referencedRelation: "process_steps"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "system_edges_system_id_fkey"
            columns: ["system_id"]
            isOneToOne: false
            referencedRelation: "system_definitions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "system_edges_target_step_id_fkey"
            columns: ["target_step_id"]
            isOneToOne: false
            referencedRelation: "process_steps"
            referencedColumns: ["id"]
          },
        ]
      }
      v_foundations_coverage: {
        Row: {
          baseline_label: string | null
          baseline_list_id: string | null
          clickup_folder_id: string | null
          clickup_list_id: string | null
          client_id: string | null
          client_name: string | null
          display_order: number | null
          group_id: string | null
          has_list: boolean | null
          short_name: string | null
          tasks_created: number | null
          tasks_total: number | null
        }
        Relationships: [
          {
            foreignKeyName: "baseline_lists_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "task_groups"
            referencedColumns: ["id"]
          },
        ]
      }
      v_sprint_actuals: {
        Row: {
          actual_id: string | null
          clickup_task_id: string | null
          project_id: string | null
          recorded_at: string | null
          sprint_points: number | null
          synced_at: string | null
        }
        Relationships: [
          {
            foreignKeyName: "project_actuals_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      update_school_task: {
        Args: {
          p_apply_to_template?: boolean
          p_assignee_id: string | null
          p_department_id: string | null
          p_description: string | null
          p_est_hours: number | null
          p_label: string
          p_plan_group: string | null
          p_plan_row: string | null
          p_task_id: string
        }
        Returns: undefined
      }
      close_school_year_month: {
        Args: { p_month_no: number; p_year_id: string }
        Returns: undefined
      }
      create_school_year: {
        Args: {
          p_account_owner_id: string
          p_answers: Json
          p_client_id: string
          p_months: Json
          p_open_days: string[]
          p_started_on: string
          p_tasks: Json
          p_template_id: string
        }
        Returns: string
      }
      current_team_member_id: { Args: never; Returns: string }
      current_team_member_role: { Args: never; Returns: string }
      duplicate_system: { Args: { p_system_id: string }; Returns: string }
      generate_project_code: { Args: never; Returns: string }
      get_direct_multiplier: {
        Args: { p_end: string; p_logged_by?: string; p_start: string }
        Returns: {
          ai_cost_zar: number
          ai_session_hours: number
          display_name: string
          human_hours: number
          logged_by: string
        }[]
      }
      is_meeting_attendee: { Args: { p_meeting_id: string }; Returns: boolean }
      is_own_team_member_row: {
        Args: { m: Database["public"]["Tables"]["team_members"]["Row"] }
        Returns: boolean
      }
      normalise_git_remote: { Args: { remote: string }; Returns: string }
      open_step_slot: { Args: { p_step_id: string }; Returns: number }
      publish_system_revision: {
        Args: { p_revision_id: string }
        Returns: undefined
      }
      queue_pending_client: {
        Args: { p_domain: string; p_sender: string; p_subject: string }
        Returns: {
          id: string
          seen_count: number
        }[]
      }
      queue_pending_sender: {
        Args: {
          p_client_id: string
          p_email: string
          p_sample_brief_id: string
          p_sample_subject: string
        }
        Returns: undefined
      }
      reopen_school_year_month: {
        Args: { p_month_no: number; p_year_id: string }
        Returns: undefined
      }
      replan_school_year: {
        Args: {
          p_answers: Json
          p_months: Json
          p_open_days: string[]
          p_tasks: Json
          p_year_id: string
        }
        Returns: undefined
      }
      resolve_project_for_repo: {
        Args: { remote: string }
        Returns: {
          calculator_project_id: string
          clickup_list_id: string
          clickup_parent_task_id: string
          project_code: string
          project_name: string
        }[]
      }
      resolve_sow_clause: {
        Args: {
          p_clause_key: string
          p_client_id?: string
          p_project_id?: string
          p_service_id?: string
        }
        Returns: Json
      }
      schedule_school_year_month: {
        Args: { p_month_no: number; p_year_id: string }
        Returns: undefined
      }
      system_revision_back_to_draft: {
        Args: { p_revision_id: string }
        Returns: undefined
      }
      tracked_by_user_task: {
        Args: { p_end: string; p_start: string }
        Returns: {
          clickup_user_id: number
          clickup_task_id: string | null
          task_name: string | null
          hours: number
        }[]
      }
      tracked_hours_by_task_month: {
        Args: { p_end: string; p_start: string }
        Returns: {
          clickup_task_id: string
          month: string
          hours: number
        }[]
      }
    }
    Enums: {
      brief_source: "email" | "manual" | "gmail_relay"
      brief_status:
        | "new"
        | "triaged"
        | "spam"
        | "needs_info"
        | "scoped"
        | "quoted"
        | "accepted"
        | "rejected"
        | "archived"
        | "briefed"
      materialise_mode: "task" | "checklist_item" | "none"
      project_status: "in_progress" | "completed" | "cancelled" | "archived"
      quote_status: "draft" | "sent" | "accepted" | "rejected" | "superseded"
      recurrence_interval: "weekly" | "biweekly" | "monthly" | "quarterly"
      recurrence_mode: "none" | "project" | "per_service"
      sender_rule_mode: "allow" | "block"
      system_kind:
        | "service"
        | "recurring"
        | "internal"
        | "reference"
        | "policy"
        | "process"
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
    Enums: {
      brief_source: ["email", "manual", "gmail_relay"],
      brief_status: [
        "new",
        "triaged",
        "spam",
        "needs_info",
        "scoped",
        "quoted",
        "accepted",
        "rejected",
        "archived",
        "briefed",
      ],
      materialise_mode: ["task", "checklist_item", "none"],
      project_status: ["in_progress", "completed", "cancelled", "archived"],
      quote_status: ["draft", "sent", "accepted", "rejected", "superseded"],
      recurrence_interval: ["weekly", "biweekly", "monthly", "quarterly"],
      recurrence_mode: ["none", "project", "per_service"],
      sender_rule_mode: ["allow", "block"],
      system_kind: [
        "service",
        "recurring",
        "internal",
        "reference",
        "policy",
        "process",
      ],
    },
  },
} as const
