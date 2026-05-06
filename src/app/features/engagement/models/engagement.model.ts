// ── Mirrors backend EmployeeEngagementDto ─────────────────────────────────
export interface EmployeeEngagementDto {
  programID: string;
  totalScore: number;
  /** "High" | "Medium" | "Low" */
  engagementLevel: string;
  breakdown: ScoreBreakdownDto;
  /** Auto-generated tips for factors below 50 % of their max */
  improvementTips: string[];
  lastCalculatedAt: string;
}

// ── Mirrors backend ScoreBreakdownDto ─────────────────────────────────────
export interface ScoreBreakdownDto {
  attendanceScore: number;   // max 30
  activityScore: number;     // max 25
  goalScore: number;         // max 25
  feedbackScore: number;     // max 10
  consistencyScore: number;  // max 10
}

// ── Mirrors backend HrEngagementDto ───────────────────────────────────────
export interface HrEngagementDto {
  id: string;
  employeeID: string;
  programID: string;
  totalScore: number;
  engagementLevel: string;
  attendanceScore: number;
  activityScore: number;
  goalScore: number;
  feedbackScore: number;
  consistencyScore: number;
  lastCalculatedAt: string;
}

// ── Mirrors backend EngagementSummaryDto ──────────────────────────────────
export interface EngagementSummaryDto {
  programID: string;
  totalEmployees: number;
  highEngagement: number;
  mediumEngagement: number;
  lowEngagement: number;
  averageScore: number;
}

// ── Mirrors backend leaderboard object ────────────────────────────────────
export interface LeaderboardEntry {
  rank: number;
  employeeId: string;
  totalScore: number;
  engagementLevel: string;
}

// ── Mirrors backend RecalculateEngagementDto ──────────────────────────────
export interface RecalculateEngagementDto {
  employeeId: string;
  programId: string;
}
