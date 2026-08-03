export type MetricStatus = 'pass' | 'warn' | 'fail';

export type MetricCategory = 'startup' | 'screen' | 'fps' | 'network' | 'memory' | 'freeze' | 'battery' | 'cpu';

export interface MetricItem {
  id: string;
  label: string;
  category: MetricCategory;
  value: number; // Raw numeric value (ms, count, MB, fps, etc.)
  unit: string;  // 's', 'ms', 'FPS', 'MB', 'times', 'freezes'
  formattedValue: string;
  status: MetricStatus;
  renderCount?: number;
  isColdStart?: boolean;
  isWarmStart?: boolean;
  details?: string;
  timestamp: number;
}

export interface Recommendation {
  id: string;
  metricId: string;
  category: MetricCategory;
  severity: 'info' | 'warning' | 'critical';
  title: string;
  suggestion: string;
  codeSnippet?: string;
}

export interface HealthScoreBreakdown {
  overallScore: number; // 0 - 100
  grade: 'A+' | 'A' | 'B' | 'C' | 'D' | 'F';
  categoryScores: Record<MetricCategory, number>;
}

export interface NavigationTrailItem {
  id: string;
  screenName: string;
  timestamp: number;
  timeSpentMs?: number;
  loadTimeMs?: number;
  isColdStart?: boolean;
  isWarmStart?: boolean;
}

export type CrashRiskSeverity = 'low' | 'medium' | 'high' | 'critical';

export type CrashRiskCategory =
  | 'error_boundary'
  | 're_render_loop'
  | 'network_unhandled'
  | 'memory_oom'
  | 'freeze_anr'
  | 'uncaught_exception';

export interface CrashRiskItem {
  id: string;
  screenName: string;
  category: CrashRiskCategory;
  severity: CrashRiskSeverity;
  title: string;
  description: string;
  impact: string;
  suggestedFix: string;
  codeSnippet?: string;
  timestamp: number;
}

export interface CrashRecord {
  id: string;
  screenName: string;
  errorName: string;
  errorMessage: string;
  componentStack?: string;
  timestamp: number;
}

export interface CrashRiskReport {
  riskScore: number; // 0-100 (100 = safe, 0 = critical crash risk)
  riskLevel: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  totalRisksDetected: number;
  criticalCount: number;
  highCount: number;
  risks: CrashRiskItem[];
  crashesCaught: CrashRecord[];
}

export interface HealthReportData {
  appName: string;
  appVersion?: string;
  generatedAt: string;
  timestamp: number;
  score: HealthScoreBreakdown;
  metrics: MetricItem[];
  recommendations: Recommendation[];
  navigationTrail: NavigationTrailItem[];
  crashRisks: CrashRiskReport;
  summary: {
    totalMetrics: number;
    passCount: number;
    warnCount: number;
    failCount: number;
  };
}

export interface HealthThresholds {
  /** Maximum acceptable startup time in milliseconds (default: 2000ms warning, 3500ms fail) */
  startupMaxMs: { warn: number; fail: number };
  /** Maximum acceptable screen load time in ms (default: 400ms warn, 800ms fail) */
  screenLoadMaxMs: { warn: number; fail: number };
  /** Maximum acceptable render count for a single screen (default: 10 times warn, 25 times fail) */
  screenRenderMaxCount: { warn: number; fail: number };
  /** Minimum target FPS (default: 55 FPS warn, 40 FPS fail) */
  fpsMin: { warn: number; fail: number };
  /** Maximum acceptable API latency in ms (default: 1500ms warn, 3000ms fail) */
  apiLatencyMaxMs: { warn: number; fail: number };
  /** Maximum acceptable memory usage in MB (default: 120MB warn, 250MB fail) */
  memoryMaxMb: { warn: number; fail: number };
  /** Maximum JS freeze duration in ms (default: 100ms warn, 300ms fail) */
  freezeMaxMs: { warn: number; fail: number };
}

export interface HealthReportConfig {
  appName?: string;
  appVersion?: string;
  autoStart?: boolean;
  logToConsoleOnBackground?: boolean;
  thresholds?: Partial<HealthThresholds>;
  maxNetworkLogs?: number;
  enableFetchInterceptor?: boolean;
  enableFpsCollector?: boolean;
}

export const DEFAULT_THRESHOLDS: HealthThresholds = {
  startupMaxMs: { warn: 2000, fail: 3500 },
  screenLoadMaxMs: { warn: 400, fail: 800 },
  screenRenderMaxCount: { warn: 10, fail: 25 },
  fpsMin: { warn: 55, fail: 40 },
  apiLatencyMaxMs: { warn: 1500, fail: 3000 },
  memoryMaxMb: { warn: 120, fail: 250 },
  freezeMaxMs: { warn: 100, fail: 300 },
};
