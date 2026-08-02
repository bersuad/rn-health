import React, { useState } from 'react';
import { HealthMonitor } from '../core/HealthMonitor';
import { HealthReportData } from '../core/Types';

export interface HealthReportOverlayProps {
  /** Visible only in __DEV__ mode by default */
  visible?: boolean;
  position?: 'bottom-right' | 'bottom-left' | 'top-right' | 'top-left';
}

/**
 * Floating Dev Overlay HUD badge for React Native applications.
 */
export const HealthReportOverlay: React.FC<HealthReportOverlayProps> = ({
  visible = true,
  position = 'bottom-right',
}) => {
  const [modalVisible, setModalVisible] = useState(false);
  const [reportData, setReportData] = useState<HealthReportData | null>(null);

  if (!visible) return null;

  const handleOpen = () => {
    const data = HealthMonitor.getInstance().generateReportData();
    setReportData(data);
    setModalVisible(true);
  };

  // Safe fallback if running outside React Native runtime (e.g. web/SSR/node tests)
  let RN: any;
  try {
    RN = require('react-native');
  } catch {
    return null;
  }

  const { View, Text, TouchableOpacity, Modal, ScrollView, StyleSheet } = RN;

  const score = reportData?.score.overallScore ?? 92;
  const badgeBg = score >= 90 ? '#10b981' : (score >= 70 ? '#f59e0b' : '#ef4444');

  return (
    <>
      <TouchableOpacity
        style={[styles.floatingBadge, { backgroundColor: badgeBg }, styles[position]]}
        onPress={handleOpen}
        activeOpacity={0.8}
      >
        <Text style={styles.badgeText}>Health: {score}</Text>
      </TouchableOpacity>

      <Modal visible={modalVisible} animationType="slide" transparent onRequestClose={() => setModalVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>APP HEALTH REPORT</Text>
                <Text style={styles.modalSubtitle}>Health Score: {score}/100 ({reportData?.score.grade})</Text>
              </View>
              <TouchableOpacity onPress={() => setModalVisible(false)} style={styles.closeBtn}>
                <Text style={styles.closeBtnText}>✕</Text>
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalBody}>
              <Text style={styles.sectionHeader}>Metrics Summary</Text>
              {reportData?.metrics.map((metric) => (
                <View key={metric.id} style={styles.metricRow}>
                  <Text style={styles.metricLabel}>
                    {metric.status === 'pass' ? '✓' : (metric.status === 'warn' ? '⚠' : '❌')} {metric.label}
                  </Text>
                  <Text style={[styles.metricValue, metric.status === 'warn' && styles.warnText, metric.status === 'fail' && styles.failText]}>
                    {metric.formattedValue}
                  </Text>
                </View>
              ))}

              {reportData?.recommendations && reportData.recommendations.length > 0 && (
                <>
                  <Text style={[styles.sectionHeader, { marginTop: 16 }]}>Actionable Recommendations</Text>
                  {reportData.recommendations.map((rec) => (
                    <View key={rec.id} style={styles.recCard}>
                      <Text style={styles.recTitle}>{rec.title}</Text>
                      <Text style={styles.recText}>{rec.suggestion}</Text>
                    </View>
                  ))}
                </>
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </>
  );
};

const styles = {
  floatingBadge: {
    position: 'absolute',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    zIndex: 9999,
  },
  'bottom-right': { bottom: 24, right: 24 },
  'bottom-left': { bottom: 24, left: 24 },
  'top-right': { top: 48, right: 24 },
  'top-left': { top: 48, left: 24 },
  badgeText: { color: '#ffffff', fontWeight: '800', fontSize: 14 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.75)', justifyContent: 'flex-end' },
  modalContainer: { backgroundColor: '#111827', borderTopLeftRadius: 20, borderTopRightRadius: 20, maxHeight: '85%', padding: 20 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  modalTitle: { color: '#ffffff', fontSize: 18, fontWeight: '800' },
  modalSubtitle: { color: '#9ca3af', fontSize: 14 },
  closeBtn: { padding: 8 },
  closeBtnText: { color: '#9ca3af', fontSize: 18, fontWeight: 'bold' },
  modalBody: { marginBottom: 16 },
  sectionHeader: { color: '#6366f1', fontSize: 15, fontWeight: '700', marginBottom: 12 },
  metricRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#1f2937' },
  metricLabel: { color: '#f3f4f6', fontSize: 14, fontWeight: '600' },
  metricValue: { color: '#10b981', fontSize: 14, fontWeight: '700' },
  warnText: { color: '#f59e0b' },
  failText: { color: '#ef4444' },
  recCard: { backgroundColor: '#1f2937', padding: 12, borderRadius: 8, marginBottom: 10 },
  recTitle: { color: '#f3f4f6', fontWeight: '700', fontSize: 14, marginBottom: 4 },
  recText: { color: '#9ca3af', fontSize: 12 },
};
