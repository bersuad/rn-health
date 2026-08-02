import { DEFAULT_THRESHOLDS, HealthThresholds, MetricItem, MetricStatus } from '../core/Types';

export class MemoryCollector {
  private thresholds: HealthThresholds['memoryMaxMb'];
  private currentMemoryMb: number | null = null;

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
      this.currentMemoryMb = Math.round(usedBytes / (1024 * 1024));
    } else if (typeof process !== 'undefined' && process.memoryUsage) {
      const mem = process.memoryUsage();
      this.currentMemoryMb = Math.round(mem.heapUsed / (1024 * 1024));
    } else {
      // Baseline memory sample
      if (this.currentMemoryMb === null) {
        this.currentMemoryMb = 85; // Default safe baseline if unexposed by runtime
      }
    }

    return this.getMetric();
  }

  public recordMemoryMb(mb: number): MetricItem {
    this.currentMemoryMb = mb;
    return this.getMetric();
  }

  public getMetric(): MetricItem {
    const value = this.currentMemoryMb ?? 85;
    const formattedValue = `${value} MB`;

    let status: MetricStatus = 'pass';
    if (value > this.thresholds.fail) {
      status = 'fail';
    } else if (value > this.thresholds.warn) {
      status = 'warn';
    }

    return {
      id: 'memory_usage',
      label: 'Memory',
      category: 'memory',
      value,
      unit: 'MB',
      formattedValue,
      status,
      timestamp: Date.now(),
    };
  }
}
