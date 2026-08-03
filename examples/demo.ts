import * as fs from 'fs';
import * as path from 'path';
import { HealthReport } from '../src/index';

console.log('Running react-native-health-report Demo...\n');

// 1. Initialize zero-config monitor
HealthReport.init({
  appName: 'My React Native App',
});

// 2. Simulate Cold & Warm startup metrics and page navigation sequence
HealthReport.setColdStartMs(1800); // Cold Startup: 1.8 s
HealthReport.setWarmStartMs(140);  // Warm Resume: 140 ms

HealthReport.recordNavigation('Splash Screen', 120);
HealthReport.recordNavigation('Home Screen', 320); // Cold Render: 320 ms
HealthReport.recordScreen('Home Screen', 45, 1, true); // Warm Re-entry: 45 ms

HealthReport.recordNavigation('Login Screen', 450); // Login Screen: Rendered 18 times
HealthReport.recordScreen('Login Screen', 450, 18);
HealthReport.recordNavigation('Settings Screen', 210);

HealthReport.recordNetworkCall('Users API', 2400); // Users API: 2.4 s

// Record a simulated caught crash exception
HealthReport.recordCrash(
  'Profile Screen',
  new TypeError("Cannot read properties of undefined (reading 'avatarUrl')")
);

// Inject memory sample matching prompt
const monitor = (HealthReport as any).getInstance ? (HealthReport as any).getInstance() : null;
if (monitor) {
  monitor.memoryCollector.recordMemoryMb(145); // Memory: 145 MB
}

// 3. Print copy-pasteable terminal report
console.log(HealthReport.getTerminalReport({ useColors: true }));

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
