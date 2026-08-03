import { describe, expect, it } from 'vitest';
import { TerminalFormatter } from '../src/formatters/TerminalFormatter';
import { HealthReportData } from '../src/core/Types';

describe('TerminalFormatter', () => {
  it('should format report matching user exact requested console output layout', () => {
    const data: HealthReportData = {
      appName: 'Demo App',
      generatedAt: '2026-08-03',
      timestamp: 12345,
      score: {
        overallScore: 94,
        grade: 'A',
        categoryScores: { startup: 100, fps: 100, freeze: 100, screen: 95, network: 90, memory: 90, battery: 100, cpu: 100 },
      },
      metrics: [
        { id: 'cold_startup_time', label: 'Cold Startup', category: 'startup', value: 1300, unit: 's', formattedValue: '1.3s', status: 'pass', timestamp: 1 },
        { id: 'warm_resume_time', label: 'Warm Resume', category: 'startup', value: 480, unit: 'ms', formattedValue: '480ms', status: 'pass', timestamp: 1 },
        { id: 'screen_home', label: 'Home Screen', category: 'screen', value: 22, unit: 'ms', formattedValue: '22ms', status: 'pass', timestamp: 1 },
        { id: 'screen_profile', label: 'Profile Screen', category: 'screen', value: 18, unit: 'ms', formattedValue: '18ms', status: 'pass', timestamp: 1 },
        { id: 'avg_fps', label: 'FPS', category: 'fps', value: 58, unit: 'FPS', formattedValue: 'Current: 60, Average: 58', status: 'pass', timestamp: 1 },
        { id: 'memory_usage', label: 'Memory', category: 'memory', value: 132, unit: 'MB', formattedValue: 'Current Screen: 48MB, App Total: 132MB', status: 'pass', timestamp: 1 },
        { id: 'net_api', label: 'API', category: 'network', value: 220, unit: 'ms', formattedValue: '220ms', status: 'pass', timestamp: 1 },
        { id: 'battery_status', label: 'Battery', category: 'battery', value: 100, unit: 'status', formattedValue: 'Normal', status: 'pass', timestamp: 1 },
        { id: 'cpu_usage', label: 'CPU', category: 'cpu', value: 18, unit: '%', formattedValue: '18%', status: 'pass', timestamp: 1 },
      ],
      recommendations: [],
      navigationTrail: [],
      crashRisks: {
        riskScore: 100,
        riskLevel: 'LOW',
        totalRisksDetected: 0,
        criticalCount: 0,
        highCount: 0,
        risks: [],
        crashesCaught: [],
      },
      summary: { totalMetrics: 9, passCount: 9, warnCount: 0, failCount: 0 },
    };

    const output = TerminalFormatter.format(data);

    expect(output).toContain('Health Score: 94/100');
    expect(output).toContain('Startup\n-------');
    expect(output).toContain('Cold Start: 1.3s');
    expect(output).toContain('Warm Start: 480ms');
    expect(output).toContain('Rendering\n---------');
    expect(output).toContain('Home Screen: 22ms');
    expect(output).toContain('Profile Screen: 18ms');
    expect(output).toContain('FPS\n---');
    expect(output).toContain('Current: 60');
    expect(output).toContain('Average: 58');
    expect(output).toContain('Memory\n------');
    expect(output).toContain('Current Screen: 48MB');
    expect(output).toContain('App Total: 132MB');
    expect(output).toContain('Network\n-------');
    expect(output).toContain('Average API: 220ms');
    expect(output).toContain('Battery\n-------');
    expect(output).toContain('Normal');
    expect(output).toContain('CPU\n---');
    expect(output).toContain('18%');
  });
});
