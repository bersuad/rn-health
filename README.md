# react-native-health-report

> Zero-config performance monitoring and developer-friendly **App Health Reports** for React Native and Expo apps.

[![npm version](https://img.shields.io/npm/v/react-native-health-report.svg?color=10b981)](https://www.npmjs.com/package/react-native-health-report)
[![license](https://img.shields.io/npm/l/react-native-health-report.svg)](LICENSE)
[![bundle size](https://img.shields.io/bundlephobia/minzip/react-native-health-report)](https://bundlephobia.com/package/react-native-health-report)

Existing mobile performance tools are either heavy cloud RUM services or raw low-level metric loggers. **`react-native-health-report`** delivers a clean, actionable **App Health Report** directly in your console, Markdown logs, HTML web views, or React Native dev overlay.

---

## Key Differentiators

- **Copy-Pasteable Local Report**: Clean ANSI/ASCII and Markdown reports ready to paste directly into Slack, GitHub PRs, or Jira.
- **Crash Risk Scanner**: Automated diagnostic engine that scans screens, render loops, unhandled API errors, and memory trends to identify crash-causing vulnerabilities before they hit production.
- **HealthErrorBoundary Component**: Built-in React Error Boundary that catches component render crashes, logs diagnostics to HealthReport, and prevents full app process termination.
- **Actionable Recommendations**: Pairs every performance warning with concrete React Native recommendations (e.g. `React.memo`, `InteractionManager`, Reanimated Native Driver, TanStack Query caching, and heap memory cleanup).
- **Zero / Low-Config**: Auto-instruments app startup time, `fetch`/`XHR` network requests, frame rates (FPS), JS thread freezes, screen transitions, and memory footprint out of the box.
- **User Navigation Trail**: Tracks the sequential route history of pages visited by the user, time spent on each page, and transition latencies.
- **React Native Dev Overlay**: Includes a floating HUD badge and interactive modal overlay component for React Native dev builds (`__DEV__`).

---

## Sample App Health Report

```text
------------------------
APP HEALTH REPORT
------------------------

Health Score
92/100

✓ Startup
1.2 s

✓ Home Screen
320 ms

⚠ Login Screen
Rendered 18 times

✓ Average FPS
59

✓ JS Freezes
No JS freezes

⚠ Users API
2.4 s

⚠ Memory
145 MB

------------------------

USER NAVIGATION TRAIL
------------------------

  1. Splash Screen (Spent 3.4 s) [Load: 120 ms]
  2. Home Screen (Spent 8.2 s) [Load: 320 ms]
  3. Login Screen (Spent 14.5 s) [Load: 450 ms]
  4. Settings Screen (Active) [Load: 210 ms]

------------------------

ACTIONABLE RECOMMENDATIONS
------------------------

[1] Excessive Re-renders: Login Screen
   Login Screen re-rendered 18 times. Consider memoizing props with React.memo(), using useCallback for handler functions, or selecting specific state slices with Zustand/Redux selectors.
   Suggested code fix:
   export const LoginScreen = React.memo(BaseComponent);

[2] Slow Network Response: Users API
   Network call Users API took 2.4 s. Consider prefetching on touch start, implementing response caching (React Query / SWR), or enabling response GZIP/Brotli compression.
   Suggested code fix:
   const { data } = useQuery(['UsersAPI'], fetcher, { staleTime: 5000 });

------------------------
```

---

## Table of Contents

1. [Installation](#installation)
2. [Step-by-Step Integration Guide](#step-by-step-integration-guide)
3. [Feature Guide: From Basic to Complex](#feature-guide-from-basic-to-complex)
   - [Level 1: Basic Reporting & Output Formats](#level-1-basic-reporting--output-formats)
   - [Level 2: Screen & Component Tracking](#level-2-screen--component-tracking)
   - [Level 3: User Navigation Trail & Route History](#level-3-user-navigation-trail--route-history)
   - [Level 4: Network & API Latency Interception](#level-4-network--api-latency-interception)
   - [Level 5: FPS Monitoring & JS Thread Freeze Detection](#level-5-fps-monitoring--js-thread-freeze-detection)
   - [Level 6: Startup Time & Memory Footprint](#level-6-startup-time--memory-footprint)
   - [Level 7: Custom Metrics & Custom Thresholds](#level-7-custom-metrics--custom-thresholds)
   - [Level 8: React Native Dev HUD Badge & Modal](#level-8-react-native-dev-hud-badge--modal)
   - [Level 9: CI/CD & Automated Pull Request Reports](#level-9-cicd--automated-pull-request-reports)
4. [Complete API Reference](#complete-api-reference)
5. [License](#license)

---

## Installation

```bash
# npm
npm install react-native-health-report

# yarn
yarn add react-native-health-report

# pnpm
pnpm add react-native-health-report
```

---

## Step-by-Step Integration Guide

Follow these 3 simple steps to integrate `react-native-health-report` into any React Native or Expo project.

### Step 1: Initialize in your App Entry (`index.js` or `App.tsx`)

Call `HealthReport.init()` at the very top of your application file before components render:

```tsx
// App.tsx or index.js
import React from 'react';
import { HealthReport } from 'react-native-health-report';
import { MainNavigator } from './src/navigation/MainNavigator';

// Step 1: Auto-initialize monitoring engine
HealthReport.init({
  appName: 'My Mobile App',
  logToConsoleOnBackground: false,
});

export default function App() {
  return <MainNavigator />;
}
```

---

### Step 2: Connect React Navigation (Automatic Route Tracking)

Pass `NavigationTracker.onStateChange` to your `<NavigationContainer>`. This automatically logs page transition times, screen render counts, and the user's sequential navigation trail:

```tsx
// src/navigation/MainNavigator.tsx
import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { NavigationTracker } from 'react-native-health-report';
import { RootStack } from './RootStack';

export function MainNavigator() {
  return (
    <NavigationContainer
      onStateChange={(state) => {
        // Step 2: Track all screen navigations automatically
        NavigationTracker.onStateChange(state);
      }}
    >
      <RootStack />
    </NavigationContainer>
  );
}
```

---

### Step 3: Add Dev HUD Overlay (Optional for Development)

Add `<HealthReportOverlay />` inside your root view so developers can tap a floating badge to view real-time Health Reports during development:

```tsx
// App.tsx
import React from 'react';
import { View, StyleSheet } from 'react-native';
import { HealthReportOverlay } from 'react-native-health-report';
import { MainNavigator } from './src/navigation/MainNavigator';

export default function App() {
  return (
    <View style={styles.container}>
      <MainNavigator />

      {/* Step 3: Floating Debug HUD in dev mode */}
      {__DEV__ && <HealthReportOverlay position="bottom-right" />}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
});
```

---

## Feature Guide: From Basic to Complex

---

### Level 1: Basic Reporting & Output Formats

`react-native-health-report` supports 4 different export formats:

#### 1. Print Directly to Console
```typescript
import { HealthReport } from 'react-native-health-report';

// Prints formatted ASCII terminal report directly to console
HealthReport.printReport();
```

#### 2. Get Copy-Pasteable Terminal String
```typescript
const terminalOutput = HealthReport.getTerminalReport({ useColors: true });
console.log(terminalOutput);
```

#### 3. Export GitHub PR-Ready Markdown
```typescript
const markdownReport = HealthReport.getMarkdownReport();
// Useful for posting automated comments on PRs or writing to CI build logs
```

#### 4. Export Standalone Dark-Mode HTML Report
```typescript
import fs from 'fs';
const htmlReport = HealthReport.getHtmlReport();
fs.writeFileSync('health_report.html', htmlReport);
```

#### 5. Export Raw Structured JSON
```typescript
const rawJsonData = HealthReport.getJsonReport(true);
// Useful for sending metrics to backend analytics or custom dashboards
```

---

### Level 2: Screen & Component Tracking

Track screen mount duration, transition speed, and component re-render counts to catch infinite render loops.

#### Method A: React Navigation (Automatic)
```tsx
<NavigationContainer onStateChange={NavigationTracker.onStateChange}>
```

#### Method B: Higher-Order Component (`withHealthReport`)
Wrap any screen component to automatically measure its initial render duration and count subsequent re-renders:

```tsx
import React from 'react';
import { View, Text } from 'react-native';
import { withHealthReport } from 'react-native-health-report';

const ProfileScreenComponent = () => {
  return (
    <View>
      <Text>User Profile</Text>
    </View>
  );
};

// Automatically tracks "Profile Screen"
export const ProfileScreen = withHealthReport(ProfileScreenComponent, 'Profile Screen');
```

#### Method C: React Hook (`useHealthReport`)
Call the hook inside functional screen components:

```tsx
import React from 'react';
import { View, Text } from 'react-native';
import { useHealthReport } from 'react-native-health-report';

export function SettingsScreen() {
  // Automatically logs mount time & re-renders for "Settings Screen"
  useHealthReport('Settings Screen');

  return (
    <View>
      <Text>Settings</Text>
    </View>
  );
}
```

#### Method D: Manual Screen Recording
Manually log a screen render metric:

```typescript
import { HealthReport } from 'react-native-health-report';

// Log screen load time (350ms) and render count (18 times)
HealthReport.recordScreen('Login Screen', 350, 18);
```

---

### Level 3: User Navigation Trail & Route History

Keep a sequential audit log of every page visited by the user, how long they stayed on each page (`timeSpentMs`), and screen load speed.

#### Record Navigation Step Manually
```typescript
import { HealthReport } from 'react-native-health-report';

HealthReport.recordNavigation('Splash Screen', 120);
HealthReport.recordNavigation('Home Screen', 320);
HealthReport.recordNavigation('Product Detail Screen', 410);
```

#### Retrieve Navigation Trail in Code
```typescript
const trail = HealthReport.getNavigationTrail();
console.log(trail);

/*
Output:
[
  { id: 'nav_1', screenName: 'Splash Screen', loadTimeMs: 120, timeSpentMs: 2500, timestamp: 1722607000 },
  { id: 'nav_2', screenName: 'Home Screen', loadTimeMs: 320, timeSpentMs: 8400, timestamp: 1722607002 },
  { id: 'nav_3', screenName: 'Product Detail Screen', loadTimeMs: 410, timestamp: 1722607011 }
]
*/
```

---

### Level 4: Network & API Latency Interception

`react-native-health-report` auto-patches `global.fetch` and `XMLHttpRequest` on initialization to measure network API latencies without modifying your API code.

#### Automatic Interception
```typescript
// Enabled by default on init
HealthReport.init();

// Any fetch call is automatically recorded:
fetch('https://api.example.com/v1/users')
  .then(res => res.json());
// -> Automatically recorded as metric: "Users API (2.4 s)"
```

#### Manual API Logging
If you use custom native bridges or gRPC:

```typescript
import { HealthReport } from 'react-native-health-report';

HealthReport.recordNetworkCall('GraphQL Sync API', 1450);
```

---

### Level 5: FPS Monitoring & JS Thread Freeze Detection

Measures average frames per second (FPS) and flags JS main thread freezes (>100ms delays).

#### Automatic Sampling
```typescript
HealthReport.init({
  enableFpsCollector: true, // Default: true
});
```

#### Manual Freeze Recording
```typescript
import { HealthMonitor } from 'react-native-health-report';

const monitor = HealthMonitor.getInstance();
// Record a 250ms event loop stall
monitor.fpsCollector.recordFreeze(250);
```

---

### Level 6: Cold Start & Warm Start App & Page Performance

`react-native-health-report` distinguishes between **Cold Start** (initial app process launch or first screen mount) and **Warm Start** (app resume from background or cached screen re-entry).

#### 1. App Cold Startup vs Warm Resume
- **Cold Startup**: Measures initial process boot & JS bundle load time.
- **Warm Resume**: Automatically measures background-to-foreground resume time via `AppState` listener.

```typescript
import { HealthReport } from 'react-native-health-report';

// Record app cold launch duration (1.8s)
HealthReport.setColdStartMs(1800);

// Record app warm resume duration (140ms)
HealthReport.setWarmStartMs(140);
```

#### 2. Screen Cold Render vs Warm Re-entry
- **Cold Render**: Initial screen mount + initial layout & API fetch.
- **Warm Render**: Subsequent re-visitation of cached screen state.

```typescript
import { HealthReport } from 'react-native-health-report';

// Record initial cold screen mount (320 ms)
HealthReport.recordScreen('Home Screen', 320, 1, false);

// Record warm re-entry from back navigation (45 ms)
HealthReport.recordScreen('Home Screen', 45, 1, true);
```

#### 3. Memory Footprint Sampling
Samples JS heap size (`performance.memory` or `process.memoryUsage`).

```typescript
import { HealthMonitor } from 'react-native-health-report';

const monitor = HealthMonitor.getInstance();
// Sample memory or record manual memory footprint in MB
monitor.memoryCollector.recordMemoryMb(145);
```

---

### Level 7: Custom Metrics & Custom Thresholds

#### Adding Custom Performance Metrics
Add custom business metrics to the health report:

```typescript
import { HealthMonitor } from 'react-native-health-report';

HealthMonitor.getInstance().addMetric({
  id: 'image_cache_hit_rate',
  label: 'Image Cache Hit Rate',
  category: 'memory',
  value: 94,
  unit: '%',
  formattedValue: '94%',
  status: 'pass',
  timestamp: Date.now(),
});
```

#### Customizing Warning & Failure Thresholds
Customize health score limits for slow devices or low-bandwidth environments:

```typescript
HealthReport.init({
  appName: 'My App',
  thresholds: {
    // Startup time (ms)
    startupMaxMs: { warn: 1500, fail: 3000 },
    // Screen load time (ms)
    screenLoadMaxMs: { warn: 300, fail: 600 },
    // Max re-renders for a screen before warning/failing
    screenRenderMaxCount: { warn: 8, fail: 20 },
    // Minimum target FPS
    fpsMin: { warn: 58, fail: 45 },
    // API request latency (ms)
    apiLatencyMaxMs: { warn: 1000, fail: 2500 },
    // Heap memory (MB)
    memoryMaxMb: { warn: 100, fail: 200 },
    // Main thread freeze (ms)
    freezeMaxMs: { warn: 80, fail: 200 },
  },
});
```

---

### Level 8: React Native Dev HUD Badge & Modal

Add `<HealthReportOverlay />` to view health scores and actionable recommendations inside your mobile app UI:

```tsx
import React from 'react';
import { View } from 'react-native';
import { HealthReportOverlay } from 'react-native-health-report';

export function App() {
  return (
    <View style={{ flex: 1 }}>
      <MyNavigationStack />

      {__DEV__ && (
        <HealthReportOverlay
          position="bottom-right" // Options: 'bottom-right', 'bottom-left', 'top-right', 'top-left'
        />
      )}
    </View>
  );
}
```

---

### Level 9: CI/CD & Automated Pull Request Reports

Generate health reports inside automated E2E tests (Detox, Appium, or Jest) and post Markdown reports directly to GitHub PRs.

#### Example Jest E2E Performance Test
```typescript
// e2e/performance.test.ts
import { HealthReport } from 'react-native-health-report';
import fs from 'fs';

describe('App Performance E2E', () => {
  it('should maintain health score above 85', async () => {
    const reportData = HealthReport.getReportData();

    // Save Markdown report for CI step to post to GitHub PR
    fs.writeFileSync('e2e-health-report.md', HealthReport.getMarkdownReport());

    // Assert minimum acceptable health score in CI
    expect(reportData.score.overallScore).toBeGreaterThanOrEqual(85);
  });
});
```

#### GitHub Actions PR Comment Workflow
```yaml
# .github/workflows/performance.yml
name: App Performance Audit

on: [pull_request]

jobs:
  audit:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: 18

      - run: npm install
      - run: npm test

      - name: Comment PR with App Health Report
        uses: thollander/actions-comment-pull-request@v2
        with:
          filePath: ./e2e-health-report.md
```

---

### Level 10: Crash Risk Scanning & Error Boundary Protection

Scan pages and components for potential crash-causing vulnerabilities (uncaught exceptions, infinite re-render loops, ANR watchdog freezes, memory OOM limits, and unhandled API responses).

#### 1. Wrap Screens in `HealthErrorBoundary`
Catches component render errors, logs crash details to `HealthReport`, and renders fallback UI instead of crashing the app process:

```tsx
import React from 'react';
import { HealthErrorBoundary } from 'react-native-health-report';
import { ProfileView } from './ProfileView';

export function ProfileScreen() {
  return (
    <HealthErrorBoundary screenName="Profile Screen">
      <ProfileView />
    </HealthErrorBoundary>
  );
}
```

#### 2. Run Automated Crash Risk Scan in Code
```typescript
import { HealthReport } from 'react-native-health-report';

// Run automated diagnostic scan across registered screens, APIs, memory, and freeze logs
const crashReport = HealthReport.scanCrashRisks();

console.log(`Crash Safety Score: ${crashReport.riskScore}/100`);
console.log(`Risk Level: ${crashReport.riskLevel}`);
console.log(`Total Risks Found: ${crashReport.totalRisksDetected}`);

for (const risk of crashReport.risks) {
  console.log(`[${risk.severity.toUpperCase()}] ${risk.title}`);
  console.log(`  Impact: ${risk.impact}`);
  console.log(`  Fix: ${risk.suggestedFix}`);
}
```

---

## Complete API Reference

### `HealthReport` Singleton API

| Method | Return Type | Description |
| :--- | :--- | :--- |
| `init(config?: HealthReportConfig)` | `HealthMonitor` | Initializes health monitoring engine |
| `getReportData()` | `HealthReportData` | Returns structured health report data object |
| `scanCrashRisks()` | `CrashRiskReport` | Scans screens, APIs, memory, & freezes for crash-causing points |
| `recordCrash(screenName, error, stack?)` | `CrashRecord` | Manually log a caught JS crash exception |
| `getTerminalReport(options?)` | `string` | Returns copy-pasteable ANSI/ASCII report string |
| `getMarkdownReport()` | `string` | Returns GitHub-Flavored Markdown report |
| `getHtmlReport()` | `string` | Returns standalone interactive HTML report |
| `getJsonReport(pretty?)` | `string` | Returns formatted JSON report string |
| `printReport(options?)` | `void` | Prints report directly to console |
| `recordNavigation(name, loadMs?)` | `void` | Log user page navigation step |
| `getNavigationTrail()` | `NavigationTrailItem[]` | Get full sequence of navigated screens |
| `recordScreen(name, loadMs, renderCount?)` | `MetricItem` | Record screen render latency and render count |
| `recordNetworkCall(name, durationMs)` | `void` | Record API call latency manually |
| `setStartupTimeMs(durationMs)` | `void` | Record app initial startup duration |
| `reset()` | `void` | Reset all recorded metrics and collectors |

---

## License

MIT © [Bersufekad-Adane](https://github.com/bersuad)
