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
      accords: {
        Row: {
          color_hex: string
          created_at: string
          id: string
          name: string
          updated_at: string
        }
        Insert: {
          color_hex?: string
          created_at?: string
          id?: string
          name: string
          updated_at?: string
        }
        Update: {
          color_hex?: string
          created_at?: string
          id?: string
          name?: string
          updated_at?: string
        }
        Relationships: []
      }
      brands: {
        Row: {
          country: string | null
          created_at: string
          id: string
          logo_url: string | null
          name: string
          type: Database["public"]["Enums"]["brand_type"]
          updated_at: string
        }
        Insert: {
          country?: string | null
          created_at?: string
          id?: string
          logo_url?: string | null
          name: string
          type?: Database["public"]["Enums"]["brand_type"]
          updated_at?: string
        }
        Update: {
          country?: string | null
          created_at?: string
          id?: string
          logo_url?: string | null
          name?: string
          type?: Database["public"]["Enums"]["brand_type"]
          updated_at?: string
        }
        Relationships: []
      }
      dupe_pairs: {
        Row: {
          algo_score: number | null
          community_score: number | null
          created_at: string
          dupe_id: string
          id: string
          original_id: string
          status: Database["public"]["Enums"]["dupe_status"]
          submitted_by: string | null
          updated_at: string
          vote_count: number
        }
        Insert: {
          algo_score?: number | null
          community_score?: number | null
          created_at?: string
          dupe_id: string
          id?: string
          original_id: string
          status?: Database["public"]["Enums"]["dupe_status"]
          submitted_by?: string | null
          updated_at?: string
          vote_count?: number
        }
        Update: {
          algo_score?: number | null
          community_score?: number | null
          created_at?: string
          dupe_id?: string
          id?: string
          original_id?: string
          status?: Database["public"]["Enums"]["dupe_status"]
          submitted_by?: string | null
          updated_at?: string
          vote_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "dupe_pairs_dupe_id_fkey"
            columns: ["dupe_id"]
            isOneToOne: false
            referencedRelation: "fragrances"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dupe_pairs_original_id_fkey"
            columns: ["original_id"]
            isOneToOne: false
            referencedRelation: "fragrances"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dupe_pairs_submitted_by_fkey"
            columns: ["submitted_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      dupe_votes: {
        Row: {
          accuracy: number
          comment: string | null
          created_at: string
          dupe_pair_id: string
          id: string
          updated_at: string
          user_id: string
        }
        Insert: {
          accuracy: number
          comment?: string | null
          created_at?: string
          dupe_pair_id: string
          id?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          accuracy?: number
          comment?: string | null
          created_at?: string
          dupe_pair_id?: string
          id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "dupe_votes_dupe_pair_id_fkey"
            columns: ["dupe_pair_id"]
            isOneToOne: false
            referencedRelation: "dupe_pairs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dupe_votes_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      fragrance_accords: {
        Row: {
          accord_id: string
          created_at: string
          fragrance_id: string
          id: string
          strength: number
          updated_at: string
        }
        Insert: {
          accord_id: string
          created_at?: string
          fragrance_id: string
          id?: string
          strength?: number
          updated_at?: string
        }
        Update: {
          accord_id?: string
          created_at?: string
          fragrance_id?: string
          id?: string
          strength?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "fragrance_accords_accord_id_fkey"
            columns: ["accord_id"]
            isOneToOne: false
            referencedRelation: "accords"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fragrance_accords_fragrance_id_fkey"
            columns: ["fragrance_id"]
            isOneToOne: false
            referencedRelation: "fragrances"
            referencedColumns: ["id"]
          },
        ]
      }
      fragrance_notes: {
        Row: {
          created_at: string
          fragrance_id: string
          id: string
          layer: Database["public"]["Enums"]["note_layer"] | null
          note_id: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          fragrance_id: string
          id?: string
          layer?: Database["public"]["Enums"]["note_layer"] | null
          note_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          fragrance_id?: string
          id?: string
          layer?: Database["public"]["Enums"]["note_layer"] | null
          note_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "fragrance_notes_fragrance_id_fkey"
            columns: ["fragrance_id"]
            isOneToOne: false
            referencedRelation: "fragrances"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fragrance_notes_note_id_fkey"
            columns: ["note_id"]
            isOneToOne: false
            referencedRelation: "notes"
            referencedColumns: ["id"]
          },
        ]
      }
      fragrance_occasions: {
        Row: {
          created_at: string
          fragrance_id: string
          occasion_id: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          fragrance_id: string
          occasion_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          fragrance_id?: string
          occasion_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "fragrance_occasions_fragrance_id_fkey"
            columns: ["fragrance_id"]
            isOneToOne: false
            referencedRelation: "fragrances"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fragrance_occasions_occasion_id_fkey"
            columns: ["occasion_id"]
            isOneToOne: false
            referencedRelation: "occasions"
            referencedColumns: ["id"]
          },
        ]
      }
      fragrance_perfumers: {
        Row: {
          created_at: string
          fragrance_id: string
          perfumer_id: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          fragrance_id: string
          perfumer_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          fragrance_id?: string
          perfumer_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "fragrance_perfumers_fragrance_id_fkey"
            columns: ["fragrance_id"]
            isOneToOne: false
            referencedRelation: "fragrances"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fragrance_perfumers_perfumer_id_fkey"
            columns: ["perfumer_id"]
            isOneToOne: false
            referencedRelation: "perfumers"
            referencedColumns: ["id"]
          },
        ]
      }
      fragrance_seasons: {
        Row: {
          created_at: string
          fragrance_id: string
          season_id: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          fragrance_id: string
          season_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          fragrance_id?: string
          season_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "fragrance_seasons_fragrance_id_fkey"
            columns: ["fragrance_id"]
            isOneToOne: false
            referencedRelation: "fragrances"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fragrance_seasons_season_id_fkey"
            columns: ["season_id"]
            isOneToOne: false
            referencedRelation: "seasons"
            referencedColumns: ["id"]
          },
        ]
      }
      fragrances: {
        Row: {
          avg_rating: number | null
          brand_id: string
          concentration:
            | Database["public"]["Enums"]["concentration_type"]
            | null
          created_at: string
          description: string | null
          fragrantica_url: string | null
          gender: Database["public"]["Enums"]["gender_type"]
          id: string
          image_url: string | null
          name: string
          rating_count: number | null
          updated_at: string
          year_released: number | null
        }
        Insert: {
          avg_rating?: number | null
          brand_id: string
          concentration?:
            | Database["public"]["Enums"]["concentration_type"]
            | null
          created_at?: string
          description?: string | null
          fragrantica_url?: string | null
          gender?: Database["public"]["Enums"]["gender_type"]
          id?: string
          image_url?: string | null
          name: string
          rating_count?: number | null
          updated_at?: string
          year_released?: number | null
        }
        Update: {
          avg_rating?: number | null
          brand_id?: string
          concentration?:
            | Database["public"]["Enums"]["concentration_type"]
            | null
          created_at?: string
          description?: string | null
          fragrantica_url?: string | null
          gender?: Database["public"]["Enums"]["gender_type"]
          id?: string
          image_url?: string | null
          name?: string
          rating_count?: number | null
          updated_at?: string
          year_released?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "fragrances_brand_id_fkey"
            columns: ["brand_id"]
            isOneToOne: false
            referencedRelation: "brands"
            referencedColumns: ["id"]
          },
        ]
      }
      notes: {
        Row: {
          canonical_name: string
          created_at: string
          id: string
          name: string
          updated_at: string
        }
        Insert: {
          canonical_name: string
          created_at?: string
          id?: string
          name: string
          updated_at?: string
        }
        Update: {
          canonical_name?: string
          created_at?: string
          id?: string
          name?: string
          updated_at?: string
        }
        Relationships: []
      }
      occasions: {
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
      perfumers: {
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
      price_listings: {
        Row: {
          created_at: string
          currency: string
          fragrance_id: string
          id: string
          last_updated: string
          price: number
          retailer_id: string
          size_ml: number
          updated_at: string
        }
        Insert: {
          created_at?: string
          currency?: string
          fragrance_id: string
          id?: string
          last_updated?: string
          price: number
          retailer_id: string
          size_ml: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          currency?: string
          fragrance_id?: string
          id?: string
          last_updated?: string
          price?: number
          retailer_id?: string
          size_ml?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "price_listings_fragrance_id_fkey"
            columns: ["fragrance_id"]
            isOneToOne: false
            referencedRelation: "fragrances"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "price_listings_retailer_id_fkey"
            columns: ["retailer_id"]
            isOneToOne: false
            referencedRelation: "retailers"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          id: string
          updated_at: string
          username: string
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string
          id: string
          updated_at?: string
          username: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          id?: string
          updated_at?: string
          username?: string
        }
        Relationships: []
      }
      retailers: {
        Row: {
          country: string | null
          created_at: string
          id: string
          name: string
          updated_at: string
          url: string | null
        }
        Insert: {
          country?: string | null
          created_at?: string
          id?: string
          name: string
          updated_at?: string
          url?: string | null
        }
        Update: {
          country?: string | null
          created_at?: string
          id?: string
          name?: string
          updated_at?: string
          url?: string | null
        }
        Relationships: []
      }
      seasons: {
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
      user_collections: {
        Row: {
          created_at: string
          fragrance_id: string
          id: string
          personal_rating: number | null
          type: Database["public"]["Enums"]["collection_type"]
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          fragrance_id: string
          id?: string
          personal_rating?: number | null
          type: Database["public"]["Enums"]["collection_type"]
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          fragrance_id?: string
          id?: string
          personal_rating?: number | null
          type?: Database["public"]["Enums"]["collection_type"]
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_collections_fragrance_id_fkey"
            columns: ["fragrance_id"]
            isOneToOne: false
            referencedRelation: "fragrances"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_collections_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      show_limit: { Args: never; Returns: number }
      show_trgm: { Args: { "": string }; Returns: string[] }
    }
    Enums: {
      brand_type: "designer" | "niche" | "clone_house"
      collection_type: "owned" | "wishlist" | "tried"
      concentration_type: "EDT" | "EDP" | "Parfum" | "Cologne" | "Extrait"
      dupe_status: "pending" | "approved" | "rejected"
      gender_type: "male" | "female" | "unisex"
      note_layer: "top" | "middle" | "base"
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
      brand_type: ["designer", "niche", "clone_house"],
      collection_type: ["owned", "wishlist", "tried"],
      concentration_type: ["EDT", "EDP", "Parfum", "Cologne", "Extrait"],
      dupe_status: ["pending", "approved", "rejected"],
      gender_type: ["male", "female", "unisex"],
      note_layer: ["top", "middle", "base"],
    },
  },
} as const
