import { DEFAULT_THRESHOLDS, HealthThresholds, MetricItem, MetricStatus } from '../core/Types';

export class StartupCollector {
  private startTime: number;
  private startupTimeMs: number | null = null;
  private thresholds: HealthThresholds['startupMaxMs'];

  constructor(thresholds: HealthThresholds['startupMaxMs'] = DEFAULT_THRESHOLDS.startupMaxMs) {
    this.thresholds = thresholds;
    // Capture initialization timestamp
    this.startTime = typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now();
  }

  /**
   * Marks app startup complete (e.g., first screen rendered or TTI reached).
   */
  public markComplete(overrideTimeMs?: number): MetricItem {
    if (overrideTimeMs !== undefined) {
      this.startupTimeMs = overrideTimeMs;
    } else {
      const now = typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now();
      this.startupTimeMs = Math.round(now - this.startTime);
    }

    return this.getMetric();
  }

  public getMetric(): MetricItem {
    const value = this.startupTimeMs ?? 0;
    const formattedValue = (value / 1000).toFixed(1) + ' s';

    let status: MetricStatus = 'pass';
    if (value > this.thresholds.fail) {
      status = 'fail';
    } else if (value > this.thresholds.warn) {
      status = 'warn';
    }

    return {
      id: 'startup_time',
      label: 'Startup',
      category: 'startup',
      value,
      unit: 's',
      formattedValue,
      status,
      timestamp: Date.now(),
    };
  }

  public setStartupTime(timeMs: number) {
    this.startupTimeMs = timeMs;
  }
}
