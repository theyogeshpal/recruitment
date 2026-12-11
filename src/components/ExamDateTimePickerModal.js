import React, { useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  Modal,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const MONTH_SHORT = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

const DAYS_OF_WEEK = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

const COMMON_SHIFTS = [
  { label: '09:00 AM', hour: 9, min: 0, ampm: 'AM' },
  { label: '10:00 AM', hour: 10, min: 0, ampm: 'AM' },
  { label: '11:00 AM', hour: 11, min: 0, ampm: 'AM' },
  { label: '01:00 PM', hour: 1, min: 0, ampm: 'PM' },
  { label: '02:00 PM', hour: 2, min: 0, ampm: 'PM' },
  { label: '03:00 PM', hour: 3, min: 0, ampm: 'PM' },
];

function parseInitialDateTime(initialValue) {
  const today = new Date();
  let defaultYear = today.getFullYear();
  let defaultMonth = today.getMonth();
  let defaultDay = today.getDate();
  let defaultHour12 = 11;
  let defaultMin = 0;
  let defaultAmPm = 'AM';

  if (initialValue && typeof initialValue === 'string') {
    try {
      const clean = initialValue.trim();
      const dmyMatch = clean.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})(?:\s+(\d{1,2}):(\d{2})(?::\d{2})?(?:\s*(AM|PM))?)?/i);
      const ymdMatch = clean.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})(?:\s+(\d{1,2}):(\d{2})(?::\d{2})?(?:\s*(AM|PM))?)?/i);

      let pDay, pMonth, pYear, pHour = 11, pMin = 0, pAmPm = 'AM';

      if (dmyMatch) {
        pDay = parseInt(dmyMatch[1], 10);
        pMonth = parseInt(dmyMatch[2], 10) - 1;
        pYear = parseInt(dmyMatch[3], 10);
        if (dmyMatch[4]) pHour = parseInt(dmyMatch[4], 10);
        if (dmyMatch[5]) pMin = parseInt(dmyMatch[5], 10);
        if (dmyMatch[6]) pAmPm = dmyMatch[6].toUpperCase();
        else if (pHour >= 12) pAmPm = 'PM';
      } else if (ymdMatch) {
        pYear = parseInt(ymdMatch[1], 10);
        pMonth = parseInt(ymdMatch[2], 10) - 1;
        pDay = parseInt(ymdMatch[3], 10);
        if (ymdMatch[4]) pHour = parseInt(ymdMatch[4], 10);
        if (ymdMatch[5]) pMin = parseInt(ymdMatch[5], 10);
        if (ymdMatch[6]) pAmPm = ymdMatch[6].toUpperCase();
        else if (pHour >= 12) pAmPm = 'PM';
      }

      if (pDay && !isNaN(pDay)) defaultDay = pDay;
      if (pMonth !== undefined && !isNaN(pMonth)) defaultMonth = pMonth;
      if (pYear && !isNaN(pYear)) defaultYear = pYear;

      if (pHour === 0) {
        defaultHour12 = 12;
        defaultAmPm = 'AM';
      } else if (pHour > 12) {
        defaultHour12 = pHour - 12;
        defaultAmPm = 'PM';
      } else {
        defaultHour12 = pHour;
        defaultAmPm = pAmPm || (pHour === 12 ? 'PM' : 'AM');
      }
      defaultMin = pMin;
    } catch (_err) {
      // Ignore parsing errors, keep default
    }
  }

  return {
    year: defaultYear,
    month: defaultMonth,
    day: defaultDay,
    hour12: defaultHour12,
    minute: defaultMin,
    ampm: defaultAmPm,
  };
}

function ExamDateTimePickerInner({
  visible = true,
  onClose,
  onSelect,
  initialValue = '',
  title = 'Select Exam Date & Time',
  mode = 'datetime', // 'datetime' | 'date'
  dateFormat = 'YYYY-MM-DD',
}) {
  const today = new Date();
  const init = parseInitialDateTime(initialValue);
  const [activeTab, setActiveTab] = useState('date'); // 'date' | 'time'

  // Date selection states
  const [year, setYear] = useState(init.year);
  const [month, setMonth] = useState(init.month);
  const [day, setDay] = useState(init.day);

  // Time selection states
  const [hour12, setHour12] = useState(init.hour12);
  const [minute, setMinute] = useState(init.minute);
  const [ampm, setAmpm] = useState(init.ampm);

  // Year picker dropdown toggle
  const [showYearSelector, setShowYearSelector] = useState(false);

  // Calendar calculations
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDayOfWeek = new Date(year, month, 1).getDay();

  const handlePrevMonth = () => {
    if (month === 0) {
      setMonth(11);
      setYear((y) => y - 1);
    } else {
      setMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (month === 11) {
      setMonth(0);
      setYear((y) => y + 1);
    } else {
      setMonth((m) => m + 1);
    }
  };

  const handleSelectDay = (d) => {
    setDay(d);
    if (mode !== 'date') {
      // Automatically switch to Time tab for fluid experience
      setActiveTab('time');
    }
  };

  const handleConfirm = () => {
    const dd = String(day).padStart(2, '0');
    const mm = String(month + 1).padStart(2, '0');
    const yyyy = String(year);

    if (mode === 'date') {
      const formattedDate = dateFormat === 'DD-MM-YYYY'
        ? `${dd}-${mm}-${yyyy}`
        : `${yyyy}-${mm}-${dd}`;
      onSelect(formattedDate);
      onClose();
      return;
    }

    // Format: DD-MM-YYYY HH:mm (24-hour web portal standard, e.g. 25-07-2025 11:00)
    let hour24 = hour12;
    if (ampm === 'PM' && hour12 < 12) {
      hour24 = hour12 + 12;
    } else if (ampm === 'AM' && hour12 === 12) {
      hour24 = 0;
    }

    const hh = String(hour24).padStart(2, '0');
    const min = String(minute).padStart(2, '0');

    const formatted = `${dd}-${mm}-${yyyy} ${hh}:${min}`;
    onSelect(formatted);
    onClose();
  };

  const handleClear = () => {
    onSelect('');
    onClose();
  };

  // Build grid of days
  const calendarCells = [];
  for (let i = 0; i < firstDayOfWeek; i++) {
    calendarCells.push({ key: `empty-${i}`, empty: true });
  }
  for (let d = 1; d <= daysInMonth; d++) {
    calendarCells.push({ key: `day-${d}`, day: d });
  }

  // Available years: 2024 to 2030
  const availableYears = [2024, 2025, 2026, 2027, 2028, 2029, 2030];

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={styles.card}>
          {/* Header */}
          <View style={styles.header}>
            <View style={{ flex: 1 }}>
              <Text style={styles.headerTitle}>{title}</Text>
              <Text style={styles.headerSubtitle}>
                {String(day).padStart(2, '0')} {MONTH_SHORT[month]} {year} • {String(hour12).padStart(2, '0')}:{String(minute).padStart(2, '0')} {ampm}
              </Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
              <Ionicons name="close" size={20} color="#FFFFFF" />
            </TouchableOpacity>
          </View>

          {/* Tab Selector */}
          {mode !== 'date' ? (
            <View style={styles.tabBar}>
              <TouchableOpacity
                style={[styles.tabBtn, activeTab === 'date' && styles.tabBtnActive]}
                onPress={() => setActiveTab('date')}
                activeOpacity={0.8}
              >
                <Ionicons
                  name="calendar"
                  size={16}
                  color={activeTab === 'date' ? '#0D9488' : '#64748B'}
                />
                <Text
                  style={[
                    styles.tabBtnText,
                    activeTab === 'date' && styles.tabBtnTextActive,
                  ]}
                >
                  1. Select Date
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.tabBtn, activeTab === 'time' && styles.tabBtnActive]}
                onPress={() => setActiveTab('time')}
                activeOpacity={0.8}
              >
                <Ionicons
                  name="time"
                  size={16}
                  color={activeTab === 'time' ? '#0D9488' : '#64748B'}
                />
                <Text
                  style={[
                    styles.tabBtnText,
                    activeTab === 'time' && styles.tabBtnTextActive,
                  ]}
                >
                  2. Select Time
                </Text>
              </TouchableOpacity>
            </View>
          ) : null}

          {/* Tab 1: Date Picker */}
          {activeTab === 'date' && (
            <View style={styles.tabContent}>
              {/* Month & Year Navigation */}
              <View style={styles.monthNavRow}>
                <TouchableOpacity onPress={handlePrevMonth} style={styles.navArrowBtn}>
                  <Ionicons name="chevron-back" size={20} color="#1E293B" />
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.monthYearSelector}
                  onPress={() => setShowYearSelector(!showYearSelector)}
                  activeOpacity={0.7}
                >
                  <Text style={styles.monthYearText}>
                    {MONTH_NAMES[month]} {year}
                  </Text>
                  <Ionicons
                    name={showYearSelector ? 'chevron-up' : 'chevron-down'}
                    size={16}
                    color="#0D9488"
                    style={{ marginLeft: 4 }}
                  />
                </TouchableOpacity>

                <TouchableOpacity onPress={handleNextMonth} style={styles.navArrowBtn}>
                  <Ionicons name="chevron-forward" size={20} color="#1E293B" />
                </TouchableOpacity>
              </View>

              {/* Year Dropdown if expanded */}
              {showYearSelector && (
                <View style={styles.yearDropdownRow}>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                    {availableYears.map((yr) => (
                      <TouchableOpacity
                        key={yr}
                        style={[
                          styles.yearChip,
                          year === yr && styles.yearChipActive,
                        ]}
                        onPress={() => {
                          setYear(yr);
                          setShowYearSelector(false);
                        }}
                      >
                        <Text
                          style={[
                            styles.yearChipText,
                            year === yr && styles.yearChipTextActive,
                          ]}
                        >
                          {yr}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </ScrollView>
                </View>
              )}

              {/* Day Headers (Su, Mo, Tu, ...) */}
              <View style={styles.weekRow}>
                {DAYS_OF_WEEK.map((d, idx) => (
                  <Text
                    key={d}
                    style={[
                      styles.weekDayText,
                      idx === 0 && { color: '#EF4444' }, // Sunday red
                    ]}
                  >
                    {d}
                  </Text>
                ))}
              </View>

              {/* Day Grid */}
              <View style={styles.daysGrid}>
                {calendarCells.map((cell) => {
                  if (cell.empty) {
                    return <View key={cell.key} style={styles.dayCell} />;
                  }
                  const isSelected = cell.day === day;
                  const isToday =
                    cell.day === today.getDate() &&
                    month === today.getMonth() &&
                    year === today.getFullYear();

                  return (
                    <TouchableOpacity
                      key={cell.key}
                      style={[
                        styles.dayCell,
                        isSelected && styles.dayCellSelected,
                        !isSelected && isToday && styles.dayCellToday,
                      ]}
                      onPress={() => handleSelectDay(cell.day)}
                      activeOpacity={0.7}
                    >
                      <Text
                        style={[
                          styles.dayText,
                          isSelected && styles.dayTextSelected,
                          !isSelected && isToday && styles.dayTextToday,
                        ]}
                      >
                        {cell.day}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              {/* Quick Date Chips */}
              <View style={styles.quickDateRow}>
                <TouchableOpacity
                  style={styles.quickChip}
                  onPress={() => {
                    const t = new Date();
                    setYear(t.getFullYear());
                    setMonth(t.getMonth());
                    setDay(t.getDate());
                  }}
                >
                  <Text style={styles.quickChipText}>Today</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.quickChip}
                  onPress={() => {
                    const tm = new Date();
                    tm.setDate(tm.getDate() + 1);
                    setYear(tm.getFullYear());
                    setMonth(tm.getMonth());
                    setDay(tm.getDate());
                  }}
                >
                  <Text style={styles.quickChipText}>Tomorrow</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.quickChip}
                  onPress={() => {
                    const nw = new Date();
                    nw.setDate(nw.getDate() + 7);
                    setYear(nw.getFullYear());
                    setMonth(nw.getMonth());
                    setDay(nw.getDate());
                  }}
                >
                  <Text style={styles.quickChipText}>+7 Days</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}

          {/* Tab 2: Time Picker */}
          {activeTab === 'time' && (
            <View style={styles.tabContent}>
              {/* Standard Exam Shift Presets */}
              <Text style={styles.sectionLabel}>Popular Exam Shifts:</Text>
              <View style={styles.shiftChipsWrap}>
                {COMMON_SHIFTS.map((shift) => {
                  const isShiftActive =
                    hour12 === shift.hour &&
                    minute === shift.min &&
                    ampm === shift.ampm;
                  return (
                    <TouchableOpacity
                      key={shift.label}
                      style={[
                        styles.shiftChip,
                        isShiftActive && styles.shiftChipActive,
                      ]}
                      onPress={() => {
                        setHour12(shift.hour);
                        setMinute(shift.min);
                        setAmpm(shift.ampm);
                      }}
                      activeOpacity={0.7}
                    >
                      <Ionicons
                        name="time-outline"
                        size={13}
                        color={isShiftActive ? '#FFFFFF' : '#0D9488'}
                      />
                      <Text
                        style={[
                          styles.shiftChipText,
                          isShiftActive && styles.shiftChipTextActive,
                        ]}
                      >
                        {shift.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              {/* Time Display and AM/PM */}
              <View style={styles.timeControlBox}>
                <View style={styles.timeDigitDisplay}>
                  <Text style={styles.timeLargeText}>
                    {String(hour12).padStart(2, '0')}:{String(minute).padStart(2, '0')}
                  </Text>
                </View>

                {/* AM / PM Segmented Control */}
                <View style={styles.ampmSwitch}>
                  <TouchableOpacity
                    style={[styles.ampmBtn, ampm === 'AM' && styles.ampmBtnActive]}
                    onPress={() => setAmpm('AM')}
                  >
                    <Text
                      style={[
                        styles.ampmBtnText,
                        ampm === 'AM' && styles.ampmBtnTextActive,
                      ]}
                    >
                      AM
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.ampmBtn, ampm === 'PM' && styles.ampmBtnActive]}
                    onPress={() => setAmpm('PM')}
                  >
                    <Text
                      style={[
                        styles.ampmBtnText,
                        ampm === 'PM' && styles.ampmBtnTextActive,
                      ]}
                    >
                      PM
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>

              {/* Select Hours (1 to 12) */}
              <Text style={styles.subSectionLabel}>Hour:</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={styles.horizScroll}
                contentContainerStyle={{ paddingVertical: 4 }}
              >
                {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((h) => (
                  <TouchableOpacity
                    key={`h-${h}`}
                    style={[
                      styles.circlePickBtn,
                      hour12 === h && styles.circlePickBtnActive,
                    ]}
                    onPress={() => setHour12(h)}
                  >
                    <Text
                      style={[
                        styles.circlePickText,
                        hour12 === h && styles.circlePickTextActive,
                      ]}
                    >
                      {String(h).padStart(2, '0')}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>

              {/* Select Minutes */}
              <Text style={styles.subSectionLabel}>Minutes:</Text>
              <View style={styles.minutesRow}>
                {[0, 15, 30, 45].map((m) => (
                  <TouchableOpacity
                    key={`m-${m}`}
                    style={[
                      styles.minuteChip,
                      minute === m && styles.minuteChipActive,
                    ]}
                    onPress={() => setMinute(m)}
                  >
                    <Text
                      style={[
                        styles.minuteChipText,
                        minute === m && styles.minuteChipTextActive,
                      ]}
                    >
                      :{String(m).padStart(2, '0')}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          )}

          {/* Footer Actions */}
          <View style={styles.footer}>
            <TouchableOpacity
              style={styles.clearBtn}
              onPress={handleClear}
              activeOpacity={0.7}
            >
              <Text style={styles.clearBtnText}>Clear</Text>
            </TouchableOpacity>

            <View style={{ flexDirection: 'row', gap: 8 }}>
              <TouchableOpacity
                style={styles.cancelBtn}
                onPress={onClose}
                activeOpacity={0.7}
              >
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.confirmBtn}
                onPress={handleConfirm}
                activeOpacity={0.8}
              >
                <Ionicons name="checkmark-sharp" size={16} color="#FFFFFF" />
                <Text style={styles.confirmBtnText}>Done</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
}

export default function ExamDateTimePickerModal(props) {
  if (!props.visible) return null;
  return (
    <ExamDateTimePickerInner
      key={`${props.visible ? 'open' : 'closed'}-${props.initialValue || ''}`}
      {...props}
    />
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  card: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.2,
    shadowRadius: 20,
    elevation: 12,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#0D9488', // Professional Portal Teal
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  headerTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: 0.2,
  },
  headerSubtitle: {
    fontSize: 12,
    fontWeight: '600',
    color: '#CCFBF1',
    marginTop: 2,
  },
  closeBtn: {
    padding: 4,
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: '#F1F5F9',
    borderBottomWidth: 1,
    borderColor: '#E2E8F0',
  },
  tabBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    gap: 6,
    borderBottomWidth: 2,
    borderColor: 'transparent',
  },
  tabBtnActive: {
    borderColor: '#0D9488',
    backgroundColor: '#FFFFFF',
  },
  tabBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748B',
  },
  tabBtnTextActive: {
    color: '#0D9488',
    fontWeight: '700',
  },
  tabContent: {
    padding: 16,
  },
  monthNavRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  navArrowBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthYearSelector: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: '#F0FDFA',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#CCFBF1',
  },
  monthYearText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
  },
  yearDropdownRow: {
    flexDirection: 'row',
    marginBottom: 12,
    paddingVertical: 4,
    borderBottomWidth: 1,
    borderColor: '#F1F5F9',
  },
  yearChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
    backgroundColor: '#F1F5F9',
    marginRight: 6,
  },
  yearChipActive: {
    backgroundColor: '#0D9488',
  },
  yearChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#475569',
  },
  yearChipTextActive: {
    color: '#FFFFFF',
  },
  weekRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 8,
  },
  weekDayText: {
    width: 38,
    textAlign: 'center',
    fontSize: 11,
    fontWeight: '700',
    color: '#64748B',
  },
  daysGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-around',
  },
  dayCell: {
    width: 38,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 2,
    borderRadius: 18,
  },
  dayCellSelected: {
    backgroundColor: '#0D9488',
  },
  dayCellToday: {
    borderWidth: 1.5,
    borderColor: '#0D9488',
  },
  dayText: {
    fontSize: 13,
    color: '#1E293B',
    fontWeight: '500',
  },
  dayTextSelected: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  dayTextToday: {
    color: '#0D9488',
    fontWeight: '700',
  },
  quickDateRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
    marginTop: 14,
    paddingTop: 10,
    borderTopWidth: 1,
    borderColor: '#F1F5F9',
  },
  quickChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 14,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  quickChipText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#475569',
  },
  sectionLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#475569',
    marginBottom: 8,
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
  shiftChipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 14,
  },
  shiftChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#F0FDFA',
    borderWidth: 1,
    borderColor: '#99F6E4',
  },
  shiftChipActive: {
    backgroundColor: '#0D9488',
    borderColor: '#0D9488',
  },
  shiftChipText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#0D9488',
  },
  shiftChipTextActive: {
    color: '#FFFFFF',
  },
  timeControlBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 12,
  },
  timeDigitDisplay: {
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
  timeLargeText: {
    fontSize: 26,
    fontWeight: '800',
    color: '#0F172A',
    fontVariant: ['tabular-nums'],
  },
  ampmSwitch: {
    flexDirection: 'row',
    backgroundColor: '#E2E8F0',
    borderRadius: 8,
    padding: 2,
  },
  ampmBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 6,
  },
  ampmBtnActive: {
    backgroundColor: '#0D9488',
  },
  ampmBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#64748B',
  },
  ampmBtnTextActive: {
    color: '#FFFFFF',
  },
  subSectionLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#64748B',
    marginBottom: 6,
    textTransform: 'uppercase',
  },
  horizScroll: {
    marginBottom: 12,
  },
  circlePickBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 6,
  },
  circlePickBtnActive: {
    backgroundColor: '#0D9488',
  },
  circlePickText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#1E293B',
  },
  circlePickTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  minutesRow: {
    flexDirection: 'row',
    gap: 8,
  },
  minuteChip: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  minuteChipActive: {
    backgroundColor: '#0D9488',
    borderColor: '#0D9488',
  },
  minuteChipText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#334155',
  },
  minuteChipTextActive: {
    color: '#FFFFFF',
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderColor: '#E2E8F0',
    backgroundColor: '#F8FAFC',
  },
  clearBtn: {
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  clearBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#EF4444',
  },
  cancelBtn: {
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 8,
    backgroundColor: '#E2E8F0',
  },
  cancelBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#475569',
  },
  confirmBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 8,
    backgroundColor: '#0D9488',
  },
  confirmBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
