import * as fs from 'fs';
import * as path from 'path';
import { HealthReport } from '../src/index';

console.log('Running react-native-health-report Demo...\n');

// 1. Initialize zero-config monitor
HealthReport.init({
  appName: 'My React Native App',
});

// 2. Simulate Cold & Warm startup metrics and page navigation sequence
HealthReport.setColdStartMs(1300); // Cold Start: 1.3s
HealthReport.setWarmStartMs(480);  // Warm Start: 480ms

HealthReport.recordScreen('Home Screen', 22);
HealthReport.recordScreen('Profile Screen', 18);

HealthReport.recordNetworkCall('Users API', 220); // Average API: 220ms

// Inject memory sample matching prompt
const monitor = (HealthReport as any).getInstance ? (HealthReport as any).getInstance() : null;
if (monitor) {
  monitor.memoryCollector.recordMemoryMb(48, 132); // Current Screen: 48MB, App Total: 132MB
  monitor.fpsCollector.recordFps(60);
  monitor.fpsCollector.recordFps(58);
  monitor.batteryCollector.setStatus('Normal');
  monitor.cpuCollector.setCpuUsage(18);
}

// 3. Print copy-pasteable terminal report matching exact user layout
console.log(HealthReport.getTerminalReport());

// 4. Save HTML report artifact for browser inspection
const htmlContent = HealthReport.getHtmlReport();
const htmlPath = path.join(__dirname, 'health_report.html');
fs.writeFileSync(htmlPath, htmlContent, 'utf-8');
console.log(`\nSaved interactive HTML report to: ${htmlPath}`);

// 5. Save Markdown report
const mdContent = HealthReport.getMarkdownReport();
const mdPath = path.join(__dirname, 'health_report.md');
fs.writeFileSync(mdPath, mdContent, 'utf-8');
console.log(`Saved Markdown report to: ${mdPath}`);
