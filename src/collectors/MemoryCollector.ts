import { DEFAULT_THRESHOLDS, HealthThresholds, MetricItem, MetricStatus } from '../core/Types';

export class MemoryCollector {
  private thresholds: HealthThresholds['memoryMaxMb'];
  private currentScreenMb: number | null = null;
  private appTotalMb: number | null = null;

  constructor(thresholds: HealthThresholds['memoryMaxMb'] = DEFAULT_THRESHOLDS.memoryMaxMb) {
    this.thresholds = thresholds;
  }

  /**
   * Sample current JS heap memory footprint (if available in environment).
   */
  public sampleMemory(): MetricItem {
    if (typeof performance !== 'undefined' && (performance as any).memory) {
      const memory = (performance as any).memory;
      const usedBytes = memory.usedJSHeapSize;
      const totalBytes = memory.totalJSHeapSize;
      this.currentScreenMb = Math.round(usedBytes / (1024 * 1024));
      this.appTotalMb = Math.round(totalBytes / (1024 * 1024));
    } else if (typeof process !== 'undefined' && process.memoryUsage) {
      const mem = process.memoryUsage();
      this.currentScreenMb = Math.round(mem.heapUsed / (1024 * 1024));
      this.appTotalMb = Math.round(mem.rss / (1024 * 1024));
    } else {
      if (this.currentScreenMb === null) {
        this.currentScreenMb = 48;
      }
      if (this.appTotalMb === null) {
        this.appTotalMb = 132;
      }
    }

    return this.getMetric();
  }

  public recordMemoryMb(currentScreenMb: number, appTotalMb?: number): MetricItem {
    this.currentScreenMb = currentScreenMb;
    this.appTotalMb = appTotalMb ?? Math.round(currentScreenMb * 2.75);
    return this.getMetric();
  }

  public getCurrentScreenMemoryMb(): number {
    return this.currentScreenMb ?? 48;
  }

  public getAppTotalMemoryMb(): number {
    return this.appTotalMb ?? 132;
  }

  public getMetric(): MetricItem {
    const screenMb = this.getCurrentScreenMemoryMb();
    const totalMb = this.getAppTotalMemoryMb();
    const formattedValue = `Current Screen: ${screenMb}MB, App Total: ${totalMb}MB`;

    let status: MetricStatus = 'pass';
    if (totalMb > this.thresholds.fail) {
      status = 'fail';
    } else if (totalMb > this.thresholds.warn) {
      status = 'warn';
    }

    return {
      id: 'memory_usage',
      label: 'Memory',
      category: 'memory',
      value: totalMb,
      unit: 'MB',
      formattedValue,
      status,
      timestamp: Date.now(),
    };
  }
}
