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
    PostgrestVersion: "12.2.3 (519615d)"
  }
  public: {
    Tables: {
      advice_notifications: {
        Row: {
          advice_request_id: string
          created_at: string
          id: string
          is_read: boolean
          notification_type: string
          user_id: string
        }
        Insert: {
          advice_request_id: string
          created_at?: string
          id?: string
          is_read?: boolean
          notification_type: string
          user_id: string
        }
        Update: {
          advice_request_id?: string
          created_at?: string
          id?: string
          is_read?: boolean
          notification_type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "advice_notifications_advice_request_id_fkey"
            columns: ["advice_request_id"]
            isOneToOne: false
            referencedRelation: "advice_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      advice_requests: {
        Row: {
          advice_response: string | null
          advisor_user_id: string
          answered_at: string | null
          created_at: string
          id: string
          request_message: string | null
          requesting_user_id: string
          status: Database["public"]["Enums"]["advice_request_status"]
          task_id: string
          workflow_instance_id: string
        }
        Insert: {
          advice_response?: string | null
          advisor_user_id: string
          answered_at?: string | null
          created_at?: string
          id?: string
          request_message?: string | null
          requesting_user_id: string
          status?: Database["public"]["Enums"]["advice_request_status"]
          task_id: string
          workflow_instance_id: string
        }
        Update: {
          advice_response?: string | null
          advisor_user_id?: string
          answered_at?: string | null
          created_at?: string
          id?: string
          request_message?: string | null
          requesting_user_id?: string
          status?: Database["public"]["Enums"]["advice_request_status"]
          task_id?: string
          workflow_instance_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "advice_requests_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "workflow_tasks"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "advice_requests_workflow_instance_id_fkey"
            columns: ["workflow_instance_id"]
            isOneToOne: false
            referencedRelation: "workflow_instances"
            referencedColumns: ["id"]
          },
        ]
      }
      companies: {
        Row: {
          created_at: string | null
          id: string
          is_active: boolean | null
          logo_url: string | null
          name: string
          settings: Json | null
          slug: string
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          logo_url?: string | null
          name: string
          settings?: Json | null
          slug: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          logo_url?: string | null
          name?: string
          settings?: Json | null
          slug?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      company_admins: {
        Row: {
          company_id: string
          created_at: string | null
          id: string
          user_id: string
        }
        Insert: {
          company_id: string
          created_at?: string | null
          id?: string
          user_id: string
        }
        Update: {
          company_id?: string
          created_at?: string | null
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "company_admins_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      company_api_keys: {
        Row: {
          api_key: string
          company_id: string
          created_at: string
          created_by: string | null
          id: string
          is_active: boolean | null
          last_used_at: string | null
          name: string
          updated_at: string
        }
        Insert: {
          api_key: string
          company_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          is_active?: boolean | null
          last_used_at?: string | null
          name: string
          updated_at?: string
        }
        Update: {
          api_key?: string
          company_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          is_active?: boolean | null
          last_used_at?: string | null
          name?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "company_api_keys_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      departments: {
        Row: {
          company_id: string | null
          created_at: string
          description: string | null
          id: string
          name: string
          updated_at: string
          workflow_id: string | null
        }
        Insert: {
          company_id?: string | null
          created_at?: string
          description?: string | null
          id?: string
          name: string
          updated_at?: string
          workflow_id?: string | null
        }
        Update: {
          company_id?: string | null
          created_at?: string
          description?: string | null
          id?: string
          name?: string
          updated_at?: string
          workflow_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "departments_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "departments_workflow_id_fkey"
            columns: ["workflow_id"]
            isOneToOne: false
            referencedRelation: "workflows"
            referencedColumns: ["id"]
          },
        ]
      }
      document_activities: {
        Row: {
          activity_type: string
          company_id: string | null
          created_at: string
          created_by: string | null
          description: string | null
          id: string
          metadata: Json | null
          task_id: string | null
          title: string
          workflow_instance_id: string | null
        }
        Insert: {
          activity_type: string
          company_id?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          metadata?: Json | null
          task_id?: string | null
          title: string
          workflow_instance_id?: string | null
        }
        Update: {
          activity_type?: string
          company_id?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          metadata?: Json | null
          task_id?: string | null
          title?: string
          workflow_instance_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "document_activities_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "document_activities_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "workflow_tasks"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "document_activities_workflow_instance_id_fkey"
            columns: ["workflow_instance_id"]
            isOneToOne: false
            referencedRelation: "workflow_instances"
            referencedColumns: ["id"]
          },
        ]
      }
      email_credentials: {
        Row: {
          client_id: string
          client_secret: string
          company_id: string | null
          created_at: string
          id: string
          inbox_folder: string | null
          sender_email: string
          tenant_id: string
          updated_at: string
        }
        Insert: {
          client_id: string
          client_secret: string
          company_id?: string | null
          created_at?: string
          id?: string
          inbox_folder?: string | null
          sender_email: string
          tenant_id: string
          updated_at?: string
        }
        Update: {
          client_id?: string
          client_secret?: string
          company_id?: string | null
          created_at?: string
          id?: string
          inbox_folder?: string | null
          sender_email?: string
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "email_credentials_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          company_id: string | null
          created_at: string | null
          email: string
          first_name: string | null
          id: string
          last_name: string | null
          logo_url: string | null
          updated_at: string | null
          user_id: string
        }
        Insert: {
          company_id?: string | null
          created_at?: string | null
          email: string
          first_name?: string | null
          id?: string
          last_name?: string | null
          logo_url?: string | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          company_id?: string | null
          created_at?: string | null
          email?: string
          first_name?: string | null
          id?: string
          last_name?: string | null
          logo_url?: string | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "profiles_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      sent_emails: {
        Row: {
          body: string | null
          company_id: string | null
          created_at: string
          id: string
          message_id: string | null
          recipient_email: string
          sent_at: string
          sent_by: string | null
          subject: string
          task_id: string | null
          workflow_instance_id: string | null
        }
        Insert: {
          body?: string | null
          company_id?: string | null
          created_at?: string
          id?: string
          message_id?: string | null
          recipient_email: string
          sent_at?: string
          sent_by?: string | null
          subject: string
          task_id?: string | null
          workflow_instance_id?: string | null
        }
        Update: {
          body?: string | null
          company_id?: string | null
          created_at?: string
          id?: string
          message_id?: string | null
          recipient_email?: string
          sent_at?: string
          sent_by?: string | null
          subject?: string
          task_id?: string | null
          workflow_instance_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "sent_emails_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sent_emails_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "workflow_tasks"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sent_emails_workflow_instance_id_fkey"
            columns: ["workflow_instance_id"]
            isOneToOne: false
            referencedRelation: "workflow_instances"
            referencedColumns: ["id"]
          },
        ]
      }
      sql_server_config: {
        Row: {
          company_id: string | null
          created_at: string
          database_name: string
          enabled: boolean | null
          id: string
          password: string
          server: string
          updated_at: string
          username: string
        }
        Insert: {
          company_id?: string | null
          created_at?: string
          database_name: string
          enabled?: boolean | null
          id?: string
          password: string
          server: string
          updated_at?: string
          username: string
        }
        Update: {
          company_id?: string | null
          created_at?: string
          database_name?: string
          enabled?: boolean | null
          id?: string
          password?: string
          server?: string
          updated_at?: string
          username?: string
        }
        Relationships: [
          {
            foreignKeyName: "sql_server_config_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      step_rules: {
        Row: {
          compound_conditions: Json | null
          compound_workflow_conditions: Json | null
          condition_operator: string | null
          condition_value: string
          condition_xpath: string
          created_at: string
          id: string
          rule_order: number
          rule_type: Database["public"]["Enums"]["rule_type_enum"] | null
          step_id: string
          target_department_id: string | null
          target_step_id: string | null
          workflow_condition: string | null
        }
        Insert: {
          compound_conditions?: Json | null
          compound_workflow_conditions?: Json | null
          condition_operator?: string | null
          condition_value: string
          condition_xpath: string
          created_at?: string
          id?: string
          rule_order: number
          rule_type?: Database["public"]["Enums"]["rule_type_enum"] | null
          step_id: string
          target_department_id?: string | null
          target_step_id?: string | null
          workflow_condition?: string | null
        }
        Update: {
          compound_conditions?: Json | null
          compound_workflow_conditions?: Json | null
          condition_operator?: string | null
          condition_value?: string
          condition_xpath?: string
          created_at?: string
          id?: string
          rule_order?: number
          rule_type?: Database["public"]["Enums"]["rule_type_enum"] | null
          step_id?: string
          target_department_id?: string | null
          target_step_id?: string | null
          workflow_condition?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "step_rules_step_id_fkey"
            columns: ["step_id"]
            isOneToOne: false
            referencedRelation: "workflow_steps"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "step_rules_target_department_id_fkey"
            columns: ["target_department_id"]
            isOneToOne: false
            referencedRelation: "departments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "step_rules_target_step_id_fkey"
            columns: ["target_step_id"]
            isOneToOne: false
            referencedRelation: "workflow_steps"
            referencedColumns: ["id"]
          },
        ]
      }
      task_notifications: {
        Row: {
          created_at: string
          id: string
          is_read: boolean
          message: string | null
          notification_type: string
          task_id: string | null
          title: string
          user_id: string
          workflow_instance_id: string | null
        }
        Insert: {
          created_at?: string
          id?: string
          is_read?: boolean
          message?: string | null
          notification_type: string
          task_id?: string | null
          title: string
          user_id: string
          workflow_instance_id?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          is_read?: boolean
          message?: string | null
          notification_type?: string
          task_id?: string | null
          title?: string
          user_id?: string
          workflow_instance_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "task_notifications_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "workflow_tasks"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "task_notifications_workflow_instance_id_fkey"
            columns: ["workflow_instance_id"]
            isOneToOne: false
            referencedRelation: "workflow_instances"
            referencedColumns: ["id"]
          },
        ]
      }
      user_departments: {
        Row: {
          company_id: string | null
          created_at: string
          department_id: string
          id: string
          role: string
          user_id: string
        }
        Insert: {
          company_id?: string | null
          created_at?: string
          department_id: string
          id?: string
          role?: string
          user_id: string
        }
        Update: {
          company_id?: string | null
          created_at?: string
          department_id?: string
          id?: string
          role?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_departments_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_departments_department_id_fkey"
            columns: ["department_id"]
            isOneToOne: false
            referencedRelation: "departments"
            referencedColumns: ["id"]
          },
        ]
      }
      user_invitations: {
        Row: {
          accepted_at: string | null
          company_id: string
          created_at: string
          email: string
          expires_at: string
          id: string
          invited_by: string
          status: string
          token: string
        }
        Insert: {
          accepted_at?: string | null
          company_id: string
          created_at?: string
          email: string
          expires_at?: string
          id?: string
          invited_by: string
          status?: string
          token?: string
        }
        Update: {
          accepted_at?: string | null
          company_id?: string
          created_at?: string
          email?: string
          expires_at?: string
          id?: string
          invited_by?: string
          status?: string
          token?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_invitations_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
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
      workflow_instances: {
        Row: {
          company_id: string | null
          completed_at: string | null
          created_at: string
          created_by: string | null
          current_step_id: string | null
          document_data: Json | null
          exported_at: string | null
          exported_to_docflowuit: boolean | null
          id: string
          started_at: string | null
          started_by: string | null
          status: Database["public"]["Enums"]["instance_status_enum"]
          updated_at: string
          workflow_id: string
        }
        Insert: {
          company_id?: string | null
          completed_at?: string | null
          created_at?: string
          created_by?: string | null
          current_step_id?: string | null
          document_data?: Json | null
          exported_at?: string | null
          exported_to_docflowuit?: boolean | null
          id?: string
          started_at?: string | null
          started_by?: string | null
          status?: Database["public"]["Enums"]["instance_status_enum"]
          updated_at?: string
          workflow_id: string
        }
        Update: {
          company_id?: string | null
          completed_at?: string | null
          created_at?: string
          created_by?: string | null
          current_step_id?: string | null
          document_data?: Json | null
          exported_at?: string | null
          exported_to_docflowuit?: boolean | null
          id?: string
          started_at?: string | null
          started_by?: string | null
          status?: Database["public"]["Enums"]["instance_status_enum"]
          updated_at?: string
          workflow_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "workflow_instances_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "workflow_instances_current_step_id_fkey"
            columns: ["current_step_id"]
            isOneToOne: false
            referencedRelation: "workflow_steps"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "workflow_instances_workflow_id_fkey"
            columns: ["workflow_id"]
            isOneToOne: false
            referencedRelation: "workflows"
            referencedColumns: ["id"]
          },
        ]
      }
      workflow_process_mappings: {
        Row: {
          company_id: string
          created_at: string
          id: string
          process_name: string
          workflow_id: string
        }
        Insert: {
          company_id: string
          created_at?: string
          id?: string
          process_name: string
          workflow_id: string
        }
        Update: {
          company_id?: string
          created_at?: string
          id?: string
          process_name?: string
          workflow_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "workflow_process_mappings_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "workflow_process_mappings_workflow_id_fkey"
            columns: ["workflow_id"]
            isOneToOne: false
            referencedRelation: "workflows"
            referencedColumns: ["id"]
          },
        ]
      }
      workflow_steps: {
        Row: {
          auto_advance: boolean
          created_at: string
          decision_rules: Json | null
          department_id: string | null
          description: string | null
          id: string
          is_start_step: boolean | null
          name: string | null
          position_x: number | null
          position_y: number | null
          requires_approval: boolean
          sla_duration: number | null
          sla_time_unit: string | null
          step_name: string
          step_order: number
          step_type: string | null
          timeout_hours: number | null
          updated_at: string
          workflow_id: string
        }
        Insert: {
          auto_advance?: boolean
          created_at?: string
          decision_rules?: Json | null
          department_id?: string | null
          description?: string | null
          id?: string
          is_start_step?: boolean | null
          name?: string | null
          position_x?: number | null
          position_y?: number | null
          requires_approval?: boolean
          sla_duration?: number | null
          sla_time_unit?: string | null
          step_name: string
          step_order: number
          step_type?: string | null
          timeout_hours?: number | null
          updated_at?: string
          workflow_id: string
        }
        Update: {
          auto_advance?: boolean
          created_at?: string
          decision_rules?: Json | null
          department_id?: string | null
          description?: string | null
          id?: string
          is_start_step?: boolean | null
          name?: string | null
          position_x?: number | null
          position_y?: number | null
          requires_approval?: boolean
          sla_duration?: number | null
          sla_time_unit?: string | null
          step_name?: string
          step_order?: number
          step_type?: string | null
          timeout_hours?: number | null
          updated_at?: string
          workflow_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "workflow_steps_department_id_fkey"
            columns: ["department_id"]
            isOneToOne: false
            referencedRelation: "departments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "workflow_steps_workflow_id_fkey"
            columns: ["workflow_id"]
            isOneToOne: false
            referencedRelation: "workflows"
            referencedColumns: ["id"]
          },
        ]
      }
      workflow_tasks: {
        Row: {
          action_taken: Database["public"]["Enums"]["task_action_enum"] | null
          assigned_at: string
          assigned_department_id: string
          assigned_user_id: string | null
          comments: string | null
          company_id: string | null
          completed_at: string | null
          created_at: string
          expires_at: string | null
          id: string
          status: Database["public"]["Enums"]["task_status_enum"]
          step_id: string
          workflow_instance_id: string
        }
        Insert: {
          action_taken?: Database["public"]["Enums"]["task_action_enum"] | null
          assigned_at?: string
          assigned_department_id: string
          assigned_user_id?: string | null
          comments?: string | null
          company_id?: string | null
          completed_at?: string | null
          created_at?: string
          expires_at?: string | null
          id?: string
          status?: Database["public"]["Enums"]["task_status_enum"]
          step_id: string
          workflow_instance_id: string
        }
        Update: {
          action_taken?: Database["public"]["Enums"]["task_action_enum"] | null
          assigned_at?: string
          assigned_department_id?: string
          assigned_user_id?: string | null
          comments?: string | null
          company_id?: string | null
          completed_at?: string | null
          created_at?: string
          expires_at?: string | null
          id?: string
          status?: Database["public"]["Enums"]["task_status_enum"]
          step_id?: string
          workflow_instance_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "workflow_tasks_assigned_department_id_fkey"
            columns: ["assigned_department_id"]
            isOneToOne: false
            referencedRelation: "departments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "workflow_tasks_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "workflow_tasks_step_id_fkey"
            columns: ["step_id"]
            isOneToOne: false
            referencedRelation: "workflow_steps"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "workflow_tasks_workflow_instance_id_fkey"
            columns: ["workflow_instance_id"]
            isOneToOne: false
            referencedRelation: "workflow_instances"
            referencedColumns: ["id"]
          },
        ]
      }
      workflow_transitions: {
        Row: {
          condition_type: string
          created_at: string
          from_step_id: string
          id: string
          label: string | null
          to_step_id: string | null
        }
        Insert: {
          condition_type: string
          created_at?: string
          from_step_id: string
          id?: string
          label?: string | null
          to_step_id?: string | null
        }
        Update: {
          condition_type?: string
          created_at?: string
          from_step_id?: string
          id?: string
          label?: string | null
          to_step_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "workflow_transitions_from_step_id_fkey"
            columns: ["from_step_id"]
            isOneToOne: false
            referencedRelation: "workflow_steps"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "workflow_transitions_to_step_id_fkey"
            columns: ["to_step_id"]
            isOneToOne: false
            referencedRelation: "workflow_steps"
            referencedColumns: ["id"]
          },
        ]
      }
      workflows: {
        Row: {
          company_id: string | null
          created_at: string
          created_by: string | null
          description: string | null
          fallback_department_id: string | null
          fallback_step_id: string | null
          id: string
          is_active: boolean
          name: string
          notification_email: string | null
          updated_at: string
          xml_format: string | null
        }
        Insert: {
          company_id?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          fallback_department_id?: string | null
          fallback_step_id?: string | null
          id?: string
          is_active?: boolean
          name: string
          notification_email?: string | null
          updated_at?: string
          xml_format?: string | null
        }
        Update: {
          company_id?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          fallback_department_id?: string | null
          fallback_step_id?: string | null
          id?: string
          is_active?: boolean
          name?: string
          notification_email?: string | null
          updated_at?: string
          xml_format?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "workflows_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "workflows_fallback_department_id_fkey"
            columns: ["fallback_department_id"]
            isOneToOne: false
            referencedRelation: "departments"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      generate_api_key: { Args: never; Returns: string }
      get_user_company_id: { Args: never; Returns: string }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_admin: { Args: never; Returns: boolean }
      is_company_admin: { Args: { _company_id?: string }; Returns: boolean }
      is_super_admin: { Args: never; Returns: boolean }
    }
    Enums: {
      advice_request_status: "pending" | "answered" | "cancelled"
      app_role: "admin" | "user"
      instance_status_enum: "active" | "completed" | "cancelled" | "failed"
      rule_type_enum: "xml_field" | "workflow_state"
      step_type_enum: "decision" | "department" | "end" | "fallback"
      task_action_enum: "approve" | "decline" | "request_advice"
      task_status_enum: "pending" | "in_progress" | "completed" | "cancelled"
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
      advice_request_status: ["pending", "answered", "cancelled"],
      app_role: ["admin", "user"],
      instance_status_enum: ["active", "completed", "cancelled", "failed"],
      rule_type_enum: ["xml_field", "workflow_state"],
      step_type_enum: ["decision", "department", "end", "fallback"],
      task_action_enum: ["approve", "decline", "request_advice"],
      task_status_enum: ["pending", "in_progress", "completed", "cancelled"],
    },
  },
} as const
