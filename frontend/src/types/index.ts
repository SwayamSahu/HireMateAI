export interface User {
  id: string;
  email: string;
  full_name: string | null;
  target_role: string | null;
  target_company: string | null;
  interview_date: string | null;
  plan: 'free' | 'pro' | 'premium';
  sessions_used: number;
  referral_code: string;
  is_hired: boolean;
  hired_company: string | null;
  is_active: boolean;
  created_at: string;
}

export interface Question {
  id: string;
  question_text: string;
  follow_up_hint: string | null;
  difficulty: number;
  tags: string[];
}

export interface SessionListItem {
  id: string;
  role: string;
  level: string | null;
  interview_type: string | null;
  status: string;
  total_questions: number;
  overall_score: number | null;
  started_at: string;
  completed_at: string | null;
  has_feedback: boolean;
}

export interface SessionDetail {
  id: string;
  role: string;
  level: string | null;
  interview_type: string | null;
  status: string;
  total_questions: number;
  overall_score: number | null;
  started_at: string;
  completed_at: string | null;
  responses: SessionResponse[];
}

export interface SessionResponse {
  id: string;
  question_id: string;
  question_order: number;
  question_text: string | null;
  answer_text: string;
  ai_follow_up: string | null;
  follow_up_answer: string | null;
  time_taken_seconds: number | null;
}

export interface PerQuestionFeedback {
  question_id: string;
  question_text: string | null;
  answer_text: string | null;
  score: number;
  comment: string;
  missed_elements: string[];
}

export interface FeedbackReport {
  id: string;
  session_id: string;
  clarity_score: number | null;
  depth_score: number | null;
  structure_score: number | null;
  relevance_score: number | null;
  overall_score: number | null;
  strengths: string[];
  improvements: string[];
  key_tip: string | null;
  per_question: PerQuestionFeedback[];
  share_token: string | null;
  is_public: boolean;
  created_at: string;
  role?: string;
  level?: string;
  interview_type?: string;
}

export interface BenchmarkScore {
  id: string;
  session_id: string;
  role: string | null;
  overall_score: number | null;
  percentile: number | null;
  peer_count: number | null;
  snapshot_date: string;
}

export interface DashboardStats {
  total_sessions: number;
  sessions_this_month: number;
  sessions_remaining: number;
  average_score: number | null;
  best_score: number | null;
  current_streak_days: number;
  interview_date: string | null;
  days_until_interview: number | null;
  plan: string;
}

export interface ReferralStats {
  referral_code: string;
  referral_link: string;
  total_invited: number;
  total_signed_up: number;
  total_converted: number;
  rewards_earned: number;
}

export interface Plan {
  id: string;
  name: string;
  price: number;
  currency: string;
  sessions_per_month: number;
  roles: string[];
  features: string[];
  is_current: boolean;
  highlighted?: boolean;
}

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
  error?: { code: string; message: string };
}

export interface PaginatedResponse<T> {
  success: boolean;
  data: T[];
  pagination: {
    page: number;
    page_size: number;
    total: number;
    total_pages: number;
  };
}

export type InterviewType = 'behavioral' | 'technical' | 'product_sense' | 'mixed';
export type Level = 'entry' | 'mid' | 'senior';
export type Role = 'product_manager' | 'software_engineer' | 'data_analyst' | 'business_analyst';
