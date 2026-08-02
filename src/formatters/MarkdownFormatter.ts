import { HealthReportData } from '../core/Types';

export class MarkdownFormatter {
  /**
   * Formats report into GitHub-flavored markdown with tables and alerts.
   */
  public static format(data: HealthReportData): string {
    const lines: string[] = [];

    lines.push(`# App Health Report: **${data.appName}**`);
    lines.push(`> Generated at: \`${data.generatedAt}\``);
    lines.push('');

    // Score Banner
    lines.push(`## Health Score: **${data.score.overallScore}/100** (Grade: \`${data.score.grade}\`)`);
    lines.push('');

    // Metrics Table
    lines.push('### Key Performance Indicators');
    lines.push('');
    lines.push('| Status | Metric | Value | Category |');
    lines.push('| :---: | :--- | :--- | :--- |');

    for (const metric of data.metrics) {
      const statusBadge = metric.status === 'pass' ? 'Pass' : (metric.status === 'warn' ? 'Warning' : 'Critical');
      lines.push(`| ${statusBadge} | **${metric.label}** | \`${metric.formattedValue}\` | \`${metric.category}\` |`);
    }

    lines.push('');

    // Recommendations Section
    if (data.recommendations.length > 0) {
      lines.push('### Actionable Recommendations');
      lines.push('');

      for (const rec of data.recommendations) {
        const alertType = rec.severity === 'critical' ? 'CAUTION' : 'WARNING';
        lines.push(`> [!${alertType}]`);
        lines.push(`> **${rec.title}**`);
        lines.push(`> ${rec.suggestion}`);
        if (rec.codeSnippet) {
          lines.push('> ```ts');
          const snippetLines = rec.codeSnippet.split('\n');
          for (const line of snippetLines) {
            lines.push(`> ${line}`);
          }
          lines.push('> ```');
        }
        lines.push('');
      }
    } else {
      lines.push('> [!NOTE]');
      lines.push('> Great job! All performance metrics passed standard health thresholds.');
      lines.push('');
    }

    return lines.join('\n');
  }
}
