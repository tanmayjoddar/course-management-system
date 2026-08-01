export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.15";
  };
  public: {
    Tables: {
      activity_logs: {
        Row: {
          action: string;
          actor_id: string | null;
          created_at: string;
          entity_id: string | null;
          entity_type: string;
          id: string;
          meta: Json;
        };
        Insert: {
          action: string;
          actor_id?: string | null;
          created_at?: string;
          entity_id?: string | null;
          entity_type?: string;
          id?: string;
          meta?: Json;
        };
        Update: {
          action?: string;
          actor_id?: string | null;
          created_at?: string;
          entity_id?: string | null;
          entity_type?: string;
          id?: string;
          meta?: Json;
        };
        Relationships: [
          {
            foreignKeyName: "activity_logs_actor_id_fkey";
            columns: ["actor_id"];
            isOneToOne: false;
            referencedRelation: "auth.users";
            referencedColumns: ["id"];
          },
        ];
      };
      announcements: {
        Row: {
          body: string;
          course_id: string | null;
          created_at: string;
          created_by: string | null;
          id: string;
          title: string;
        };
        Insert: {
          body?: string;
          course_id?: string | null;
          created_at?: string;
          created_by?: string | null;
          id?: string;
          title: string;
        };
        Update: {
          body?: string;
          course_id?: string | null;
          created_at?: string;
          created_by?: string | null;
          id?: string;
          title?: string;
        };
        Relationships: [
          {
            foreignKeyName: "announcements_course_id_fkey";
            columns: ["course_id"];
            isOneToOne: false;
            referencedRelation: "courses";
            referencedColumns: ["id"];
          },
        ];
      };
      assignments: {
        Row: {
          course_id: string;
          created_at: string;
          description: string | null;
          due_at: string | null;
          id: string;
          max_marks: number;
          title: string;
        };
        Insert: {
          course_id: string;
          created_at?: string;
          description?: string | null;
          due_at?: string | null;
          id?: string;
          max_marks?: number;
          title: string;
        };
        Update: {
          course_id?: string;
          created_at?: string;
          description?: string | null;
          due_at?: string | null;
          id?: string;
          max_marks?: number;
          title?: string;
        };
        Relationships: [
          {
            foreignKeyName: "assignments_course_id_fkey";
            columns: ["course_id"];
            isOneToOne: false;
            referencedRelation: "courses";
            referencedColumns: ["id"];
          },
        ];
      };
      attendance: {
        Row: {
          course_id: string;
          created_at: string;
          date: string;
          id: string;
          marked_by: string | null;
          status: string;
          student_id: string;
        };
        Insert: {
          course_id: string;
          created_at?: string;
          date?: string;
          id?: string;
          marked_by?: string | null;
          status?: string;
          student_id: string;
        };
        Update: {
          course_id?: string;
          created_at?: string;
          date?: string;
          id?: string;
          marked_by?: string | null;
          status?: string;
          student_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "attendance_course_id_fkey";
            columns: ["course_id"];
            isOneToOne: false;
            referencedRelation: "courses";
            referencedColumns: ["id"];
          },
        ];
      };
      courses: {
        Row: {
          capacity: number;
          code: string;
          created_at: string;
          credits: number;
          department: string;
          description: string | null;
          id: string;
          instructor_id: string | null;
          semester: number;
          title: string;
        };
        Insert: {
          capacity?: number;
          code: string;
          created_at?: string;
          credits?: number;
          department?: string;
          description?: string | null;
          id?: string;
          instructor_id?: string | null;
          semester?: number;
          title: string;
        };
        Update: {
          capacity?: number;
          code?: string;
          created_at?: string;
          credits?: number;
          department?: string;
          description?: string | null;
          id?: string;
          instructor_id?: string | null;
          semester?: number;
          title?: string;
        };
        Relationships: [];
      };
      enrollments: {
        Row: {
          course_id: string;
          enrolled_at: string;
          id: string;
          status: string;
          student_id: string;
        };
        Insert: {
          course_id: string;
          enrolled_at?: string;
          id?: string;
          status?: string;
          student_id: string;
        };
        Update: {
          course_id?: string;
          enrolled_at?: string;
          id?: string;
          status?: string;
          student_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "enrollments_course_id_fkey";
            columns: ["course_id"];
            isOneToOne: false;
            referencedRelation: "courses";
            referencedColumns: ["id"];
          },
        ];
      };
      group_members: {
        Row: {
          group_id: string;
          id: string;
          student_id: string;
        };
        Insert: {
          group_id: string;
          id?: string;
          student_id: string;
        };
        Update: {
          group_id?: string;
          id?: string;
          student_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "group_members_group_id_fkey";
            columns: ["group_id"];
            isOneToOne: false;
            referencedRelation: "project_groups";
            referencedColumns: ["id"];
          },
        ];
      };
      materials: {
        Row: {
          course_id: string;
          created_at: string;
          description: string | null;
          id: string;
          title: string;
          url: string | null;
        };
        Insert: {
          course_id: string;
          created_at?: string;
          description?: string | null;
          id?: string;
          title: string;
          url?: string | null;
        };
        Update: {
          course_id?: string;
          created_at?: string;
          description?: string | null;
          id?: string;
          title?: string;
          url?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "materials_course_id_fkey";
            columns: ["course_id"];
            isOneToOne: false;
            referencedRelation: "courses";
            referencedColumns: ["id"];
          },
        ];
      };
      notifications: {
        Row: {
          body: string;
          created_at: string;
          id: string;
          is_read: boolean;
          link: string | null;
          title: string;
          user_id: string;
        };
        Insert: {
          body?: string;
          created_at?: string;
          id?: string;
          is_read?: boolean;
          link?: string | null;
          title: string;
          user_id: string;
        };
        Update: {
          body?: string;
          created_at?: string;
          id?: string;
          is_read?: boolean;
          link?: string | null;
          title?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "notifications_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "auth.users";
            referencedColumns: ["id"];
          },
        ];
      };
      profiles: {
        Row: {
          created_at: string;
          department: string | null;
          email: string;
          full_name: string;
          id: string;
          identifier: string | null;
        };
        Insert: {
          created_at?: string;
          department?: string | null;
          email?: string;
          full_name?: string;
          id: string;
          identifier?: string | null;
        };
        Update: {
          created_at?: string;
          department?: string | null;
          email?: string;
          full_name?: string;
          id?: string;
          identifier?: string | null;
        };
        Relationships: [];
      };
      project_groups: {
        Row: {
          course_id: string;
          created_at: string;
          id: string;
          name: string;
          topic: string | null;
        };
        Insert: {
          course_id: string;
          created_at?: string;
          id?: string;
          name: string;
          topic?: string | null;
        };
        Update: {
          course_id?: string;
          created_at?: string;
          id?: string;
          name?: string;
          topic?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "project_groups_course_id_fkey";
            columns: ["course_id"];
            isOneToOne: false;
            referencedRelation: "courses";
            referencedColumns: ["id"];
          },
        ];
      };
      project_submissions: {
        Row: {
          content: string | null;
          course_id: string;
          evaluated_at: string | null;
          feedback: string | null;
          file_url: string | null;
          group_id: string;
          id: string;
          marks: number | null;
          progress: string | null;
          submitted_at: string;
          submitted_by: string;
          title: string;
        };
        Insert: {
          content?: string | null;
          course_id: string;
          evaluated_at?: string | null;
          feedback?: string | null;
          file_url?: string | null;
          group_id: string;
          id?: string;
          marks?: number | null;
          progress?: string | null;
          submitted_at?: string;
          submitted_by: string;
          title: string;
        };
        Update: {
          content?: string | null;
          course_id?: string;
          evaluated_at?: string | null;
          feedback?: string | null;
          file_url?: string | null;
          group_id?: string;
          id?: string;
          marks?: number | null;
          progress?: string | null;
          submitted_at?: string;
          submitted_by?: string;
          title?: string;
        };
        Relationships: [
          {
            foreignKeyName: "project_submissions_course_id_fkey";
            columns: ["course_id"];
            isOneToOne: false;
            referencedRelation: "courses";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "project_submissions_group_id_fkey";
            columns: ["group_id"];
            isOneToOne: false;
            referencedRelation: "project_groups";
            referencedColumns: ["id"];
          },
        ];
      };
      quiz_attempts: {
        Row: {
          answers: Json;
          id: string;
          quiz_id: string;
          score: number;
          student_id: string;
          submitted_at: string;
          total: number;
        };
        Insert: {
          answers?: Json;
          id?: string;
          quiz_id: string;
          score?: number;
          student_id: string;
          submitted_at?: string;
          total?: number;
        };
        Update: {
          answers?: Json;
          id?: string;
          quiz_id?: string;
          score?: number;
          student_id?: string;
          submitted_at?: string;
          total?: number;
        };
        Relationships: [
          {
            foreignKeyName: "quiz_attempts_quiz_id_fkey";
            columns: ["quiz_id"];
            isOneToOne: false;
            referencedRelation: "quizzes";
            referencedColumns: ["id"];
          },
        ];
      };
      quiz_questions: {
        Row: {
          correct_index: number;
          id: string;
          marks: number;
          options: Json;
          position: number;
          question: string;
          quiz_id: string;
        };
        Insert: {
          correct_index?: number;
          id?: string;
          marks?: number;
          options?: Json;
          position?: number;
          question: string;
          quiz_id: string;
        };
        Update: {
          correct_index?: number;
          id?: string;
          marks?: number;
          options?: Json;
          position?: number;
          question?: string;
          quiz_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "quiz_questions_quiz_id_fkey";
            columns: ["quiz_id"];
            isOneToOne: false;
            referencedRelation: "quizzes";
            referencedColumns: ["id"];
          },
        ];
      };
      quizzes: {
        Row: {
          course_id: string;
          created_at: string;
          duration_minutes: number;
          id: string;
          is_published: boolean;
          scheduled_at: string | null;
          title: string;
        };
        Insert: {
          course_id: string;
          created_at?: string;
          duration_minutes?: number;
          id?: string;
          is_published?: boolean;
          scheduled_at?: string | null;
          title: string;
        };
        Update: {
          course_id?: string;
          created_at?: string;
          duration_minutes?: number;
          id?: string;
          is_published?: boolean;
          scheduled_at?: string | null;
          title?: string;
        };
        Relationships: [
          {
            foreignKeyName: "quizzes_course_id_fkey";
            columns: ["course_id"];
            isOneToOne: false;
            referencedRelation: "courses";
            referencedColumns: ["id"];
          },
        ];
      };
      reports: {
        Row: {
          created_at: string;
          created_by: string | null;
          id: string;
          payload: Json;
          report_type: string;
          title: string;
        };
        Insert: {
          created_at?: string;
          created_by?: string | null;
          id?: string;
          payload?: Json;
          report_type?: string;
          title: string;
        };
        Update: {
          created_at?: string;
          created_by?: string | null;
          id?: string;
          payload?: Json;
          report_type?: string;
          title?: string;
        };
        Relationships: [
          {
            foreignKeyName: "reports_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "auth.users";
            referencedColumns: ["id"];
          },
        ];
      };
      schedules: {
        Row: {
          course_id: string;
          day_of_week: number;
          end_time: string;
          id: string;
          room: string | null;
          start_time: string;
        };
        Insert: {
          course_id: string;
          day_of_week?: number;
          end_time?: string;
          id?: string;
          room?: string | null;
          start_time?: string;
        };
        Update: {
          course_id?: string;
          day_of_week?: number;
          end_time?: string;
          id?: string;
          room?: string | null;
          start_time?: string;
        };
        Relationships: [
          {
            foreignKeyName: "schedules_course_id_fkey";
            columns: ["course_id"];
            isOneToOne: false;
            referencedRelation: "courses";
            referencedColumns: ["id"];
          },
        ];
      };
      submissions: {
        Row: {
          assignment_id: string;
          content: string | null;
          feedback: string | null;
          file_url: string | null;
          graded_at: string | null;
          id: string;
          marks: number | null;
          student_id: string;
          submitted_at: string;
        };
        Insert: {
          assignment_id: string;
          content?: string | null;
          feedback?: string | null;
          file_url?: string | null;
          graded_at?: string | null;
          id?: string;
          marks?: number | null;
          student_id: string;
          submitted_at?: string;
        };
        Update: {
          assignment_id?: string;
          content?: string | null;
          feedback?: string | null;
          file_url?: string | null;
          graded_at?: string | null;
          id?: string;
          marks?: number | null;
          student_id?: string;
          submitted_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "submissions_assignment_id_fkey";
            columns: ["assignment_id"];
            isOneToOne: false;
            referencedRelation: "assignments";
            referencedColumns: ["id"];
          },
        ];
      };
      user_roles: {
        Row: {
          id: string;
          role: Database["public"]["Enums"]["app_role"];
          user_id: string;
        };
        Insert: {
          id?: string;
          role: Database["public"]["Enums"]["app_role"];
          user_id: string;
        };
        Update: {
          id?: string;
          role?: Database["public"]["Enums"]["app_role"];
          user_id?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      course_of_assignment: {
        Args: { _assignment_id: string };
        Returns: string;
      };
      course_of_group: { Args: { _group_id: string }; Returns: string };
      course_of_quiz: { Args: { _quiz_id: string }; Returns: string };
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"];
          _user_id: string;
        };
        Returns: boolean;
      };
      is_course_instructor: {
        Args: { _course_id: string; _user_id: string };
        Returns: boolean;
      };
      is_enrolled: {
        Args: { _course_id: string; _user_id: string };
        Returns: boolean;
      };
      is_staff_or_admin: { Args: { _user_id: string }; Returns: boolean };
    };
    Enums: {
      app_role: "admin" | "instructor" | "student" | "staff";
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema["Enums"] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    keyof DefaultSchema["CompositeTypes"] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "instructor", "student", "staff"],
    },
  },
} as const;
