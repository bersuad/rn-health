import { BatteryCollector } from '../collectors/BatteryCollector';
import { CpuCollector } from '../collectors/CpuCollector';
import { FpsCollector } from '../collectors/FpsCollector';
import { MemoryCollector } from '../collectors/MemoryCollector';
import { NetworkCollector } from '../collectors/NetworkCollector';
import { ScreenCollector } from '../collectors/ScreenCollector';
import { StartupCollector } from '../collectors/StartupCollector';
import { CrashScanner } from '../diagnostics/CrashScanner';
import { HtmlFormatter } from '../formatters/HtmlFormatter';
import { JsonFormatter } from '../formatters/JsonFormatter';
import { MarkdownFormatter } from '../formatters/MarkdownFormatter';
import { TerminalFormatter, TerminalFormatterOptions } from '../formatters/TerminalFormatter';

import { RecommendationEngine } from './RecommendationEngine';
import { ScoreCalculator } from './ScoreCalculator';
import { DEFAULT_THRESHOLDS, HealthReportConfig, HealthReportData, HealthThresholds, MetricItem } from './Types';

export class HealthMonitor {
  private static instance: HealthMonitor | null = null;

  public config: HealthReportConfig;
  public thresholds: HealthThresholds;

  public startupCollector: StartupCollector;
  public screenCollector: ScreenCollector;
  public fpsCollector: FpsCollector;
  public networkCollector: NetworkCollector;
  public memoryCollector: MemoryCollector;
  public batteryCollector: BatteryCollector;
  public cpuCollector: CpuCollector;
  public crashScanner: CrashScanner;

  private customMetrics: MetricItem[] = [];

  private constructor(config: HealthReportConfig = {}) {
    this.config = {
      appName: 'Mobile Application',
      autoStart: true,
      logToConsoleOnBackground: false,
      enableFetchInterceptor: true,
      enableFpsCollector: true,
      ...config,
    };

    this.thresholds = {
      ...DEFAULT_THRESHOLDS,
      ...config.thresholds,
    };

    // Initialize collectors with configured thresholds
    this.startupCollector = new StartupCollector(this.thresholds.startupMaxMs);
    this.screenCollector = new ScreenCollector(this.thresholds.screenLoadMaxMs, this.thresholds.screenRenderMaxCount);
    this.fpsCollector = new FpsCollector(this.thresholds.fpsMin, this.thresholds.freezeMaxMs);
    this.networkCollector = new NetworkCollector(this.thresholds.apiLatencyMaxMs);
    this.memoryCollector = new MemoryCollector(this.thresholds.memoryMaxMb);
    this.batteryCollector = new BatteryCollector();
    this.cpuCollector = new CpuCollector();
    this.crashScanner = new CrashScanner();

    if (this.config.enableFetchInterceptor) {
      this.networkCollector.startIntercepting();
    }

    if (this.config.enableFpsCollector) {
      this.fpsCollector.start();
    }
  }

  /**
   * Initializes the global HealthReport monitor instance with optional zero/low config.
   */
  public static init(config?: HealthReportConfig): HealthMonitor {
    if (!HealthMonitor.instance) {
      HealthMonitor.instance = new HealthMonitor(config);
    }
    return HealthMonitor.instance;
  }

  public static getInstance(): HealthMonitor {
    if (!HealthMonitor.instance) {
      return HealthMonitor.init();
    }
    return HealthMonitor.instance;
  }

  /**
   * Record custom metric manually.
   */
  public addMetric(metric: MetricItem) {
    this.customMetrics.push(metric);
  }

  /**
   * Generates the aggregated HealthReportData.
   */
  public generateReportData(): HealthReportData {
    const metrics: MetricItem[] = [];

    // 1. Cold & Warm Startup metrics
    metrics.push(this.startupCollector.getColdStartMetric());
    const warmMetric = this.startupCollector.getWarmStartMetric();
    if (warmMetric) {
      metrics.push(warmMetric);
    }

    // 2. Screen metrics
    const screenMetrics = this.screenCollector.getMetrics();
    if (screenMetrics.length > 0) {
      metrics.push(...screenMetrics);
    }

    // 3. FPS & Freeze metrics
    metrics.push(this.fpsCollector.getFpsMetric());
    const freezeMetric = this.fpsCollector.getFreezeMetric();
    // Always include freeze metric if freeze detected or as baseline
    metrics.push(freezeMetric);

    // 4. Network metrics
    const netMetrics = this.networkCollector.getMetrics();
    metrics.push(...netMetrics);

    // 5. Memory metric
    metrics.push(this.memoryCollector.sampleMemory());

    // 6. Battery & CPU metrics
    metrics.push(this.batteryCollector.getMetric());
    metrics.push(this.cpuCollector.getMetric());

    // 7. Custom metrics
    metrics.push(...this.customMetrics);

    // Filter duplicates by id if any
    const uniqueMetricsMap = new Map<string, MetricItem>();
    for (const m of metrics) {
      uniqueMetricsMap.set(m.id, m);
    }
    const finalMetrics = Array.from(uniqueMetricsMap.values());

    // Calculate score
    const scoreBreakdown = ScoreCalculator.calculateScore(finalMetrics);

    // Generate actionable recommendations
    const recommendations = RecommendationEngine.generateRecommendations(finalMetrics);

    // Scan for crash risks
    const crashRisks = this.crashScanner.scanRisks(finalMetrics, this.thresholds);

    const passCount = finalMetrics.filter((m) => m.status === 'pass').length;
    const warnCount = finalMetrics.filter((m) => m.status === 'warn').length;
    const failCount = finalMetrics.filter((m) => m.status === 'fail').length;

    return {
      appName: this.config.appName || 'Mobile Application',
      appVersion: this.config.appVersion,
      generatedAt: new Date().toLocaleString(),
      timestamp: Date.now(),
      score: scoreBreakdown,
      metrics: finalMetrics,
      recommendations,
      navigationTrail: this.screenCollector.getNavigationTrail(),
      crashRisks,
      summary: {
        totalMetrics: finalMetrics.length,
        passCount,
        warnCount,
        failCount,
      },
    };
  }

  /**
   * Output report formatted for Terminal / Console.
   */
  public getTerminalReport(options?: TerminalFormatterOptions): string {
    return TerminalFormatter.format(this.generateReportData(), options);
  }

  /**
   * Output report formatted for Markdown (PR / Issue).
   */
  public getMarkdownReport(): string {
    return MarkdownFormatter.format(this.generateReportData());
  }

  /**
   * Output report formatted for Standalone HTML Web View.
   */
  public getHtmlReport(): string {
    return HtmlFormatter.format(this.generateReportData());
  }

  /**
   * Output report formatted as JSON string.
   */
  public getJsonReport(pretty: boolean = true): string {
    return JsonFormatter.format(this.generateReportData(), pretty);
  }

  /**
   * Helper to print report directly to console.
   */
  public printReport(options?: TerminalFormatterOptions) {
    console.log(this.getTerminalReport(options));
  }

  /**
   * Resets all metric data.
   */
  public reset() {
    this.customMetrics = [];
    this.networkCollector.stopIntercepting();
    this.fpsCollector.stop();
  }
}
