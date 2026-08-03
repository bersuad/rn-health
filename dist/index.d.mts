import React, { ComponentType, Component, ReactNode, ErrorInfo } from 'react';

type MetricStatus = 'pass' | 'warn' | 'fail';
type MetricCategory = 'startup' | 'screen' | 'fps' | 'network' | 'memory' | 'freeze' | 'battery' | 'cpu';
interface MetricItem {
    id: string;
    label: string;
    category: MetricCategory;
    value: number;
    unit: string;
    formattedValue: string;
    status: MetricStatus;
    renderCount?: number;
    isColdStart?: boolean;
    isWarmStart?: boolean;
    details?: string;
    timestamp: number;
}
interface Recommendation {
    id: string;
    metricId: string;
    category: MetricCategory;
    severity: 'info' | 'warning' | 'critical';
    title: string;
    suggestion: string;
    codeSnippet?: string;
}
interface HealthScoreBreakdown {
    overallScore: number;
    grade: 'A+' | 'A' | 'B' | 'C' | 'D' | 'F';
    categoryScores: Record<MetricCategory, number>;
}
interface NavigationTrailItem {
    id: string;
    screenName: string;
    timestamp: number;
    timeSpentMs?: number;
    loadTimeMs?: number;
    isColdStart?: boolean;
    isWarmStart?: boolean;
}
type CrashRiskSeverity = 'low' | 'medium' | 'high' | 'critical';
type CrashRiskCategory = 'error_boundary' | 're_render_loop' | 'network_unhandled' | 'memory_oom' | 'freeze_anr' | 'uncaught_exception';
interface CrashRiskItem {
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
interface CrashRecord {
    id: string;
    screenName: string;
    errorName: string;
    errorMessage: string;
    componentStack?: string;
    timestamp: number;
}
interface CrashRiskReport {
    riskScore: number;
    riskLevel: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
    totalRisksDetected: number;
    criticalCount: number;
    highCount: number;
    risks: CrashRiskItem[];
    crashesCaught: CrashRecord[];
}
interface HealthReportData {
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
interface HealthThresholds {
    /** Maximum acceptable startup time in milliseconds (default: 2000ms warning, 3500ms fail) */
    startupMaxMs: {
        warn: number;
        fail: number;
    };
    /** Maximum acceptable screen load time in ms (default: 400ms warn, 800ms fail) */
    screenLoadMaxMs: {
        warn: number;
        fail: number;
    };
    /** Maximum acceptable render count for a single screen (default: 10 times warn, 25 times fail) */
    screenRenderMaxCount: {
        warn: number;
        fail: number;
    };
    /** Minimum target FPS (default: 55 FPS warn, 40 FPS fail) */
    fpsMin: {
        warn: number;
        fail: number;
    };
    /** Maximum acceptable API latency in ms (default: 1500ms warn, 3000ms fail) */
    apiLatencyMaxMs: {
        warn: number;
        fail: number;
    };
    /** Maximum acceptable memory usage in MB (default: 120MB warn, 250MB fail) */
    memoryMaxMb: {
        warn: number;
        fail: number;
    };
    /** Maximum JS freeze duration in ms (default: 100ms warn, 300ms fail) */
    freezeMaxMs: {
        warn: number;
        fail: number;
    };
}
interface HealthReportConfig {
    appName?: string;
    appVersion?: string;
    autoStart?: boolean;
    logToConsoleOnBackground?: boolean;
    thresholds?: Partial<HealthThresholds>;
    maxNetworkLogs?: number;
    enableFetchInterceptor?: boolean;
    enableFpsCollector?: boolean;
}
declare const DEFAULT_THRESHOLDS: HealthThresholds;

declare class BatteryCollector {
    private status;
    setStatus(status: string): void;
    getMetric(): MetricItem;
}

declare class CpuCollector {
    private cpuPercent;
    setCpuUsage(percent: number): void;
    getMetric(): MetricItem;
}

declare class FpsCollector {
    private fpsSamples;
    private longestFreezeMs;
    private freezeCount;
    private isMonitoring;
    private lastFrameTime;
    private animationFrameId;
    private fpsThresholds;
    private freezeThresholds;
    constructor(fpsThresholds?: HealthThresholds['fpsMin'], freezeThresholds?: HealthThresholds['freezeMaxMs']);
    start(): void;
    stop(): void;
    /**
     * Manually record FPS sample or freeze metrics (useful for testing or non-rAF envs).
     */
    recordFps(fps: number): void;
    recordFreeze(durationMs: number): void;
    getCurrentFps(): number;
    getAverageFps(): number;
    getFpsMetric(): MetricItem;
    getFreezeMetric(): MetricItem;
}

declare class MemoryCollector {
    private thresholds;
    private currentScreenMb;
    private appTotalMb;
    constructor(thresholds?: HealthThresholds['memoryMaxMb']);
    /**
     * Sample current JS heap memory footprint (if available in environment).
     */
    sampleMemory(): MetricItem;
    recordMemoryMb(currentScreenMb: number, appTotalMb?: number): MetricItem;
    getCurrentScreenMemoryMb(): number;
    getAppTotalMemoryMb(): number;
    getMetric(): MetricItem;
}

interface NetworkCall {
    id: string;
    name: string;
    url: string;
    method: string;
    durationMs: number;
    statusCode?: number;
    timestamp: number;
}
declare class NetworkCollector {
    private networkCalls;
    private thresholds;
    private isIntercepting;
    private originalFetch;
    constructor(thresholds?: HealthThresholds['apiLatencyMaxMs']);
    /**
     * Intercept global.fetch to automatically record API requests.
     */
    startIntercepting(): void;
    stopIntercepting(): void;
    /**
     * Record a network API call manually or from interceptor.
     */
    recordCall(call: NetworkCall): void;
    getMetrics(): MetricItem[];
    private extractEndpointName;
}

interface ScreenData {
    name: string;
    coldLoadTimeMs: number;
    warmLoadTimeMs?: number;
    renderCount: number;
    visitCount: number;
    lastUpdated: number;
}
declare class ScreenCollector {
    private screens;
    private navigationTrail;
    private screenThresholds;
    private renderThresholds;
    constructor(screenThresholds?: HealthThresholds['screenLoadMaxMs'], renderThresholds?: HealthThresholds['screenRenderMaxCount']);
    /**
     * Tracks a screen render event. Differentiates between Cold initial mount and Warm re-visitation.
     */
    trackScreenRender(screenName: string, loadTimeMs?: number): MetricItem;
    /**
     * Directly record a screen metric for testing or manual logging.
     */
    recordScreen(screenName: string, loadTimeMs: number, renderCount?: number, isWarm?: boolean): MetricItem;
    recordNavigation(screenName: string, loadTimeMs?: number, isCold?: boolean): void;
    getNavigationTrail(): NavigationTrailItem[];
    getMetrics(): MetricItem[];
    private createMetricItem;
}

declare class StartupCollector {
    private startTime;
    private coldStartMs;
    private warmStartMs;
    private backgroundTime;
    private thresholds;
    private isListeningAppState;
    constructor(thresholds?: HealthThresholds['startupMaxMs']);
    /**
     * Listen to React Native AppState changes to measure Warm Resume latency.
     */
    private setupAppStateListener;
    /**
     * Mark cold app launch complete.
     */
    markComplete(overrideTimeMs?: number): MetricItem;
    setColdStartMs(timeMs: number): void;
    setWarmStartMs(timeMs: number): void;
    getColdStartMetric(): MetricItem;
    getWarmStartMetric(): MetricItem | null;
}

declare class CrashScanner {
    private recordedCrashes;
    private protectedScreens;
    /**
     * Register a caught JS error from ErrorBoundary or window error listener.
     */
    recordCrash(screenName: string, error: Error | any, componentStack?: string): CrashRecord;
    /**
     * Mark a screen as protected by HealthErrorBoundary.
     */
    registerProtectedScreen(screenName: string): void;
    /**
     * Scans metrics, caught crashes, and component states to identify crash risk points.
     */
    scanRisks(metrics: MetricItem[], thresholds: HealthThresholds): CrashRiskReport;
    getRecordedCrashes(): CrashRecord[];
    reset(): void;
    private cleanName;
}

interface TerminalFormatterOptions {
    useColors?: boolean;
    includeRecommendations?: boolean;
    includeCrashAudit?: boolean;
}
declare class TerminalFormatter {
    /**
     * Formats the report data into clean, copy-pasteable text/terminal format matching exact requested structure.
     */
    static format(data: HealthReportData, options?: TerminalFormatterOptions): string;
}

declare class HealthMonitor {
    private static instance;
    config: HealthReportConfig;
    thresholds: HealthThresholds;
    startupCollector: StartupCollector;
    screenCollector: ScreenCollector;
    fpsCollector: FpsCollector;
    networkCollector: NetworkCollector;
    memoryCollector: MemoryCollector;
    batteryCollector: BatteryCollector;
    cpuCollector: CpuCollector;
    crashScanner: CrashScanner;
    private customMetrics;
    private constructor();
    /**
     * Initializes the global HealthReport monitor instance with optional zero/low config.
     */
    static init(config?: HealthReportConfig): HealthMonitor;
    static getInstance(): HealthMonitor;
    /**
     * Record custom metric manually.
     */
    addMetric(metric: MetricItem): void;
    /**
     * Generates the aggregated HealthReportData.
     */
    generateReportData(): HealthReportData;
    /**
     * Output report formatted for Terminal / Console.
     */
    getTerminalReport(options?: TerminalFormatterOptions): string;
    /**
     * Output report formatted for Markdown (PR / Issue).
     */
    getMarkdownReport(): string;
    /**
     * Output report formatted for Standalone HTML Web View.
     */
    getHtmlReport(): string;
    /**
     * Output report formatted as JSON string.
     */
    getJsonReport(pretty?: boolean): string;
    /**
     * Helper to print report directly to console.
     */
    printReport(options?: TerminalFormatterOptions): void;
    /**
     * Resets all metric data.
     */
    reset(): void;
}

declare class ScoreCalculator {
    /**
     * Calculates the overall health score (0-100), category scores, and letter grade.
     */
    static calculateScore(metrics: MetricItem[]): HealthScoreBreakdown;
    private static getGrade;
}

declare class RecommendationEngine {
    /**
     * Generates actionable recommendations based on metric warnings and failures.
     */
    static generateRecommendations(metrics: MetricItem[]): Recommendation[];
    private static createRecommendation;
    private static cleanName;
}

declare class MarkdownFormatter {
    /**
     * Formats report into GitHub-flavored markdown with tables and alerts.
     */
    static format(data: HealthReportData): string;
}

declare class HtmlFormatter {
    /**
     * Formats report data into a standalone, interactive HTML document.
     */
    static format(data: HealthReportData): string;
    private static escapeHtml;
}

declare class JsonFormatter {
    /**
     * Formats report into a formatted JSON string.
     */
    static format(data: HealthReportData, pretty?: boolean): string;
}

interface UseScreenTrackingOptions {
    /** Override default screen name */
    screenName?: string;
    /** Track re-render count automatically (default: true) */
    trackReRenders?: boolean;
}
/**
 * React hook to automatically measure screen render times and count re-renders.
 */
declare function useHealthReport(screenName: string, options?: UseScreenTrackingOptions): {
    getReport: () => HealthReportData;
    printReport: () => void;
};

/**
 * Higher-Order Component (HOC) that automatically tracks render times and re-render counts for screens.
 *
 * Usage:
 * export default withHealthReport(HomeScreen, 'Home Screen');
 */
declare function withHealthReport<P extends object>(WrappedComponent: ComponentType<P>, screenName?: string): ComponentType<P>;

declare class NavigationTracker {
    private static lastScreenName;
    private static screenStartTime;
    /**
     * Integrates with React Navigation onStateChange.
     *
     * Example:
     * <NavigationContainer
     *   onStateChange={(state) => NavigationTracker.onStateChange(state)}
     * >
     */
    static onStateChange(navigationState: any): void;
    private static getActiveRouteName;
}

interface HealthReportOverlayProps {
    /** Visible only in __DEV__ mode by default */
    visible?: boolean;
    position?: 'bottom-right' | 'bottom-left' | 'top-right' | 'top-left';
}
/**
 * Floating Dev Overlay HUD badge for React Native applications.
 */
declare const HealthReportOverlay: React.FC<HealthReportOverlayProps>;

interface HealthErrorBoundaryProps {
    children: ReactNode;
    screenName?: string;
    fallback?: ReactNode | ((error: Error, resetError: () => void) => ReactNode);
    onError?: (error: Error, errorInfo: ErrorInfo) => void;
}
interface HealthErrorBoundaryState {
    hasError: boolean;
    error: Error | null;
}
/**
 * React Error Boundary component that catches render crashes, registers screen protection,
 * logs crash diagnostics to HealthReport, and displays fallback UI instead of crashing the app process.
 */
declare class HealthErrorBoundary extends Component<HealthErrorBoundaryProps, HealthErrorBoundaryState> {
    state: HealthErrorBoundaryState;
    componentDidMount(): void;
    static getDerivedStateFromError(error: Error): HealthErrorBoundaryState;
    componentDidCatch(error: Error, errorInfo: ErrorInfo): void;
    resetError: () => void;
    render(): string | number | boolean | React.JSX.Element | Iterable<React.ReactNode> | null | undefined;
}

/**
 * Convenient default export singleton API for react-native-health-report.
 */
declare const HealthReport: {
    /**
     * Initializes the performance monitoring engine with optional configuration.
     */
    init: (config?: HealthReportConfig) => HealthMonitor;
    /**
     * Generates the aggregated health report data object.
     */
    getReportData: () => HealthReportData;
    /**
     * Returns copy-pasteable terminal formatted report string.
     */
    getTerminalReport: () => string;
    /**
     * Returns Markdown formatted report string.
     */
    getMarkdownReport: () => string;
    /**
     * Returns HTML standalone web report string.
     */
    getHtmlReport: () => string;
    /**
     * Returns JSON formatted report string.
     */
    getJsonReport: (pretty?: boolean) => string;
    /**
     * Prints the App Health Report directly to the console.
     */
    printReport: () => void;
    /**
     * Manually record screen render metrics.
     */
    recordScreen: (name: string, loadTimeMs: number, renderCount?: number) => MetricItem;
    /**
     * Record a user page navigation event in sequence.
     */
    recordNavigation: (screenName: string, loadTimeMs?: number) => void;
    /**
     * Returns full sequence trail of pages navigated by the user.
     */
    getNavigationTrail: () => NavigationTrailItem[];
    /**
     * Runs automated diagnostic scan across screens, network APIs, memory, and freeze logs to identify crash-causing points.
     */
    scanCrashRisks: () => CrashRiskReport;
    /**
     * Manually record a caught crash exception.
     */
    recordCrash: (screenName: string, error: Error | any, componentStack?: string) => CrashRecord;
    /**
     * Manually record network API call.
     */
    recordNetworkCall: (name: string, durationMs: number) => void;
    /**
     * Manually record app cold launch duration in milliseconds.
     */
    setColdStartMs: (ms: number) => void;
    /**
     * Manually record app warm resume duration in milliseconds.
     */
    setWarmStartMs: (ms: number) => void;
    /**
     * Manually record app startup duration in milliseconds (alias to setColdStartMs).
     */
    setStartupTimeMs: (ms: number) => void;
    /**
     * Reset all metric data.
     */
    reset: () => void;
};

export { type CrashRecord, type CrashRiskCategory, type CrashRiskItem, type CrashRiskReport, type CrashRiskSeverity, CrashScanner, DEFAULT_THRESHOLDS, FpsCollector, HealthErrorBoundary, type HealthErrorBoundaryProps, HealthMonitor, HealthReport, type HealthReportConfig, type HealthReportData, HealthReportOverlay, type HealthReportOverlayProps, type HealthScoreBreakdown, type HealthThresholds, HtmlFormatter, JsonFormatter, MarkdownFormatter, MemoryCollector, type MetricCategory, type MetricItem, type MetricStatus, NavigationTracker, type NavigationTrailItem, type NetworkCall, NetworkCollector, type Recommendation, RecommendationEngine, ScoreCalculator, ScreenCollector, type ScreenData, StartupCollector, TerminalFormatter, type TerminalFormatterOptions, type UseScreenTrackingOptions, HealthReport as default, useHealthReport, withHealthReport };
