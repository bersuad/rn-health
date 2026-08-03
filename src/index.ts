import { HealthMonitor } from './core/HealthMonitor';
import { HealthReportConfig, HealthReportData, MetricItem, Recommendation } from './core/Types';

export * from './core/Types';
export * from './core/ScoreCalculator';
export * from './core/RecommendationEngine';
export * from './core/HealthMonitor';

export * from './collectors/StartupCollector';
export * from './collectors/ScreenCollector';
export * from './collectors/FpsCollector';
export * from './collectors/NetworkCollector';
export * from './collectors/MemoryCollector';

export * from './formatters/TerminalFormatter';
export * from './formatters/MarkdownFormatter';
export * from './formatters/HtmlFormatter';
export * from './formatters/JsonFormatter';

export * from './diagnostics/CrashScanner';
export * from './react/useHealthReport';
export * from './react/withHealthReport';
export * from './react/NavigationTracker';
export * from './react/HealthReportOverlay';
export * from './react/HealthErrorBoundary';

/**
 * Convenient default export singleton API for react-native-health-report.
 */
export const HealthReport = {
  /**
   * Initializes the performance monitoring engine with optional configuration.
   */
  init: (config?: HealthReportConfig) => HealthMonitor.init(config),

  /**
   * Generates the aggregated health report data object.
   */
  getReportData: (): HealthReportData => HealthMonitor.getInstance().generateReportData(),

  /**
   * Returns copy-pasteable terminal formatted report string.
   */
  getTerminalReport: (): string => HealthMonitor.getInstance().getTerminalReport(),

  /**
   * Returns Markdown formatted report string.
   */
  getMarkdownReport: (): string => HealthMonitor.getInstance().getMarkdownReport(),

  /**
   * Returns HTML standalone web report string.
   */
  getHtmlReport: (): string => HealthMonitor.getInstance().getHtmlReport(),

  /**
   * Returns JSON formatted report string.
   */
  getJsonReport: (pretty?: boolean): string => HealthMonitor.getInstance().getJsonReport(pretty),

  /**
   * Prints the App Health Report directly to the console.
   */
  printReport: () => HealthMonitor.getInstance().printReport(),

  /**
   * Manually record screen render metrics.
   */
  recordScreen: (name: string, loadTimeMs: number, renderCount: number = 1) =>
    HealthMonitor.getInstance().screenCollector.recordScreen(name, loadTimeMs, renderCount),

  /**
   * Record a user page navigation event in sequence.
   */
  recordNavigation: (screenName: string, loadTimeMs?: number) =>
    HealthMonitor.getInstance().screenCollector.recordNavigation(screenName, loadTimeMs),

  /**
   * Returns full sequence trail of pages navigated by the user.
   */
  getNavigationTrail: () => HealthMonitor.getInstance().screenCollector.getNavigationTrail(),

  /**
   * Runs automated diagnostic scan across screens, network APIs, memory, and freeze logs to identify crash-causing points.
   */
  scanCrashRisks: () => {
    const monitor = HealthMonitor.getInstance();
    const data = monitor.generateReportData();
    return data.crashRisks;
  },

  /**
   * Manually record a caught crash exception.
   */
  recordCrash: (screenName: string, error: Error | any, componentStack?: string) =>
    HealthMonitor.getInstance().crashScanner.recordCrash(screenName, error, componentStack),

  /**
   * Manually record network API call.
   */
  recordNetworkCall: (name: string, durationMs: number) =>
    HealthMonitor.getInstance().networkCollector.recordCall({
      id: `net_${Date.now()}`,
      name,
      url: name,
      method: 'GET',
      durationMs,
      timestamp: Date.now(),
    }),

  /**
   * Manually record app cold launch duration in milliseconds.
   */
  setColdStartMs: (ms: number) => HealthMonitor.getInstance().startupCollector.setColdStartMs(ms),

  /**
   * Manually record app warm resume duration in milliseconds.
   */
  setWarmStartMs: (ms: number) => HealthMonitor.getInstance().startupCollector.setWarmStartMs(ms),

  /**
   * Manually record app startup duration in milliseconds (alias to setColdStartMs).
   */
  setStartupTimeMs: (ms: number) => HealthMonitor.getInstance().startupCollector.setColdStartMs(ms),

  /**
   * Reset all metric data.
   */
  reset: () => HealthMonitor.getInstance().reset(),
};

export default HealthReport;
