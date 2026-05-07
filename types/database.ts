export type Json = string | number | boolean | null | { [key: string]: Json } | Json[];

export interface Database {
  public: {
    Tables: {
      notes: {
        Row: {
          id: string;
          content: string;
          title: string;
          date: string;
          created_at: string;
          updated_at: string;
        };
        Insert: Omit<Database["public"]["Tables"]["notes"]["Row"], "id" | "created_at" | "updated_at">;
        Update: Partial<Database["public"]["Tables"]["notes"]["Insert"]>;
      };
      todos: {
        Row: {
          id: string;
          title: string;
          completed: boolean;
          tags: string[];
          priority: "low" | "medium" | "high";
          due_date: string | null;
          created_at: string;
        };
        Insert: Omit<Database["public"]["Tables"]["todos"]["Row"], "id" | "created_at">;
        Update: Partial<Database["public"]["Tables"]["todos"]["Insert"]>;
      };
      projects: {
        Row: {
          id: string;
          name: string;
          description: string | null;
          status: "active" | "paused" | "completed" | "archived";
          progress: number;
          created_at: string;
          updated_at: string;
        };
        Insert: Omit<Database["public"]["Tables"]["projects"]["Row"], "id" | "created_at" | "updated_at">;
        Update: Partial<Database["public"]["Tables"]["projects"]["Insert"]>;
      };
      reminders: {
        Row: {
          id: string;
          title: string;
          reminder_time: string;
          completed: boolean;
          created_at: string;
        };
        Insert: Omit<Database["public"]["Tables"]["reminders"]["Row"], "id" | "created_at">;
        Update: Partial<Database["public"]["Tables"]["reminders"]["Insert"]>;
      };
      chat_messages: {
        Row: {
          id: string;
          role: "user" | "assistant";
          content: string;
          created_at: string;
        };
        Insert: Omit<Database["public"]["Tables"]["chat_messages"]["Row"], "id" | "created_at">;
        Update: never;
      };
    };
  };
}

// Convenience types
export type Note = Database["public"]["Tables"]["notes"]["Row"];
export type Todo = Database["public"]["Tables"]["todos"]["Row"];
export type Project = Database["public"]["Tables"]["projects"]["Row"];
export type Reminder = Database["public"]["Tables"]["reminders"]["Row"];
export type ChatMessage = Database["public"]["Tables"]["chat_messages"]["Row"];
