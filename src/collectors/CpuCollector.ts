import { MetricItem, MetricStatus } from '../core/Types';

export class CpuCollector {
  private cpuPercent: number = 18;

  public setCpuUsage(percent: number) {
    this.cpuPercent = percent;
  }

  public getMetric(): MetricItem {
    const formattedValue = `${Math.round(this.cpuPercent)}%`;
    let status: MetricStatus = 'pass';
    if (this.cpuPercent > 70) {
      status = 'fail';
    } else if (this.cpuPercent > 45) {
      status = 'warn';
    }

    return {
      id: 'cpu_usage',
      label: 'CPU',
      category: 'cpu',
      value: this.cpuPercent,
      unit: '%',
      formattedValue,
      status,
      timestamp: Date.now(),
    };
  }
}
