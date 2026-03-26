export type AppRole = "owner" | "manager" | "staff";
export type ReminderType = "recurring" | "threshold" | "checklist";
export type ReminderSchedule = "daily" | "weekly" | "weekdays";
export type ReminderRunStatus = "pending" | "completed" | "overdue" | "dismissed";
export type NotificationChannel = "in_app" | "email";
export type SubscriptionStatus = "trialing" | "active" | "past_due" | "canceled" | "incomplete" | "inactive";

type Relationship = {
  foreignKeyName: string;
  columns: string[];
  isOneToOne?: boolean;
  referencedRelation: string;
  referencedColumns: string[];
};

export interface Database {
  public: {
    Tables: {
      organizations: {
        Row: {
          id: string;
          clerk_organization_id: string;
          name: string;
          slug: string;
          trial_ends_at: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          clerk_organization_id: string;
          name: string;
          slug: string;
          trial_ends_at?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["organizations"]["Insert"]>;
        Relationships: [];
      };
      user_profiles: {
        Row: {
          clerk_user_id: string;
          email: string;
          first_name: string | null;
          last_name: string | null;
          image_url: string | null;
          last_seen_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          clerk_user_id: string;
          email: string;
          first_name?: string | null;
          last_name?: string | null;
          image_url?: string | null;
          last_seen_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["user_profiles"]["Insert"]>;
        Relationships: [];
      };
      organization_members: {
        Row: {
          id: string;
          organization_id: string;
          clerk_user_id: string;
          email: string | null;
          full_name: string | null;
          role: AppRole;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          clerk_user_id: string;
          email?: string | null;
          full_name?: string | null;
          role?: AppRole;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["organization_members"]["Insert"]>;
        Relationships: [
          {
            foreignKeyName: "organization_members_clerk_user_id_fkey";
            columns: ["clerk_user_id"];
            referencedRelation: "user_profiles";
            referencedColumns: ["clerk_user_id"];
          },
          {
            foreignKeyName: "organization_members_organization_id_fkey";
            columns: ["organization_id"];
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
        ];
      };
      locations: {
        Row: {
          id: string;
          organization_id: string;
          name: string;
          code: string | null;
          address_line_1: string | null;
          address_line_2: string | null;
          city: string | null;
          state: string | null;
          postal_code: string | null;
          country: string | null;
          timezone: string;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          name: string;
          code?: string | null;
          address_line_1?: string | null;
          address_line_2?: string | null;
          city?: string | null;
          state?: string | null;
          postal_code?: string | null;
          country?: string | null;
          timezone?: string;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["locations"]["Insert"]>;
        Relationships: [
          {
            foreignKeyName: "locations_created_by_fkey";
            columns: ["created_by"];
            referencedRelation: "user_profiles";
            referencedColumns: ["clerk_user_id"];
          },
          {
            foreignKeyName: "locations_organization_id_fkey";
            columns: ["organization_id"];
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
        ];
      };
      inventory_items: {
        Row: {
          id: string;
          organization_id: string;
          location_id: string;
          name: string;
          category: string;
          unit: string;
          current_quantity: number;
          par_level: number;
          reorder_threshold: number;
          vendor_name: string | null;
          sku: string | null;
          notes: string | null;
          archived_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          location_id: string;
          name: string;
          category: string;
          unit: string;
          current_quantity?: number;
          par_level?: number;
          reorder_threshold?: number;
          vendor_name?: string | null;
          sku?: string | null;
          notes?: string | null;
          archived_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["inventory_items"]["Insert"]>;
        Relationships: [
          {
            foreignKeyName: "inventory_items_location_id_fkey";
            columns: ["location_id"];
            referencedRelation: "locations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "inventory_items_organization_id_fkey";
            columns: ["organization_id"];
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
        ];
      };
      reminders: {
        Row: {
          id: string;
          organization_id: string;
          location_id: string;
          inventory_item_id: string | null;
          title: string;
          description: string | null;
          type: ReminderType;
          schedule_type: ReminderSchedule | null;
          weekdays: number[] | null;
          due_time: string;
          is_active: boolean;
          archived_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          location_id: string;
          inventory_item_id?: string | null;
          title: string;
          description?: string | null;
          type: ReminderType;
          schedule_type?: ReminderSchedule | null;
          weekdays?: number[] | null;
          due_time?: string;
          is_active?: boolean;
          archived_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["reminders"]["Insert"]>;
        Relationships: [
          {
            foreignKeyName: "reminders_inventory_item_id_fkey";
            columns: ["inventory_item_id"];
            referencedRelation: "inventory_items";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "reminders_location_id_fkey";
            columns: ["location_id"];
            referencedRelation: "locations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "reminders_organization_id_fkey";
            columns: ["organization_id"];
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
        ];
      };
      reminder_assignments: {
        Row: {
          id: string;
          reminder_id: string;
          assignment_type: "role" | "user";
          role: AppRole | null;
          clerk_user_id: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          reminder_id: string;
          assignment_type: "role" | "user";
          role?: AppRole | null;
          clerk_user_id?: string | null;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["reminder_assignments"]["Insert"]>;
        Relationships: [
          {
            foreignKeyName: "reminder_assignments_clerk_user_id_fkey";
            columns: ["clerk_user_id"];
            referencedRelation: "user_profiles";
            referencedColumns: ["clerk_user_id"];
          },
          {
            foreignKeyName: "reminder_assignments_reminder_id_fkey";
            columns: ["reminder_id"];
            referencedRelation: "reminders";
            referencedColumns: ["id"];
          },
        ];
      };
      reminder_runs: {
        Row: {
          id: string;
          organization_id: string;
          location_id: string;
          reminder_id: string;
          due_at: string;
          status: ReminderRunStatus;
          completed_at: string | null;
          completed_by: string | null;
          completion_notes: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          location_id: string;
          reminder_id: string;
          due_at: string;
          status?: ReminderRunStatus;
          completed_at?: string | null;
          completed_by?: string | null;
          completion_notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["reminder_runs"]["Insert"]>;
        Relationships: [
          {
            foreignKeyName: "reminder_runs_completed_by_fkey";
            columns: ["completed_by"];
            referencedRelation: "user_profiles";
            referencedColumns: ["clerk_user_id"];
          },
          {
            foreignKeyName: "reminder_runs_location_id_fkey";
            columns: ["location_id"];
            referencedRelation: "locations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "reminder_runs_organization_id_fkey";
            columns: ["organization_id"];
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "reminder_runs_reminder_id_fkey";
            columns: ["reminder_id"];
            referencedRelation: "reminders";
            referencedColumns: ["id"];
          },
        ];
      };
      notifications: {
        Row: {
          id: string;
          organization_id: string;
          location_id: string | null;
          clerk_user_id: string;
          channel: NotificationChannel;
          type: string;
          title: string;
          body: string;
          related_type: string | null;
          related_id: string | null;
          read_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          location_id?: string | null;
          clerk_user_id: string;
          channel?: NotificationChannel;
          type: string;
          title: string;
          body: string;
          related_type?: string | null;
          related_id?: string | null;
          read_at?: string | null;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["notifications"]["Insert"]>;
        Relationships: [
          {
            foreignKeyName: "notifications_clerk_user_id_fkey";
            columns: ["clerk_user_id"];
            referencedRelation: "user_profiles";
            referencedColumns: ["clerk_user_id"];
          },
          {
            foreignKeyName: "notifications_location_id_fkey";
            columns: ["location_id"];
            referencedRelation: "locations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "notifications_organization_id_fkey";
            columns: ["organization_id"];
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
        ];
      };
      activity_logs: {
        Row: {
          id: string;
          organization_id: string;
          location_id: string | null;
          actor_user_id: string | null;
          action: string;
          entity_type: string;
          entity_id: string | null;
          message: string;
          metadata: Record<string, unknown>;
          created_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          location_id?: string | null;
          actor_user_id?: string | null;
          action: string;
          entity_type: string;
          entity_id?: string | null;
          message: string;
          metadata?: Record<string, unknown>;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["activity_logs"]["Insert"]>;
        Relationships: [
          {
            foreignKeyName: "activity_logs_actor_user_id_fkey";
            columns: ["actor_user_id"];
            referencedRelation: "user_profiles";
            referencedColumns: ["clerk_user_id"];
          },
          {
            foreignKeyName: "activity_logs_location_id_fkey";
            columns: ["location_id"];
            referencedRelation: "locations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "activity_logs_organization_id_fkey";
            columns: ["organization_id"];
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
        ];
      };
      subscriptions: {
        Row: {
          id: string;
          organization_id: string;
          stripe_customer_id: string | null;
          stripe_subscription_id: string | null;
          stripe_price_id: string | null;
          status: SubscriptionStatus;
          current_period_start: string | null;
          current_period_end: string | null;
          cancel_at_period_end: boolean;
          trial_ends_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          stripe_customer_id?: string | null;
          stripe_subscription_id?: string | null;
          stripe_price_id?: string | null;
          status?: SubscriptionStatus;
          current_period_start?: string | null;
          current_period_end?: string | null;
          cancel_at_period_end?: boolean;
          trial_ends_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["subscriptions"]["Insert"]>;
        Relationships: [
          {
            foreignKeyName: "subscriptions_organization_id_fkey";
            columns: ["organization_id"];
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
        ];
      };
      webhook_events: {
        Row: {
          id: string;
          provider: "stripe" | "clerk";
          event_id: string;
          event_type: string;
          processed_at: string;
        };
        Insert: {
          id?: string;
          provider: "stripe" | "clerk";
          event_id: string;
          event_type: string;
          processed_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["webhook_events"]["Insert"]>;
        Relationships: [];
      };
    };
    Views: {};
    Functions: {};
  };
}

export type PublicSchema = Database["public"];
export type TableName = keyof PublicSchema["Tables"];
export type TableRow<TTable extends TableName> = PublicSchema["Tables"][TTable]["Row"];
export type TableInsert<TTable extends TableName> = PublicSchema["Tables"][TTable]["Insert"];
export type TableUpdate<TTable extends TableName> = PublicSchema["Tables"][TTable]["Update"];
export type TableRelationships<TTable extends TableName> = PublicSchema["Tables"][TTable]["Relationships"] | Relationship[];
