# react-native-health-report

> Zero-config performance monitoring and developer-friendly **App Health Reports** for React Native and Expo apps.

[![npm version](https://img.shields.io/npm/v/react-native-health-report.svg?color=10b981)](https://www.npmjs.com/package/react-native-health-report)
[![license](https://img.shields.io/npm/l/react-native-health-report.svg)](LICENSE)
[![bundle size](https://img.shields.io/bundlephobia/minzip/react-native-health-report)](https://bundlephobia.com/package/react-native-health-report)

Existing mobile performance tools are either heavy cloud RUM services or raw low-level metric loggers. **`react-native-health-report`** delivers a clean, actionable **App Health Report** directly in your console, Markdown logs, HTML web views, or React Native dev overlay.

---

## Key Differentiators

- **Copy-Pasteable Local Report**: Clean section-based console output without emojis or cluttered logs ready to paste directly into Slack, GitHub PRs, or Jira.
- **Cold Start & Warm Start**: Measures initial app process boot duration (Cold Start) and background-to-foreground resume latency (Warm Start).
- **Page Rendering & Memory Usage**: Tracks screen render times, re-render counts, page-level memory footprint, and total app memory usage.
- **FPS, Battery & CPU Monitoring**: Real-time frame rate sampling (Current vs Average FPS), battery state, and CPU load percentage.
- **Crash Risk Scanner**: Automated diagnostic engine that scans screens, render loops, unhandled API errors, and memory trends to identify crash-causing points before they hit production.
- **HealthErrorBoundary Component**: Built-in React Error Boundary that catches component render crashes, logs diagnostics to HealthReport, and prevents full app process termination.
- **Zero / Low-Config**: Auto-instruments startup time, `fetch`/`XHR` network requests, frame rates (FPS), JS thread freezes, screen transitions, and memory footprint out of the box.

---

## Sample Console Output

```text
Health Score: 94/100

Startup
-------
Cold Start: 1.3s
Warm Start: 480ms

Rendering
---------
Home Screen: 22ms
Profile Screen: 18ms

FPS
---
Current: 60
Average: 58

Memory
------
Current Screen: 48MB
App Total: 132MB

Network
-------
Average API: 220ms

Battery
-------
Normal

CPU
---
18%
```

---

## Table of Contents

1. [Installation](#installation)
2. [Step-by-Step Integration Guide](#step-by-step-integration-guide)
3. [Feature Guide: From Basic to Advanced](#feature-guide-from-basic-to-advanced)
   - [Level 1: Basic Reporting & Console Output](#level-1-basic-reporting--console-output)
   - [Level 2: Cold Start & Warm Start Performance](#level-2-cold-start--warm-start-performance)
   - [Level 3: Page Rendering Speed & Component Tracking](#level-3-page-rendering-speed--component-tracking)
   - [Level 4: FPS, Memory, Battery & CPU Metrics](#level-4-fps-memory-battery--cpu-metrics)
   - [Level 5: Network API Latency Interception](#level-5-network-api-latency-interception)
   - [Level 6: User Navigation Trail](#level-6-user-navigation-trail)
   - [Level 7: Crash Risk Scanner & Error Boundary](#level-7-crash-risk-scanner--error-boundary)
   - [Level 8: React Native Dev HUD Badge & Modal](#level-8-react-native-dev-hud-badge--modal)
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

### Step 1: Initialize in your App Entry (`App.tsx` or `index.js`)

Call `HealthReport.init()` at the very top of your application file before components render:

```tsx
// App.tsx or index.js
import React, { useEffect } from 'react';
import { HealthReport } from 'react-native-health-report';
import { MainNavigator } from './src/navigation/MainNavigator';

// Step 1: Auto-initialize monitoring engine
HealthReport.init({
  appName: 'My Mobile App',
});

export default function App() {
  useEffect(() => {
    // Print health report to console
    HealthReport.printReport();
  }, []);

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

## Feature Guide: From Basic to Advanced

---

### Level 1: Basic Reporting & Console Output

`react-native-health-report` supports clean console reporting and multi-format exports:

#### Print Directly to Console
```typescript
import { HealthReport } from 'react-native-health-report';

// Prints formatted section report directly to console
HealthReport.printReport();
```

#### Get Clean Output String
```typescript
const reportOutput = HealthReport.getTerminalReport();
console.log(reportOutput);
```

#### Export GitHub Markdown or Standalone HTML
```typescript
const markdown = HealthReport.getMarkdownReport();
const htmlReport = HealthReport.getHtmlReport();
const rawJson = HealthReport.getJsonReport(true);
```

---

### Level 2: Cold Start & Warm Start Performance

Tracks initial process boot duration (**Cold Start**) and background-to-foreground resume time (**Warm Start**).

```typescript
import { HealthReport } from 'react-native-health-report';

// Record app cold launch duration (1.3s)
HealthReport.setColdStartMs(1300);

// Record app warm resume duration (480ms)
HealthReport.setWarmStartMs(480);
```

*Note: Background-to-foreground warm resumes are also automatically tracked via internal `AppState` listeners.*

---

### Level 3: Page Rendering Speed & Component Tracking

Track screen render duration and catch infinite re-render loops.

#### Option A: React Hook (`useHealthReport`)
```tsx
import { useHealthReport } from 'react-native-health-report';

function HomeScreen() {
  useHealthReport('Home Screen');
  return <View />;
}
```

#### Option B: Higher-Order Component (`withHealthReport`)
```tsx
import { withHealthReport } from 'react-native-health-report';

const ProfileScreen = () => <View />;
export default withHealthReport(ProfileScreen, 'Profile Screen');
```

#### Option C: Manual Recording
```typescript
import { HealthReport } from 'react-native-health-report';

HealthReport.recordScreen('Home Screen', 22);
HealthReport.recordScreen('Profile Screen', 18);
```

---

### Level 4: FPS, Memory, Battery & CPU Metrics

#### FPS (Current vs Average)
Sampled automatically via `requestAnimationFrame`:
```typescript
const data = HealthReport.getReportData();
const fpsMetric = data.metrics.find(m => m.category === 'fps');
// Outputs: "Current: 60, Average: 58"
```

#### Memory (Current Screen vs App Total)
```typescript
import { HealthMonitor } from 'react-native-health-report';

// Record or sample memory footprint in MB
HealthMonitor.getInstance().memoryCollector.recordMemoryMb(48, 132);
// Outputs: "Current Screen: 48MB, App Total: 132MB"
```

#### Battery & CPU Status
```typescript
import { HealthMonitor } from 'react-native-health-report';

const monitor = HealthMonitor.getInstance();
monitor.batteryCollector.setStatus('Normal');
monitor.cpuCollector.setCpuUsage(18); // 18%
```

---

### Level 5: Network API Latency Interception

Auto-patches `global.fetch` and `XMLHttpRequest` on initialization to measure network API latencies.

```typescript
import { HealthReport } from 'react-native-health-report';

// Record API call manually if needed
HealthReport.recordNetworkCall('Users API', 220);
```

---

### Level 6: User Navigation Trail

Keep a sequential audit log of every page visited by the user and time spent on each screen.

```typescript
import { HealthReport } from 'react-native-health-report';

HealthReport.recordNavigation('Splash Screen', 120);
HealthReport.recordNavigation('Home Screen', 320);

const trail = HealthReport.getNavigationTrail();
console.log(trail);
```

---

### Level 7: Crash Risk Scanner & Error Boundary

#### 1. Wrap Screens in `HealthErrorBoundary`
Catches component render errors, logs crash details to `HealthReport`, and prevents full app process termination:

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

#### 2. Run Automated Crash Risk Scan
```typescript
import { HealthReport } from 'react-native-health-report';

const crashReport = HealthReport.scanCrashRisks();
console.log(`Crash Safety Score: ${crashReport.riskScore}/100`);
console.log(`Total Risks Found: ${crashReport.totalRisksDetected}`);
```

---

### Level 8: React Native Dev HUD Badge & Modal

Add `<HealthReportOverlay />` to view health scores inside React Native dev mode:

```tsx
import React from 'react';
import { View } from 'react-native';
import { HealthReportOverlay } from 'react-native-health-report';

export function App() {
  return (
    <View style={{ flex: 1 }}>
      <MyNavigationStack />

      {__DEV__ && (
        <HealthReportOverlay position="bottom-right" />
      )}
    </View>
  );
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
| `getTerminalReport(options?)` | `string` | Returns clean formatted section output string |
| `getMarkdownReport()` | `string` | Returns GitHub-Flavored Markdown report |
| `getHtmlReport()` | `string` | Returns standalone interactive HTML report |
| `getJsonReport(pretty?)` | `string` | Returns formatted JSON report string |
| `printReport(options?)` | `void` | Prints report directly to console |
| `setColdStartMs(ms)` | `void` | Record app cold launch duration in ms |
| `setWarmStartMs(ms)` | `void` | Record app warm resume duration in ms |
| `recordScreen(name, loadMs, count?, isWarm?)` | `MetricItem` | Record screen render duration and count |
| `recordNavigation(name, loadMs?)` | `void` | Log user page navigation step |
| `getNavigationTrail()` | `NavigationTrailItem[]` | Get full sequence of navigated screens |
| `recordNetworkCall(name, durationMs)` | `void` | Record API call latency manually |
| `reset()` | `void` | Reset all recorded metrics and collectors |

---

## License

MIT © [Antigravity](https://github.com/eaglelion)
