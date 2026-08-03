import { HealthReportData } from '../core/Types';

export interface TerminalFormatterOptions {
  useColors?: boolean;
  includeRecommendations?: boolean;
  compact?: boolean;
}

export class TerminalFormatter {
  /**
   * Formats the report data into clean, copy-pasteable text/terminal format.
   */
  public static format(data: HealthReportData, options: TerminalFormatterOptions = {}): string {
    const { useColors = false, includeRecommendations = true, compact = false } = options;

    const lines: string[] = [];
    const divider = '------------------------';

    lines.push(divider);
    lines.push('APP HEALTH REPORT');
    lines.push(divider);
    lines.push('');
    lines.push('Health Score');
    
    // Add Score with grade if space permits
    const scoreStr = `${data.score.overallScore}/100`;
    lines.push(useColors ? this.colorScore(scoreStr, data.score.overallScore) : scoreStr);
    lines.push('');

    // Format individual metrics
    for (const metric of data.metrics) {
      const symbol = this.getSymbol(metric.status, useColors);
      
      if (compact) {
        // Single-line compact: ✓ Startup: 1.2 s
        lines.push(`${symbol} ${metric.label.padEnd(16)} ${metric.formattedValue}`);
      } else {
        // Double-line layout (matching user example):
        // ✓ Startup
        // 1.2 s
        lines.push(`${symbol} ${metric.label}`);
        lines.push(`${metric.formattedValue}`);
        lines.push('');
      }
    }

    lines.push(divider);

    // Section 2: User Navigation Trail
    if (data.navigationTrail && data.navigationTrail.length > 0) {
      lines.push('');
      lines.push('USER NAVIGATION TRAIL');
      lines.push(divider);
      lines.push('');

      for (let i = 0; i < data.navigationTrail.length; i++) {
        const item = data.navigationTrail[i];
        const stepNum = i + 1;
        const timeSpent = item.timeSpentMs ? `(Spent ${(item.timeSpentMs / 1000).toFixed(1)} s)` : '(Active)';
        const load = item.loadTimeMs ? ` [Load: ${item.loadTimeMs} ms]` : '';
        lines.push(`  ${stepNum}. ${item.screenName} ${timeSpent}${load}`);
      }

      lines.push('');
      lines.push(divider);
    }

    // Section 3: Crash Risk Audit
    if (data.crashRisks && data.crashRisks.risks.length > 0) {
      lines.push('');
      lines.push('CRASH RISK AUDIT');
      lines.push(divider);
      lines.push(`Crash Safety Score: ${data.crashRisks.riskScore}/100 (Risk Level: ${data.crashRisks.riskLevel})`);
      lines.push('');

      for (let i = 0; i < data.crashRisks.risks.length; i++) {
        const risk = data.crashRisks.risks[i];
        const num = i + 1;
        lines.push(`[${num}] [${risk.severity.toUpperCase()}] ${risk.title}`);
        lines.push(`    Impact: ${risk.impact}`);
        lines.push(`    Fix: ${risk.suggestedFix}`);
        if (risk.codeSnippet) {
          lines.push(`    Suggested Code:`);
          lines.push(`    ${risk.codeSnippet.replace(/\n/g, '\n    ')}`);
        }
        lines.push('');
      }
      lines.push(divider);
    }

    // Section 4: Actionable Recommendations
    if (includeRecommendations && data.recommendations.length > 0) {
      lines.push('');
      lines.push('ACTIONABLE RECOMMENDATIONS');
      lines.push(divider);
      lines.push('');

      for (let i = 0; i < data.recommendations.length; i++) {
        const rec = data.recommendations[i];
        const num = i + 1;
        lines.push(`[${num}] ${rec.title}`);
        lines.push(`   ${rec.suggestion}`);
        if (rec.codeSnippet) {
          lines.push('   Suggested code fix:');
          lines.push(`   ${rec.codeSnippet.replace(/\n/g, '\n   ')}`);
        }
        lines.push('');
      }
      lines.push(divider);
    }

    return lines.join('\n');
  }

  private static getSymbol(status: 'pass' | 'warn' | 'fail', useColors: boolean): string {
    if (status === 'pass') {
      return useColors ? '\x1b[32m✓\x1b[0m' : '✓';
    }
    if (status === 'warn') {
      return useColors ? '\x1b[33m⚠\x1b[0m' : '⚠';
    }
    return useColors ? '\x1b[31m❌\x1b[0m' : '❌';
  }

  private static colorScore(scoreText: string, score: number): string {
    if (score >= 90) return `\x1b[32m\x1b[1m${scoreText}\x1b[0m`;
    if (score >= 70) return `\x1b[33m\x1b[1m${scoreText}\x1b[0m`;
    return `\x1b[31m\x1b[1m${scoreText}\x1b[0m`;
  }
}
