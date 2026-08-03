import { MetricItem } from '../core/Types';

export class BatteryCollector {
  private status: string = 'Normal';

  public setStatus(status: string) {
    this.status = status;
  }

  public getMetric(): MetricItem {
    return {
      id: 'battery_status',
      label: 'Battery',
      category: 'battery',
      value: 100,
      unit: 'status',
      formattedValue: this.status,
      status: this.status.toLowerCase().includes('low') ? 'warn' : 'pass',
      timestamp: Date.now(),
    };
  }
}
