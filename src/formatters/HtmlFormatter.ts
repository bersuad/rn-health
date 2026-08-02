import { HealthReportData } from '../core/Types';

export class HtmlFormatter {
  /**
   * Formats report data into a standalone, interactive HTML document.
   */
  public static format(data: HealthReportData): string {
    const jsonEscaped = JSON.stringify(data).replace(/</g, '\\u003c');
    const scoreColor = data.score.overallScore >= 90 ? '#10b981' : (data.score.overallScore >= 70 ? '#f59e0b' : '#ef4444');

    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>App Health Report - ${this.escapeHtml(data.appName)}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;600&display=swap" rel="stylesheet">
  <style>
    :root {
      --bg: #090d16;
      --card-bg: #111827;
      --card-border: #1f2937;
      --text-main: #f9fafb;
      --text-muted: #9ca3af;
      --pass-color: #10b981;
      --pass-bg: rgba(16, 185, 129, 0.1);
      --warn-color: #f59e0b;
      --warn-bg: rgba(245, 158, 11, 0.1);
      --fail-color: #ef4444;
      --fail-bg: rgba(239, 68, 68, 0.1);
      --accent: #6366f1;
    }

    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
      background: var(--bg);
      color: var(--text-main);
      padding: 2rem 1rem;
      line-height: 1.5;
    }
    .container {
      max-width: 900px;
      margin: 0 auto;
    }
    .header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 2rem;
      flex-wrap: wrap;
      gap: 1rem;
    }
    .title-area h1 {
      font-size: 1.8rem;
      font-weight: 800;
      background: linear-gradient(135deg, #fff 0%, #94a3b8 100%);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
    }
    .title-area p {
      color: var(--text-muted);
      font-size: 0.9rem;
    }
    .score-card {
      background: var(--card-bg);
      border: 1px solid var(--card-border);
      border-radius: 16px;
      padding: 2rem;
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 2rem;
      box-shadow: 0 10px 25px -5px rgba(0,0,0,0.5);
    }
    .score-gauge {
      display: flex;
      align-items: center;
      gap: 1.5rem;
    }
    .score-number {
      font-size: 3.5rem;
      font-weight: 800;
      color: ${scoreColor};
      line-height: 1;
    }
    .score-label {
      font-size: 1.1rem;
      font-weight: 600;
      color: var(--text-muted);
    }
    .score-grade {
      font-size: 1.5rem;
      font-weight: 700;
      padding: 0.25rem 0.75rem;
      border-radius: 8px;
      background: rgba(255,255,255,0.05);
      border: 1px solid var(--card-border);
    }
    .metrics-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
      gap: 1rem;
      margin-bottom: 2.5rem;
    }
    .metric-card {
      background: var(--card-bg);
      border: 1px solid var(--card-border);
      border-radius: 12px;
      padding: 1.25rem;
      transition: transform 0.2s, border-color 0.2s;
    }
    .metric-card:hover {
      transform: translateY(-2px);
      border-color: #374151;
    }
    .metric-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 0.5rem;
    }
    .metric-name {
      font-weight: 600;
      font-size: 1rem;
    }
    .status-badge {
      font-size: 0.75rem;
      font-weight: 700;
      padding: 0.2rem 0.5rem;
      border-radius: 6px;
      text-transform: uppercase;
    }
    .status-pass { color: var(--pass-color); background: var(--pass-bg); }
    .status-warn { color: var(--warn-color); background: var(--warn-bg); }
    .status-fail { color: var(--fail-color); background: var(--fail-bg); }
    
    .metric-value {
      font-size: 1.5rem;
      font-weight: 700;
      font-family: 'JetBrains Mono', monospace;
    }

    .recommendations-section {
      background: var(--card-bg);
      border: 1px solid var(--card-border);
      border-radius: 16px;
      padding: 2rem;
    }
    .section-title {
      font-size: 1.3rem;
      font-weight: 700;
      margin-bottom: 1.5rem;
      display: flex;
      align-items: center;
      gap: 0.5rem;
    }
    .recommendation-card {
      background: #192231;
      border-left: 4px solid var(--warn-color);
      border-radius: 8px;
      padding: 1.25rem;
      margin-bottom: 1rem;
    }
    .recommendation-card.critical {
      border-left-color: var(--fail-color);
    }
    .rec-title {
      font-weight: 700;
      font-size: 1.05rem;
      margin-bottom: 0.4rem;
      color: #f3f4f6;
    }
    .rec-suggestion {
      color: #d1d5db;
      font-size: 0.95rem;
      margin-bottom: 0.75rem;
    }
    pre {
      background: #0f172a;
      padding: 0.75rem 1rem;
      border-radius: 6px;
      font-family: 'JetBrains Mono', monospace;
      font-size: 0.85rem;
      color: #38bdf8;
      overflow-x: auto;
    }
    .copy-btn {
      background: var(--accent);
      color: white;
      border: none;
      padding: 0.6rem 1.2rem;
      border-radius: 8px;
      font-weight: 600;
      cursor: pointer;
      transition: background 0.2s;
    }
    .copy-btn:hover { background: #4f46e5; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <div class="title-area">
        <h1>App Health Report</h1>
        <p>${this.escapeHtml(data.appName)} • Generated at ${this.escapeHtml(data.generatedAt)}</p>
      </div>
      <button class="copy-btn" onclick="copyReportAsText()">Copy Text Report</button>
    </div>

    <div class="score-card">
      <div class="score-gauge">
        <div class="score-number">${data.score.overallScore}</div>
        <div>
          <div class="score-label">Overall Health Score</div>
          <div style="font-size: 0.85rem; color: var(--text-muted);">${data.summary.passCount} Passed • ${data.summary.warnCount} Warnings • ${data.summary.failCount} Failures</div>
        </div>
      </div>
      <div class="score-grade">Grade ${data.score.grade}</div>
    </div>

    <h2 style="margin-bottom: 1rem; font-size: 1.2rem; font-weight: 700;">Performance Indicators</h2>
    <div class="metrics-grid">
      ${data.metrics.map(m => `
        <div class="metric-card">
          <div class="metric-header">
            <span class="metric-name">${this.escapeHtml(m.label)}</span>
            <span class="status-badge status-${m.status}">${m.status}</span>
          </div>
          <div class="metric-value">${this.escapeHtml(m.formattedValue)}</div>
        </div>
      `).join('')}
    </div>

    ${data.recommendations.length > 0 ? `
      <div class="recommendations-section">
        <div class="section-title">Actionable Recommendations</div>
        ${data.recommendations.map(r => `
          <div class="recommendation-card ${r.severity}">
            <div class="rec-title">${this.escapeHtml(r.title)}</div>
            <div class="rec-suggestion">${this.escapeHtml(r.suggestion)}</div>
            ${r.codeSnippet ? `<pre><code>${this.escapeHtml(r.codeSnippet)}</code></pre>` : ''}
          </div>
        `).join('')}
      </div>
    ` : ''}
  </div>

  <script>
    const reportData = ${jsonEscaped};
    function copyReportAsText() {
      let text = "APP HEALTH REPORT\\n------------------------\\nHealth Score\\n" + reportData.score.overallScore + "/100\\n\\n";
      reportData.metrics.forEach(m => {
        const symbol = m.status === 'pass' ? '✓' : (m.status === 'warn' ? '⚠' : '❌');
        text += symbol + " " + m.label + "\\n" + m.formattedValue + "\\n\\n";
      });
      text += "------------------------";
      navigator.clipboard.writeText(text).then(() => {
        alert("Copied App Health Report to clipboard!");
      });
    }
  </script>
</body>
</html>`;
  }

  private static escapeHtml(str: string): string {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }
}
