import React, { useMemo } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import { colors, radius, spacing, typography } from "@/core/theme";
import { monthBounds, todayISO, type AvailabilityDay, type AvailabilityStatus } from "@khetyatra/shared";

/**
 * The month calendar for the date picker (CS-E).
 *
 * The backend returns one row per day with a status; the app never guesses
 * availability. Days that are unavailable are disabled rather than hidden, so
 * the guest can see why a date is out.
 */

export interface MonthCalendarProps {
  /** "YYYY-MM". */
  month: string;
  days: AvailabilityDay[];
  rangeOnly?: boolean;
  checkIn?: string | null;
  checkOut?: string | null;
  onSelectDay: (date: string) => void;
  onPrevMonth?: () => void;
  onNextMonth?: () => void;
  testID?: string;
}

const WEEKDAY_KEYS = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"] as const;

const STATUS_STYLE: Record<AvailabilityStatus, { bg: string; fg: string; note?: string }> = {
  available: { bg: colors.ink.white, fg: colors.ink[900] },
  booked: { bg: colors.ink[100], fg: colors.ink[300] },
  held: { bg: colors.warningBg, fg: colors.warning },
  past: { bg: "transparent", fg: colors.ink[200] },
};

export function MonthCalendar({
  month,
  days,
  rangeOnly = false,
  checkIn,
  checkOut,
  onSelectDay,
  onPrevMonth,
  onNextMonth,
  testID,
}: MonthCalendarProps) {
  const { t } = useTranslation();

  const byDate = useMemo(() => {
    const map = new Map<string, AvailabilityDay>();
    for (const day of days) map.set(day.date, day);
    return map;
  }, [days]);

  const { start, days: dayCount } = useMemo(() => monthBounds(month), [month]);
  const firstWeekday = useMemo(() => new Date(`${start}T00:00:00Z`).getUTCDay(), [start]);
  const today = todayISO();

  const cells: Array<{ date: string | null }> = [];
  for (let i = 0; i < firstWeekday; i++) cells.push({ date: null });
  for (let i = 0; i < dayCount; i++) {
    const d = new Date(`${start}T00:00:00Z`);
    d.setUTCDate(d.getUTCDate() + i);
    cells.push({ date: d.toISOString().slice(0, 10) });
  }

  return (
    <View style={styles.card} testID={testID}>
      <View style={styles.header}>
        <Pressable
          onPress={onPrevMonth}
          disabled={!onPrevMonth}
          accessibilityRole="button"
          accessibilityLabel={t("calendar.previousMonth")}
          hitSlop={12}
        >
          <Text style={[styles.nav, !onPrevMonth && styles.navDisabled]}>‹</Text>
        </Pressable>
        <Text style={[styles.month, typography.bodyStrong]}>
          {new Date(`${start}T00:00:00Z`).toLocaleDateString("en-IN", {
            month: "long",
            year: "numeric",
            timeZone: "UTC",
          })}
        </Text>
        <Pressable
          onPress={onNextMonth}
          disabled={!onNextMonth}
          accessibilityRole="button"
          accessibilityLabel={t("calendar.nextMonth")}
          hitSlop={12}
        >
          <Text style={[styles.nav, !onNextMonth && styles.navDisabled]}>›</Text>
        </Pressable>
      </View>

      <View style={styles.week}>
        {WEEKDAY_KEYS.map((weekDay) => (
          <Text key={weekDay} style={[styles.weekday, typography.caption]}>
            {t(`calendar.weekdays.${weekDay}`)}
          </Text>
        ))}
      </View>

      <View style={styles.grid}>
        {cells.map((cell, index) => {
          if (!cell.date) return <View key={`empty-${index}`} style={styles.cell} />;
          const day = byDate.get(cell.date);
          const status = cell.date < today ? "past" : day?.status ?? "available";
          const style = STATUS_STYLE[status] ?? STATUS_STYLE.available;
          const disabled = status === "booked" || status === "past" || status === "held";
          const isStart = checkIn === cell.date;
          const isEnd = checkOut === cell.date;
          const inRange = !!(checkIn && checkOut && cell.date > checkIn && cell.date < checkOut);

          return (
            <Pressable
              key={cell.date}
              onPress={() => !disabled && onSelectDay(cell.date!)}
              disabled={disabled}
              accessibilityRole="button"
              accessibilityState={{ disabled, selected: isStart || isEnd }}
              accessibilityLabel={t("calendar.dayLabel", {
                date: cell.date,
                status: rangeOnly && status === "available"
                  ? t("calendar.unchecked")
                  : t(`calendar.statuses.${status}`, { defaultValue: status }),
              })}
              style={styles.cell}
            >
              <View
                style={[
                  styles.day,
                  { backgroundColor: inRange ? colors.brand[50] : style.bg },
                  (isStart || isEnd) && styles.daySelected,
                ]}
              >
                <Text
                  style={[
                    styles.dayText,
                    { color: style.fg },
                    (isStart || isEnd) && styles.dayTextSelected,
                  ]}
                >
                  {Number(cell.date.slice(-2))}
                </Text>
              </View>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.legend}>
        {rangeOnly ? (
          <Text style={[styles.legendLabel, typography.caption]}>{t("calendar.rangeOnly")}</Text>
        ) : (
          <>
            <LegendDot color={colors.ink.white} border={colors.ink[200]} label={t("calendar.legend.available")} />
            <LegendDot color={colors.ink[100]} border={colors.ink[200]} label={t("calendar.legend.booked")} />
            <LegendDot color={colors.warningBg} border={colors.warning} label={t("calendar.legend.held")} />
          </>
        )}
        <LegendDot color="transparent" border={colors.ink[100]} label={t("calendar.legend.past")} />
      </View>
    </View>
  );
}

function LegendDot({ color, border, label }: { color: string; border: string; label: string }) {
  return (
    <View style={styles.legendItem}>
      <View style={[styles.legendDot, { backgroundColor: color, borderColor: border }]} />
      <Text style={[styles.legendLabel, typography.caption]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.ink.white,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.ink[200],
    padding: spacing.md,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: spacing.sm,
  },
  nav: { color: colors.brand[700], fontSize: 26, lineHeight: 30, paddingHorizontal: spacing.sm },
  navDisabled: { color: colors.ink[200] },
  month: { color: colors.ink[900] },
  week: { flexDirection: "row", marginBottom: spacing.xs },
  weekday: { flex: 1, textAlign: "center", color: colors.ink[500] },
  grid: { flexDirection: "row", flexWrap: "wrap" },
  cell: { width: `${100 / 7}%`, aspectRatio: 1, alignItems: "center", justifyContent: "center", padding: 2 },
  day: {
    width: "100%",
    height: "100%",
    borderRadius: radius.sm,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "transparent",
  },
  daySelected: { backgroundColor: colors.brand[700], borderColor: colors.brand[700] },
  dayText: { ...typography.caption, color: colors.ink[900] },
  dayTextSelected: { color: colors.ink.white, fontWeight: "700" },
  legend: { flexDirection: "row", flexWrap: "wrap", gap: spacing.md, marginTop: spacing.sm },
  legendItem: { flexDirection: "row", alignItems: "center", gap: spacing.xs },
  legendDot: { width: 10, height: 10, borderRadius: 3, borderWidth: 1 },
  legendLabel: { color: colors.ink[500] },
});
