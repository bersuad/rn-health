import { HealthReportData } from '../core/Types';

export class JsonFormatter {
  /**
   * Formats report into a formatted JSON string.
   */
  public static format(data: HealthReportData, pretty: boolean = true): string {
    return JSON.stringify(data, null, pretty ? 2 : undefined);
  }
}
