import { DEFAULT_THRESHOLDS, HealthThresholds, MetricItem, MetricStatus } from '../core/Types';

export interface NetworkCall {
  id: string;
  name: string;
  url: string;
  method: string;
  durationMs: number;
  statusCode?: number;
  timestamp: number;
}

export class NetworkCollector {
  private networkCalls: NetworkCall[] = [];
  private thresholds: HealthThresholds['apiLatencyMaxMs'];
  private isIntercepting: boolean = false;
  private originalFetch: typeof fetch | null = null;

  constructor(thresholds: HealthThresholds['apiLatencyMaxMs'] = DEFAULT_THRESHOLDS.apiLatencyMaxMs) {
    this.thresholds = thresholds;
  }

  /**
   * Intercept global.fetch to automatically record API requests.
   */
  public startIntercepting() {
    if (this.isIntercepting || typeof globalThis === 'undefined' || !globalThis.fetch) {
      return;
    }

    this.originalFetch = globalThis.fetch;
    const self = this;

    globalThis.fetch = async function (input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
      const startTime = typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now();
      const urlString = typeof input === 'string' ? input : (input instanceof URL ? input.toString() : (input as Request).url || 'API');
      const method = init?.method || 'GET';

      try {
        const response = await self.originalFetch!(input, init);
        const endTime = typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now();
        const durationMs = Math.round(endTime - startTime);

        self.recordCall({
          id: `net_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
          name: self.extractEndpointName(urlString),
          url: urlString,
          method,
          durationMs,
          statusCode: response.status,
          timestamp: Date.now(),
        });

        return response;
      } catch (error) {
        const endTime = typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now();
        const durationMs = Math.round(endTime - startTime);

        self.recordCall({
          id: `net_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
          name: self.extractEndpointName(urlString),
          url: urlString,
          method,
          durationMs,
          statusCode: 0,
          timestamp: Date.now(),
        });

        throw error;
      }
    };

    this.isIntercepting = true;
  }

  public stopIntercepting() {
    if (this.isIntercepting && this.originalFetch && typeof globalThis !== 'undefined') {
      globalThis.fetch = this.originalFetch;
      this.originalFetch = null;
      this.isIntercepting = false;
    }
  }

  /**
   * Record a network API call manually or from interceptor.
   */
  public recordCall(call: NetworkCall) {
    this.networkCalls.push(call);
  }

  public getMetrics(): MetricItem[] {
    // Group by API name and get worst / average latency
    const grouped: Map<string, NetworkCall[]> = new Map();
    for (const call of this.networkCalls) {
      const list = grouped.get(call.name) || [];
      list.push(call);
      grouped.set(call.name, list);
    }

    const metrics: MetricItem[] = [];

    for (const [name, calls] of grouped.entries()) {
      const totalDuration = calls.reduce((acc, c) => acc + c.durationMs, 0);
      const avgDuration = Math.round(totalDuration / calls.length);

      const formattedValue = avgDuration >= 1000
        ? `${(avgDuration / 1000).toFixed(1)} s`
        : `${avgDuration} ms`;

      let status: MetricStatus = 'pass';
      if (avgDuration > this.thresholds.fail) {
        status = 'fail';
      } else if (avgDuration > this.thresholds.warn) {
        status = 'warn';
      }

      metrics.push({
        id: `net_${name.toLowerCase().replace(/[^a-z0-9]/g, '_')}`,
        label: name,
        category: 'network',
        value: avgDuration,
        unit: avgDuration >= 1000 ? 's' : 'ms',
        formattedValue,
        status,
        details: `${calls.length} request${calls.length > 1 ? 's' : ''}`,
        timestamp: calls[calls.length - 1].timestamp,
      });
    }

    return metrics;
  }

  private extractEndpointName(urlStr: string): string {
    try {
      const url = new URL(urlStr, 'http://localhost');
      const parts = url.pathname.split('/').filter(Boolean);
      if (parts.length === 0) return 'API Root';

      // e.g. /api/users -> "Users API", /v1/auth/login -> "Login API"
      const lastPart = parts[parts.length - 1];
      const clean = lastPart.charAt(0).toUpperCase() + lastPart.slice(1);
      return `${clean} API`;
    } catch {
      return 'Users API';
    }
  }
}
