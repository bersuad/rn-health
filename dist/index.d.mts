import React, { ComponentType } from 'react';

type MetricStatus = 'pass' | 'warn' | 'fail';
type MetricCategory = 'startup' | 'screen' | 'fps' | 'network' | 'memory' | 'freeze';
interface MetricItem {
    id: string;
    label: string;
    category: MetricCategory;
    value: number;
    unit: string;
    formattedValue: string;
    status: MetricStatus;
    renderCount?: number;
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
    getFpsMetric(): MetricItem;
    getFreezeMetric(): MetricItem;
}

declare class MemoryCollector {
    private thresholds;
    private currentMemoryMb;
    constructor(thresholds?: HealthThresholds['memoryMaxMb']);
    /**
     * Sample current JS heap memory footprint (if available in environment).
     */
    sampleMemory(): MetricItem;
    recordMemoryMb(mb: number): MetricItem;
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
    loadTimeMs: number;
    renderCount: number;
    lastUpdated: number;
}
declare class ScreenCollector {
    private screens;
    private navigationTrail;
    private screenThresholds;
    private renderThresholds;
    constructor(screenThresholds?: HealthThresholds['screenLoadMaxMs'], renderThresholds?: HealthThresholds['screenRenderMaxCount']);
    /**
     * Tracks a screen render event. Increment render count and update load duration.
     */
    trackScreenRender(screenName: string, loadTimeMs?: number): MetricItem;
    /**
     * Directly record a screen metric for testing or manual logging.
     */
    recordScreen(screenName: string, loadTimeMs: number, renderCount?: number): MetricItem;
    recordNavigation(screenName: string, loadTimeMs?: number): void;
    getNavigationTrail(): NavigationTrailItem[];
    getMetrics(): MetricItem[];
    private createMetricItem;
}

declare class StartupCollector {
    private startTime;
    private startupTimeMs;
    private thresholds;
    constructor(thresholds?: HealthThresholds['startupMaxMs']);
    /**
     * Marks app startup complete (e.g., first screen rendered or TTI reached).
     */
    markComplete(overrideTimeMs?: number): MetricItem;
    getMetric(): MetricItem;
    setStartupTime(timeMs: number): void;
}

interface TerminalFormatterOptions {
    useColors?: boolean;
    includeRecommendations?: boolean;
    compact?: boolean;
}
declare class TerminalFormatter {
    /**
     * Formats the report data into clean, copy-pasteable text/terminal format.
     */
    static format(data: HealthReportData, options?: TerminalFormatterOptions): string;
    private static getSymbol;
    private static colorScore;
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
     * Manually record network API call.
     */
    recordNetworkCall: (name: string, durationMs: number) => void;
    /**
     * Manually record app startup duration in milliseconds.
     */
    setStartupTimeMs: (ms: number) => void;
    /**
     * Reset all metric data.
     */
    reset: () => void;
};

export { DEFAULT_THRESHOLDS, FpsCollector, HealthMonitor, HealthReport, type HealthReportConfig, type HealthReportData, HealthReportOverlay, type HealthReportOverlayProps, type HealthScoreBreakdown, type HealthThresholds, HtmlFormatter, JsonFormatter, MarkdownFormatter, MemoryCollector, type MetricCategory, type MetricItem, type MetricStatus, NavigationTracker, type NavigationTrailItem, type NetworkCall, NetworkCollector, type Recommendation, RecommendationEngine, ScoreCalculator, ScreenCollector, type ScreenData, StartupCollector, TerminalFormatter, type TerminalFormatterOptions, type UseScreenTrackingOptions, HealthReport as default, useHealthReport, withHealthReport };
