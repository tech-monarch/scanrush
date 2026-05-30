export interface Database {
  public: {
    Tables: {
      rooms: {
        Row: {
          id:            string;
          code:          string;
          host_id:       string;
          guest_id:      string | null;
          host_name:     string;
          guest_name:    string | null;
          status:        'waiting' | 'countdown' | 'playing' | 'finished';
          total_rounds:  number;
          current_round: number;
          host_score:    number;
          guest_score:   number;
          created_at:    string;
        };
        Insert: {
          id?:            string;
          code:           string;
          host_id:        string;
          guest_id?:      string | null;
          host_name?:     string;
          guest_name?:    string | null;
          status?:        'waiting' | 'countdown' | 'playing' | 'finished';
          total_rounds?:  number;
          current_round?: number;
          host_score?:    number;
          guest_score?:   number;
        };
        Update: {
          id?:            string;
          code?:          string;
          host_id?:       string;
          guest_id?:      string | null;
          host_name?:     string;
          guest_name?:    string | null;
          status?:        'waiting' | 'countdown' | 'playing' | 'finished';
          total_rounds?:  number;
          current_round?: number;
          host_score?:    number;
          guest_score?:   number;
        };
      };
      rounds: {
        Row: {
          id:           string;
          room_id:      string;
          round_number: number;
          target_num:   number;
          started_at:   string | null;
          winner_id:    string | null;
          reaction_ms:  number | null;
          created_at:   string;
        };
        Insert: {
          id?:           string;
          room_id:       string;
          round_number:  number;
          target_num:    number;
          started_at?:   string | null;
          winner_id?:    string | null;
          reaction_ms?:  number | null;
        };
        Update: {
          id?:          string;
          room_id?:     string;
          round_number?:number;
          target_num?:  number;
          started_at?:  string | null;
          winner_id?:   string | null;
          reaction_ms?: number | null;
        };
      };
      clicks: {
        Row: {
          id:         string;
          room_id:    string;
          round_id:   string;
          player_id:  string;
          tapped_num: number;
          correct:    boolean;
          client_ts:  number;
          server_ts:  string;
        };
        Insert: {
          id?:        string;
          room_id:    string;
          round_id:   string;
          player_id:  string;
          tapped_num: number;
          correct:    boolean;
          client_ts:  number;
        };
        Update: never;
      };
    };
  };
}

export type RoomRow  = Database['public']['Tables']['rooms']['Row'];
export type RoundRow = Database['public']['Tables']['rounds']['Row'];
export type ClickRow = Database['public']['Tables']['clicks']['Row'];