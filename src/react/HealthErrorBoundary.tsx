import React, { Component, ErrorInfo, ReactNode } from 'react';
import { HealthMonitor } from '../core/HealthMonitor';

export interface HealthErrorBoundaryProps {
  children: ReactNode;
  screenName?: string;
  fallback?: ReactNode | ((error: Error, resetError: () => void) => ReactNode);
  onError?: (error: Error, errorInfo: ErrorInfo) => void;
}

interface HealthErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

/**
 * React Error Boundary component that catches render crashes, registers screen protection,
 * logs crash diagnostics to HealthReport, and displays fallback UI instead of crashing the app process.
 */
export class HealthErrorBoundary extends Component<HealthErrorBoundaryProps, HealthErrorBoundaryState> {
  public override state: HealthErrorBoundaryState = {
    hasError: false,
    error: null,
  };

  public override componentDidMount() {
    const screenName = this.props.screenName || 'Unknown Screen';
    HealthMonitor.getInstance().crashScanner.registerProtectedScreen(screenName);
  }

  public static getDerivedStateFromError(error: Error): HealthErrorBoundaryState {
    return { hasError: true, error };
  }

  public override componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    const screenName = this.props.screenName || 'Unknown Screen';
    const componentStack = errorInfo.componentStack || undefined;

    // Record crash details in HealthReport monitor
    HealthMonitor.getInstance().crashScanner.recordCrash(screenName, error, componentStack);

    if (this.props.onError) {
      this.props.onError(error, errorInfo);
    }
  }

  public resetError = () => {
    this.setState({ hasError: false, error: null });
  };

  public override render() {
    if (this.state.hasError && this.state.error) {
      if (this.props.fallback) {
        if (typeof this.props.fallback === 'function') {
          return this.props.fallback(this.state.error, this.resetError);
        }
        return this.props.fallback;
      }

      // Safe fallback render if running outside React Native (e.g. Node tests)
      let RN: any;
      try {
        RN = require('react-native');
      } catch {
        return null;
      }

      const { View, Text, TouchableOpacity, StyleSheet } = RN;

      return (
        <View style={styles.container}>
          <Text style={styles.title}>[CRASH PREVENTED]</Text>
          <Text style={styles.subtitle}>
            Component rendering failed on {this.props.screenName || 'this screen'}.
          </Text>
          <Text style={styles.errorMessage}>{this.state.error.message}</Text>
          <TouchableOpacity style={styles.button} onPress={this.resetError}>
            <Text style={styles.buttonText}>Try Again</Text>
          </TouchableOpacity>
        </View>
      );
    }

    return this.props.children;
  }
}

const styles = {
  container: {
    padding: 20,
    margin: 16,
    backgroundColor: '#1f2937',
    borderRadius: 12,
    borderLeftWidth: 4,
    borderLeftColor: '#ef4444',
  },
  title: {
    color: '#ef4444',
    fontSize: 16,
    fontWeight: '800',
    marginBottom: 6,
  },
  subtitle: {
    color: '#f3f4f6',
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  errorMessage: {
    color: '#9ca3af',
    fontSize: 12,
    fontFamily: 'monospace',
    backgroundColor: '#111827',
    padding: 8,
    borderRadius: 6,
    marginBottom: 12,
  },
  button: {
    backgroundColor: '#6366f1',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 6,
    alignSelf: 'flex-start',
  },
  buttonText: {
    color: '#ffffff',
    fontWeight: '700',
    fontSize: 13,
  },
};
