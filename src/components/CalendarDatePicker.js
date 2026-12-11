import React, { useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  Modal,
  TouchableOpacity,
  ScrollView,
  Platform,
} from 'react-native';
import { Ionicons, Feather } from '@expo/vector-icons';
import { colors } from '../theme/colors';

// Import native datetimepicker for Android / iOS
let DateTimePicker;
if (Platform.OS !== 'web') {
  try {
    DateTimePicker = require('@react-native-community/datetimepicker').default;
  } catch (e) {
    DateTimePicker = null;
  }
}

const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const DAYS_OF_WEEK = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

export default function CalendarDatePicker({
  visible,
  onClose,
  onSelectDate,
  currentDateString,
}) {
  const today = new Date();
  const defaultYear = today.getFullYear() - 22; // default to ~22 yrs old candidate
  const [selectedYear, setSelectedYear] = useState(defaultYear);
  const [selectedMonth, setSelectedMonth] = useState(0); // Jan
  const [selectedDay, setSelectedDay] = useState(1);
  const [showYearPicker, setShowYearPicker] = useState(false);

  // Generate years list (e.g. 1965 to current year - 16)
  const currentYear = today.getFullYear();
  const years = [];
  for (let y = currentYear - 16; y >= 1960; y--) {
    years.push(y);
  }

  // Calculate days in month
  const getDaysInMonth = (year, month) => {
    return new Date(year, month + 1, 0).getDate();
  };

  const getFirstDayOfMonth = (year, month) => {
    return new Date(year, month, 1).getDay();
  };

  const daysInMonth = getDaysInMonth(selectedYear, selectedMonth);
  const firstDay = getFirstDayOfMonth(selectedYear, selectedMonth);

  const prevMonth = () => {
    if (selectedMonth === 0) {
      setSelectedMonth(11);
      setSelectedYear((prev) => prev - 1);
    } else {
      setSelectedMonth((prev) => prev - 1);
    }
  };

  const nextMonth = () => {
    if (selectedYear === currentYear - 16 && selectedMonth === 11) return;
    if (selectedMonth === 11) {
      setSelectedMonth(0);
      setSelectedYear((prev) => prev + 1);
    } else {
      setSelectedMonth((prev) => prev + 1);
    }
  };

  const handleConfirm = () => {
    const dd = String(selectedDay).padStart(2, '0');
    const mm = String(selectedMonth + 1).padStart(2, '0');
    const formatted = `${dd}/${mm}/${selectedYear}`;
    onSelectDate(formatted);
    onClose();
  };

  // On Native Android, we can also use native picker
  const handleNativeChange = (event, date) => {
    if (event.type === 'dismissed') {
      onClose();
      return;
    }
    if (date) {
      const dd = String(date.getDate()).padStart(2, '0');
      const mm = String(date.getMonth() + 1).padStart(2, '0');
      const yyyy = date.getFullYear();
      onSelectDate(`${dd}/${mm}/${yyyy}`);
      onClose();
    }
  };

  // If on native Android and DateTimePicker is available, use native dialog
  if (Platform.OS === 'android' && DateTimePicker && visible) {
    return (
      <DateTimePicker
        value={new Date(selectedYear, selectedMonth, selectedDay)}
        mode="date"
        display="default"
        maximumDate={new Date(currentYear - 16, 11, 31)}
        minimumDate={new Date(1960, 0, 1)}
        onChange={handleNativeChange}
      />
    );
  }

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.calendarCard}>
          {/* Header */}
          <View style={styles.header}>
            <View>
              <Text style={styles.headerSubtitle}>SELECT DATE OF BIRTH</Text>
              <Text style={styles.headerTitle}>
                {String(selectedDay).padStart(2, '0')} {MONTHS[selectedMonth]} {selectedYear}
              </Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={20} color="#FFFFFF" />
            </TouchableOpacity>
          </View>

          {/* Month / Year Bar */}
          <View style={styles.navigationRow}>
            <TouchableOpacity onPress={prevMonth} style={styles.navArrowBtn}>
              <Ionicons name="chevron-back" size={18} color="#0F172A" />
            </TouchableOpacity>

            <View style={styles.monthYearSelector}>
              <Text style={styles.monthLabel}>{MONTHS[selectedMonth]}</Text>
              <TouchableOpacity
                onPress={() => setShowYearPicker(!showYearPicker)}
                style={styles.yearPickerBtn}
              >
                <Text style={styles.yearLabel}>{selectedYear}</Text>
                <Ionicons
                  name={showYearPicker ? 'chevron-up' : 'chevron-down'}
                  size={14}
                  color={colors.primary}
                  style={{ marginLeft: 3 }}
                />
              </TouchableOpacity>
            </View>

            <TouchableOpacity onPress={nextMonth} style={styles.navArrowBtn}>
              <Ionicons name="chevron-forward" size={18} color="#0F172A" />
            </TouchableOpacity>
          </View>

          {/* Year Picker Dropdown */}
          {showYearPicker ? (
            <View style={styles.yearGridContainer}>
              <Text style={styles.selectYearPrompt}>Select Birth Year:</Text>
              <ScrollView style={styles.yearScrollView} showsVerticalScrollIndicator>
                <View style={styles.yearGrid}>
                  {years.map((y) => (
                    <TouchableOpacity
                      key={y}
                      onPress={() => {
                        setSelectedYear(y);
                        setShowYearPicker(false);
                      }}
                      style={[
                        styles.yearCell,
                        selectedYear === y && styles.yearCellActive,
                      ]}
                    >
                      <Text
                        style={[
                          styles.yearCellText,
                          selectedYear === y && styles.yearCellTextActive,
                        ]}
                      >
                        {y}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </ScrollView>
            </View>
          ) : (
            <>
              {/* Day Names Header */}
              <View style={styles.weekDaysRow}>
                {DAYS_OF_WEEK.map((d, index) => (
                  <Text
                    key={d}
                    style={[
                      styles.weekDayText,
                      index === 0 && { color: '#DC2626' }, // Sunday red
                    ]}
                  >
                    {d}
                  </Text>
                ))}
              </View>

              {/* Day Grid */}
              <View style={styles.daysGrid}>
                {/* Empty cells before 1st of month */}
                {Array.from({ length: firstDay }).map((_, i) => (
                  <View key={`empty-${i}`} style={styles.dayCell} />
                ))}

                {/* Day numbers */}
                {Array.from({ length: daysInMonth }).map((_, i) => {
                  const day = i + 1;
                  const isSelected = selectedDay === day;
                  return (
                    <TouchableOpacity
                      key={`day-${day}`}
                      onPress={() => setSelectedDay(day)}
                      style={[
                        styles.dayCell,
                        isSelected && styles.dayCellActive,
                      ]}
                      activeOpacity={0.7}
                    >
                      <Text
                        style={[
                          styles.dayText,
                          isSelected && styles.dayTextActive,
                        ]}
                      >
                        {day}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </>
          )}

          {/* Action Footer */}
          <View style={styles.footerRow}>
            <TouchableOpacity onPress={onClose} style={styles.cancelBtn}>
              <Text style={styles.cancelBtnText}>Cancel</Text>
            </TouchableOpacity>

            <TouchableOpacity onPress={handleConfirm} style={styles.confirmBtn}>
              <Feather name="check" size={16} color="#FFFFFF" style={{ marginRight: 6 }} />
              <Text style={styles.confirmBtnText}>Set Date</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  calendarCard: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 8,
  },
  header: {
    backgroundColor: colors.primary,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingVertical: 14,
  },
  headerSubtitle: {
    fontSize: 10,
    fontWeight: '800',
    color: '#A7F3D0',
    letterSpacing: 0.5,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#FFFFFF',
    marginTop: 2,
  },
  closeBtn: {
    padding: 6,
    borderRadius: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
  },

  navigationRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  navArrowBtn: {
    padding: 8,
    borderRadius: 10,
    backgroundColor: '#F1F5F9',
  },
  monthYearSelector: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  monthLabel: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0F172A',
    marginRight: 6,
  },
  yearPickerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EAF6EE',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  yearLabel: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.primary,
  },

  weekDaysRow: {
    flexDirection: 'row',
    paddingHorizontal: 10,
    paddingTop: 10,
    paddingBottom: 4,
  },
  weekDayText: {
    flex: 1,
    textAlign: 'center',
    fontSize: 12,
    fontWeight: '700',
    color: '#64748B',
  },

  daysGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 10,
    paddingBottom: 10,
  },
  dayCell: {
    width: '14.28%',
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 2,
    borderRadius: 19,
  },
  dayCellActive: {
    backgroundColor: colors.primary,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 3,
    elevation: 3,
  },
  dayText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#1E293B',
  },
  dayTextActive: {
    color: '#FFFFFF',
    fontWeight: '800',
  },

  yearGridContainer: {
    height: 240,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  selectYearPrompt: {
    fontSize: 12,
    fontWeight: '700',
    color: '#64748B',
    marginBottom: 8,
  },
  yearScrollView: {
    flex: 1,
  },
  yearGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  yearCell: {
    width: '30%',
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  yearCellActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  yearCellText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#334155',
  },
  yearCellTextActive: {
    color: '#FFFFFF',
  },

  footerRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    backgroundColor: '#F8FAFC',
  },
  cancelBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    marginRight: 8,
  },
  cancelBtnText: {
    fontSize: 13,
    color: '#64748B',
    fontWeight: '700',
  },
  confirmBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primary,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 12,
  },
  confirmBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
});
