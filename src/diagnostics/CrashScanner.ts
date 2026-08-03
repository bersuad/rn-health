import {
  CrashRecord,
  CrashRiskItem,
  CrashRiskReport,
  CrashRiskSeverity,
  HealthThresholds,
  MetricItem,
} from '../core/Types';

export class CrashScanner {
  private recordedCrashes: CrashRecord[] = [];
  private protectedScreens: Set<string> = new Set();

  /**
   * Register a caught JS error from ErrorBoundary or window error listener.
   */
  public recordCrash(screenName: string, error: Error | any, componentStack?: string): CrashRecord {
    const crashRecord: CrashRecord = {
      id: `crash_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      screenName,
      errorName: error?.name || 'Error',
      errorMessage: error?.message || String(error),
      componentStack,
      timestamp: Date.now(),
    };
    this.recordedCrashes.push(crashRecord);
    return crashRecord;
  }

  /**
   * Mark a screen as protected by HealthErrorBoundary.
   */
  public registerProtectedScreen(screenName: string) {
    this.protectedScreens.add(screenName);
  }

  /**
   * Scans metrics, caught crashes, and component states to identify crash risk points.
   */
  public scanRisks(metrics: MetricItem[], thresholds: HealthThresholds): CrashRiskReport {
    const risks: CrashRiskItem[] = [];

    // 1. Check for caught crashes from ErrorBoundary
    for (const crash of this.recordedCrashes) {
      risks.push({
        id: `risk_crash_${crash.id}`,
        screenName: crash.screenName,
        category: 'uncaught_exception',
        severity: 'critical',
        title: `Uncaught Exception on Screen: ${crash.screenName}`,
        description: `JS crash occurred on ${crash.screenName}: "${crash.errorMessage}". Unhandled render exceptions unmount the application tree.`,
        impact: 'Immediate application crash or white screen for user.',
        suggestedFix: 'Wrap screen in HealthErrorBoundary and validate state/prop nullish access before rendering.',
        codeSnippet: `<HealthErrorBoundary screenName="${crash.screenName}">\n  <${crash.screenName} />\n</HealthErrorBoundary>`,
        timestamp: crash.timestamp,
      });
    }

    // 2. Scan for Infinite Re-render / Stack Overflow Risks
    for (const m of metrics) {
      if (m.category === 'screen' && m.renderCount && m.renderCount >= thresholds.screenRenderMaxCount.warn) {
        const isCritical = m.renderCount >= thresholds.screenRenderMaxCount.fail;
        risks.push({
          id: `risk_rerender_${m.id}`,
          screenName: m.label,
          category: 're_render_loop',
          severity: isCritical ? 'critical' : 'high',
          title: `Infinite Re-render Loop Risk: ${m.label}`,
          description: `Screen ${m.label} rendered ${m.renderCount} times. Excessive render loops risk triggering Maximum Call Stack Exceeded stack overflow crashes.`,
          impact: 'JS thread lockup, device overheating, and eventual stack overflow app crash.',
          suggestedFix: `Wrap ${m.label} in React.memo() and remove inline object literals or unmemoized callback props from JSX.`,
          codeSnippet: `export const ${this.cleanName(m.label)} = React.memo(BaseScreen);`,
          timestamp: m.timestamp,
        });
      }
    }

    // 3. Scan for JS Thread Deadlock / Watchdog ANR Kills
    for (const m of metrics) {
      if (m.category === 'freeze' && m.value >= thresholds.freezeMaxMs.warn) {
        const isCritical = m.value >= thresholds.freezeMaxMs.fail;
        risks.push({
          id: `risk_freeze_${m.id}`,
          screenName: 'Global JS Thread',
          category: 'freeze_anr',
          severity: isCritical ? 'critical' : 'high',
          title: `JS Event Loop Stall (${m.formattedValue})`,
          description: `Detected JS main thread freeze for ${m.formattedValue}. Mobile OS watchdog timers forcibly kill apps that fail to process UI events for extended durations.`,
          impact: 'OS Watchdog kill (Application Not Responding / ANR crash).',
          suggestedFix: 'Break down synchronous data loops using requestAnimationFrame or defer heavy work using InteractionManager.',
          codeSnippet: `requestAnimationFrame(() => {\n  // Execute chunked heavy task\n});`,
          timestamp: m.timestamp,
        });
      }
    }

    // 4. Scan for Heap Memory Out-Of-Memory (OOM) Kills
    for (const m of metrics) {
      if (m.category === 'memory' && m.value >= thresholds.memoryMaxMb.warn) {
        const isCritical = m.value >= thresholds.memoryMaxMb.fail;
        risks.push({
          id: `risk_memory_${m.id}`,
          screenName: 'Heap Memory',
          category: 'memory_oom',
          severity: isCritical ? 'critical' : 'high',
          title: `High Memory OOM Risk (${m.formattedValue})`,
          description: `Heap memory usage reached ${m.formattedValue}. On mobile devices with tight RAM limits, high memory consumption triggers OS Low Memory Killer (LMK) process termination.`,
          impact: 'Operating system forcibly kills app process without warning.',
          suggestedFix: 'Clean up unmounted screen subscriptions, event listeners, and clear large unresized image buffers.',
          codeSnippet: `useEffect(() => {\n  const sub = eventEmitter.addListener('update', handler);\n  return () => sub.remove(); // Cleanup listener\n}, []);`,
          timestamp: m.timestamp,
        });
      }
    }

    // 5. Scan for Unhandled Network API Failures
    for (const m of metrics) {
      if (m.category === 'network' && (m.status === 'warn' || m.status === 'fail')) {
        risks.push({
          id: `risk_network_${m.id}`,
          screenName: m.label,
          category: 'network_unhandled',
          severity: m.status === 'fail' ? 'high' : 'medium',
          title: `Unhandled Network Response Risk: ${m.label}`,
          description: `API request ${m.label} is taking ${m.formattedValue} or returning HTTP errors. Directly rendering API properties without nullish checks causes "Cannot read properties of undefined" runtime crashes.`,
          impact: 'TypeError runtime crash when trying to access properties of failed/null API response objects.',
          suggestedFix: 'Use optional chaining (response?.data?.item) and render fallback error states for failed API calls.',
          codeSnippet: `const title = data?.user?.profile?.title ?? 'Default';`,
          timestamp: m.timestamp,
        });
      }
    }

    // 6. Check for Unprotected Screens (Missing ErrorBoundary)
    for (const m of metrics) {
      if (m.category === 'screen' && !this.protectedScreens.has(m.label)) {
        risks.push({
          id: `risk_unprotected_${m.id}`,
          screenName: m.label,
          category: 'error_boundary',
          severity: 'medium',
          title: `Unprotected Screen (No Error Boundary): ${m.label}`,
          description: `Screen ${m.label} is rendered without HealthErrorBoundary. Unhandled component exceptions anywhere in this component tree will crash the entire app.`,
          impact: 'Any unhandled JS render exception will crash the whole application.',
          suggestedFix: `Wrap ${m.label} in HealthErrorBoundary or withHealthReport() HOC.`,
          codeSnippet: `export default withHealthReport(${this.cleanName(m.label)}, '${m.label}');`,
          timestamp: m.timestamp,
        });
      }
    }

    // Count severity buckets
    const criticalCount = risks.filter((r) => r.severity === 'critical').length;
    const highCount = risks.filter((r) => r.severity === 'high').length;

    // Calculate Crash Safety Score (100 = completely safe, 0 = severe crash risk)
    let scoreDeduction = criticalCount * 30 + highCount * 15;
    const mediumCount = risks.filter((r) => r.severity === 'medium').length;
    scoreDeduction += mediumCount * 5;

    const riskScore = Math.max(0, Math.min(100, 100 - scoreDeduction));

    let riskLevel: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL' = 'LOW';
    if (riskScore < 50 || criticalCount > 0) {
      riskLevel = 'CRITICAL';
    } else if (riskScore < 70 || highCount > 0) {
      riskLevel = 'HIGH';
    } else if (riskScore < 85 || mediumCount > 0) {
      riskLevel = 'MEDIUM';
    }

    return {
      riskScore,
      riskLevel,
      totalRisksDetected: risks.length,
      criticalCount,
      highCount,
      risks,
      crashesCaught: [...this.recordedCrashes],
    };
  }

  public getRecordedCrashes(): CrashRecord[] {
    return [...this.recordedCrashes];
  }

  public reset() {
    this.recordedCrashes = [];
    this.protectedScreens.clear();
  }

  private cleanName(name: string): string {
    return name.replace(/[^a-zA-Z0-9]/g, '');
  }
}
