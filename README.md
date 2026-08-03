# react-native-health-report

> Instant performance monitoring and developer-friendly **App Health Reports** for React Native and Expo apps. Zero cloud accounts required.

[![npm version](https://img.shields.io/npm/v/react-native-health-report.svg?color=10b981)](https://www.npmjs.com/package/react-native-health-report)
[![license](https://img.shields.io/npm/l/react-native-health-report.svg)](LICENSE)
[![bundle size](https://img.shields.io/bundlephobia/minzip/react-native-health-report)](https://bundlephobia.com/package/react-native-health-report)

---

## What is this? (In Plain English)

Think of **`react-native-health-report`** as an instant **Doctor's Health Checkup** for your mobile app.

Instead of setting up complicated cloud dashboards or reading cryptic error logs, this package measures your app's speed, frame rate, memory, and startup time—giving you a single **Health Score (0 to 100)** and a clean summary in your terminal console.

- **100% Local & Free**: No cloud accounts, no API keys, and no server configuration needed.
- **Actionable Fixes**: Tells you *why* your screen is laggy and gives you exact code fixes.
- **Works Everywhere**: Fully compatible with both **Expo** and **Bare React Native**.

---

## Quick 2-Minute Setup Guide

### Step 1: Install the package

Run this in your React Native project terminal:

```bash
npm install react-native-health-report
```

---

### Step 2: Add 3 lines of code in your `App.tsx`

Open your `App.tsx` file and add `HealthReport.init()` and `HealthReport.printReport()`:

```tsx
import React, { useEffect } from 'react';
import { View, Text } from 'react-native';
import { HealthReport } from 'react-native-health-report';

// 1. Initialize monitoring engine at top of file
HealthReport.init({ appName: 'My First App' });

export default function App() {
  useEffect(() => {
    // 2. Print health report to your terminal console on app load
    HealthReport.printReport();
  }, []);

  return (
    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
      <Text>Welcome to my App!</Text>
    </View>
  );
}
```

---

### Step 3: Check your terminal console output!

When you start your app, you will see a clean report in your terminal:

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

## Beginners Glossary: Understanding Your Metrics

If you are new to mobile performance terms, here is a quick breakdown of what each section means:

| Metric | What it means in plain English | What is a good score? |
| :--- | :--- | :--- |
| **Health Score** | Overall grade of your app's performance (0 to 100). | 90+ is excellent, below 70 needs attention. |
| **Cold Start** | The time it takes for your app to open when launched from scratch. | Under 2.0 seconds. |
| **Warm Start** | The time it takes for your app to open when brought back from background. | Under 500 milliseconds. |
| **Rendering** | How fast a screen component mounts and displays its UI elements. | Under 100 milliseconds per screen. |
| **FPS (Frame Rate)** | How smooth your animations look. 60 FPS is buttery smooth; below 45 FPS looks laggy. | 55 to 60 FPS. |
| **Memory** | How much RAM your app is using. `Current Screen` is for the active screen; `App Total` is whole app. | Under 200 MB total. |
| **Network** | The average speed of your HTTP API requests. | Under 500 milliseconds per request. |
| **Crash Risk** | Automated scanner warning you if a screen is missing ErrorBoundary or stuck in a render loop. | 0 risks detected. |

---

## Common Use Cases & Code Examples

### 1. How to track screen render speed automatically

Want to measure how fast your `HomeScreen` or `ProfileScreen` loads?

#### Option A: Use the React Hook (`useHealthReport`)
Add `useHealthReport('Screen Name')` inside any screen component:

```tsx
import React from 'react';
import { View, Text } from 'react-native';
import { useHealthReport } from 'react-native-health-report';

export function HomeScreen() {
  // Automatically measures render speed & counts re-renders
  useHealthReport('Home Screen');

  return (
    <View>
      <Text>Home Screen Content</Text>
    </View>
  );
}
```

#### Option B: Wrap with Higher-Order Component (`withHealthReport`)
```tsx
import React from 'react';
import { View, Text } from 'react-native';
import { withHealthReport } from 'react-native-health-report';

function ProfileScreenComponent() {
  return <View><Text>Profile</Text></View>;
}

// Automatically tracks "Profile Screen"
export const ProfileScreen = withHealthReport(ProfileScreenComponent, 'Profile Screen');
```

---

### 2. How to auto-track React Navigation screens

If you use `@react-navigation/native`, add `NavigationTracker.onStateChange` to your `<NavigationContainer>`. It will log every page the user visits in order:

```tsx
import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { NavigationTracker } from 'react-native-health-report';
import { RootStack } from './RootStack';

export function MainNavigator() {
  return (
    <NavigationContainer
      onStateChange={(state) => {
        // Automatically tracks page navigation steps & transition times
        NavigationTracker.onStateChange(state);
      }}
    >
      <RootStack />
    </NavigationContainer>
  );
}
```

---

### 3. How to prevent app crashes with `HealthErrorBoundary`

React apps can crash with a white screen if an unexpected error occurs during rendering. Wrap your screens in `<HealthErrorBoundary>` to catch errors safely and log them:

```tsx
import React from 'react';
import { HealthErrorBoundary } from 'react-native-health-report';
import { UserFeed } from './UserFeed';

export function FeedScreen() {
  return (
    <HealthErrorBoundary screenName="Feed Screen">
      <UserFeed />
    </HealthErrorBoundary>
  );
}
```

---

### 4. How to show a floating Debug Badge in Dev Mode

Add `<HealthReportOverlay />` to your app view so you can tap a floating badge to open a visual Health Report modal inside your app:

```tsx
import React from 'react';
import { View } from 'react-native';
import { HealthReportOverlay } from 'react-native-health-report';

export default function App() {
  return (
    <View style={{ flex: 1 }}>
      <MainNavigator />

      {/* Floating HUD badge visible only in development mode */}
      {__DEV__ && <HealthReportOverlay position="bottom-right" />}
    </View>
  );
}
```

---

## Frequently Asked Questions (FAQ)

### Q: Does `react-native-health-report` slow down my app?
**No.** All collectors run lightweight JS checks. Network interception and frame sampling use minimal memory footprint.

### Q: Do I need an account or API key to use this?
**No.** Everything runs 100% locally on your computer/device. No internet connection or cloud service is required.

### Q: Does this work with Expo?
**Yes!** It works out of the box with Expo managed workflow, Expo Go, Expo Development Builds, and bare React Native.

### Q: How do I export reports for GitHub or team Slack?
You can get reports in 4 formats:
- `HealthReport.getTerminalReport()` -> Clean console text
- `HealthReport.getMarkdownReport()` -> GitHub Pull Request comment format
- `HealthReport.getHtmlReport()` -> Interactive standalone HTML file
- `HealthReport.getJsonReport()` -> Raw JSON data

---

## Full API Reference

| Method | Description | Example |
| :--- | :--- | :--- |
| `HealthReport.init(config?)` | Initializes health monitor engine | `HealthReport.init({ appName: 'My App' })` |
| `HealthReport.printReport()` | Prints clean health report directly to console | `HealthReport.printReport()` |
| `HealthReport.getReportData()` | Returns raw structured JavaScript report object | `const data = HealthReport.getReportData()` |
| `HealthReport.scanCrashRisks()` | Scans screens & metrics for potential crash risks | `const risks = HealthReport.scanCrashRisks()` |
| `HealthReport.setColdStartMs(ms)` | Sets app cold launch duration in milliseconds | `HealthReport.setColdStartMs(1300)` |
| `HealthReport.setWarmStartMs(ms)` | Sets app warm resume duration in milliseconds | `HealthReport.setWarmStartMs(480)` |
| `HealthReport.recordScreen(name, ms)` | Manually logs screen load time | `HealthReport.recordScreen('Home', 22)` |
| `HealthReport.recordNavigation(name)` | Logs sequential page navigation step | `HealthReport.recordNavigation('Profile')` |

---

## License

MIT © [Bersufekad Adane](https://github.com/bersuad)
