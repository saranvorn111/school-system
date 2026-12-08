"use client";

import { BookOpenIcon, ClockIcon, GraduationCapIcon, MapPinIcon, TimerIcon, UserIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { useT } from "@/components/i18n-provider";
import { EmptyState, PageHeader, QueryView, Section, StatCard } from "@/components/page";
import { useApiQuery } from "@/hooks/use-api";
import type { ApiData } from "@/lib/api/client";
import { DAYS } from "@/lib/format";
import type { studentTimetable } from "@/lib/services/student-portal";
import { cn } from "@/lib/utils";

type Timetable = ApiData<typeof studentTimetable>;
type Class = Timetable["sections"][number];

/** Height of one hour in the weekly grid, in pixels. */
const HOUR = 64;

// One colour per course, so the same course is easy to spot across the week.
const COLORS = [
  { block: "border-indigo-500 bg-indigo-500/10 hover:bg-indigo-500/15", text: "text-indigo-700 dark:text-indigo-300", dot: "bg-indigo-500" },
  { block: "border-emerald-500 bg-emerald-500/10 hover:bg-emerald-500/15", text: "text-emerald-700 dark:text-emerald-300", dot: "bg-emerald-500" },
  { block: "border-amber-500 bg-amber-500/10 hover:bg-amber-500/15", text: "text-amber-700 dark:text-amber-300", dot: "bg-amber-500" },
  { block: "border-rose-500 bg-rose-500/10 hover:bg-rose-500/15", text: "text-rose-700 dark:text-rose-300", dot: "bg-rose-500" },
  { block: "border-sky-500 bg-sky-500/10 hover:bg-sky-500/15", text: "text-sky-700 dark:text-sky-300", dot: "bg-sky-500" },
  { block: "border-violet-500 bg-violet-500/10 hover:bg-violet-500/15", text: "text-violet-700 dark:text-violet-300", dot: "bg-violet-500" },
  { block: "border-teal-500 bg-teal-500/10 hover:bg-teal-500/15", text: "text-teal-700 dark:text-teal-300", dot: "bg-teal-500" },
  { block: "border-orange-500 bg-orange-500/10 hover:bg-orange-500/15", text: "text-orange-700 dark:text-orange-300", dot: "bg-orange-500" },
] as const;
type Color = (typeof COLORS)[number];

/** "13:30" → minutes since midnight. */
const toMinutes = (time: string) => {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + (m || 0);
};

/** Monday = 1 … Sunday = 7, like `dayOfWeek` in the database. */
const isoDay = (date: Date) => ((date.getDay() + 6) % 7) + 1;

/** The current time, refreshed every minute (for "today" and the red "now" line). */
function useNow() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(timer);
  }, []);
  return now;
}

/** The next class from now, looking ahead through the week and wrapping to next week. */
function nextClass(classes: Class[], now: Date) {
  const today = isoDay(now);
  const minute = now.getHours() * 60 + now.getMinutes();
  const sorted = [...classes].sort((a, b) => a.dayOfWeek - b.dayOfWeek || toMinutes(a.startTime) - toMinutes(b.startTime));
  const upcoming = sorted.find((c) => c.dayOfWeek > today || (c.dayOfWeek === today && toMinutes(c.startTime) > minute)) ?? sorted[0];
  if (!upcoming) return null;
  const inDays = (upcoming.dayOfWeek - today + 7) % 7 || (toMinutes(upcoming.startTime) > minute ? 0 : 7);
  const when = inDays === 0 ? "Today" : inDays === 1 ? "Tomorrow" : DAYS[upcoming.dayOfWeek];
  return { ...upcoming, when };
}

export function TimetableView() {
  const t = useT();
  const now = useNow();
  const query = useApiQuery<Timetable>("/api/me/timetable");

  return (
    <QueryView query={query}>
      {({ term, sections }) => {
        const days = [1, 2, 3, 4, 5, 6, 7].filter((d) => d <= 5 || sections.some((s) => s.dayOfWeek === d));
        const credits = sections.reduce((n, s) => n + s.credits, 0);
        const minutes = sections.reduce((n, s) => n + toMinutes(s.endTime) - toMinutes(s.startTime), 0);
        const courseCodes = [...new Set(sections.map((s) => s.courseCode))].sort();
        const colorOf = (code: string) => COLORS[courseCodes.indexOf(code) % COLORS.length];
        const next = nextClass(sections, now);

        return (
          <>
            <PageHeader
              title={t("page.timetable.title")}
              description={term ? `${term.yearName} · ${term.name}` : "No active term."}
            />
            {sections.length === 0 ? (
              <Section>
                <EmptyState>You are not enrolled in any course this term.</EmptyState>
              </Section>
            ) : (
              <div className="space-y-6">
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                  <StatCard label="Courses" value={courseCodes.length} icon={BookOpenIcon} tone="indigo" />
                  <StatCard label="Credits" value={credits} icon={GraduationCapIcon} tone="emerald" />
                  <StatCard label="Hours per week" value={+(minutes / 60).toFixed(1)} icon={TimerIcon} tone="sky" />
                  <StatCard
                    label="Next class"
                    value={next ? <span className="text-2xl">{next.courseCode}</span> : "—"}
                    hint={next && `${next.when} · ${next.startTime}–${next.endTime}${next.room ? ` · ${next.room}` : ""}`}
                    icon={ClockIcon}
                    tone="amber"
                  />
                </div>

                <Section title="This week" flush>
                  <WeekGrid days={days} classes={sections} now={now} colorOf={colorOf} />
                  <DayList days={days} classes={sections} now={now} colorOf={colorOf} />
                </Section>

                <Section title="My courses this term" flush>
                  <ul className="divide-y">
                    {courseCodes.map((code) => {
                      const meetings = sections.filter((s) => s.courseCode === code);
                      const first = meetings[0];
                      const color = colorOf(code);
                      return (
                        <li key={code} className="flex flex-wrap items-center gap-x-6 gap-y-1 px-4 py-3">
                          <div className="flex min-w-56 flex-1 items-center gap-3">
                            <span className={cn("size-3 shrink-0 rounded-full", color.dot)} />
                            <div className="min-w-0">
                              <p className="font-semibold">{code}</p>
                              <p className="truncate text-sm text-muted-foreground">{first.courseTitle}</p>
                            </div>
                          </div>
                          <p className="text-sm text-muted-foreground">
                            {meetings.map((m) => `${DAYS[m.dayOfWeek].slice(0, 3)} ${m.startTime}–${m.endTime}`).join(", ")}
                          </p>
                          <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
                            <UserIcon className="size-3.5" />
                            {first.teacherName ?? "TBA"}
                          </p>
                          <p className="text-sm font-medium tabular-nums">{first.credits} credits</p>
                        </li>
                      );
                    })}
                  </ul>
                </Section>
              </div>
            )}
          </>
        );
      }}
    </QueryView>
  );
}

type GridProps = { days: number[]; classes: Class[]; now: Date; colorOf: (code: string) => Color };

/** Calendar-style week (wide screens): one column per day, classes placed by their time. */
function WeekGrid({ days, classes, now, colorOf }: GridProps) {
  const today = isoDay(now);
  // Show at least 8:00–17:00, widened to fit the earliest and latest class.
  const startHour = Math.min(8, ...classes.map((c) => Math.floor(toMinutes(c.startTime) / 60)));
  const endHour = Math.max(17, ...classes.map((c) => Math.ceil(toMinutes(c.endTime) / 60)));
  const hours = Array.from({ length: endHour - startHour + 1 }, (_, i) => startHour + i);
  const nowMinute = now.getHours() * 60 + now.getMinutes();
  const nowTop = ((nowMinute - startHour * 60) / 60) * HOUR;
  const showNow = nowMinute >= startHour * 60 && nowMinute <= endHour * 60;
  const columns = { gridTemplateColumns: `4rem repeat(${days.length}, minmax(0, 1fr))` };

  return (
    <div className="hidden lg:block">
      {/* Day names */}
      <div className="grid border-b" style={columns}>
        <div />
        {days.map((d) => (
          <div key={d} className={cn("border-l px-3 py-3 text-center", d === today && "bg-primary/5")}>
            <p className={cn("text-sm font-semibold", d === today && "text-primary")}>{DAYS[d]}</p>
            {d === today && <span className="mt-1 inline-block rounded-full bg-primary px-2 py-0.5 text-[11px] font-medium text-primary-foreground">Today</span>}
          </div>
        ))}
      </div>

      {/* Hours */}
      <div className="relative grid" style={{ ...columns, height: (endHour - startHour) * HOUR + 16 }}>
        {hours.map((h) => (
          <div key={h} className="pointer-events-none absolute inset-x-0" style={{ top: (h - startHour) * HOUR + 8 }}>
            <span className="absolute left-0 w-14 -translate-y-1/2 pr-2 text-right text-xs text-muted-foreground tabular-nums">
              {String(h).padStart(2, "0")}:00
            </span>
            <div className="ml-16 border-t border-dashed" />
          </div>
        ))}
        <div />
        {days.map((d) => (
          <div key={d} className={cn("relative border-l", d === today && "bg-primary/5")}>
            {classes
              .filter((c) => c.dayOfWeek === d)
              .map((c) => {
                const top = ((toMinutes(c.startTime) - startHour * 60) / 60) * HOUR + 8;
                const height = ((toMinutes(c.endTime) - toMinutes(c.startTime)) / 60) * HOUR;
                const color = colorOf(c.courseCode);
                return (
                  <div
                    key={c.id}
                    title={`${c.courseCode} ${c.courseTitle}\n${c.startTime}–${c.endTime} · ${c.room ?? "—"} · ${c.teacherName ?? "TBA"}`}
                    className={cn(
                      "absolute inset-x-1.5 overflow-hidden rounded-lg border-l-4 px-2.5 py-1.5 shadow-xs transition hover:z-10 hover:shadow-md",
                      color.block,
                    )}
                    style={{ top, height: Math.max(height - 4, 28) }}
                  >
                    <p className={cn("text-xs font-medium tabular-nums", color.text)}>
                      {c.startTime}–{c.endTime}
                    </p>
                    <p className="truncate text-sm font-semibold">{c.courseCode}</p>
                    {height >= 80 && <p className="truncate text-xs text-muted-foreground">{c.courseTitle}</p>}
                    {height >= 110 && (
                      <p className="mt-1 truncate text-xs text-muted-foreground">
                        {c.room ?? "—"} · {c.teacherName ?? "TBA"}
                      </p>
                    )}
                  </div>
                );
              })}
            {d === today && showNow && (
              <div className="pointer-events-none absolute inset-x-0 z-20 flex items-center" style={{ top: nowTop + 8 }}>
                <span className="-ml-1 size-2 rounded-full bg-red-500" />
                <span className="h-0.5 flex-1 bg-red-500" />
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

/** Agenda for phones and tablets: each day with its classes in order. */
function DayList({ days, classes, now, colorOf }: GridProps) {
  const today = isoDay(now);
  return (
    <ul className="divide-y lg:hidden">
      {days.map((d) => {
        const dayClasses = classes.filter((c) => c.dayOfWeek === d).sort((a, b) => toMinutes(a.startTime) - toMinutes(b.startTime));
        return (
          <li key={d} className={cn("px-4 py-4", d === today && "bg-primary/5")}>
            <p className={cn("mb-2 flex items-center gap-2 text-sm font-semibold", d === today && "text-primary")}>
              {DAYS[d]}
              {d === today && <span className="rounded-full bg-primary px-2 py-0.5 text-[11px] font-medium text-primary-foreground">Today</span>}
            </p>
            {dayClasses.length === 0 ? (
              <p className="text-sm text-muted-foreground">No classes</p>
            ) : (
              <div className="space-y-2">
                {dayClasses.map((c) => {
                  const color = colorOf(c.courseCode);
                  return (
                    <div key={c.id} className={cn("flex gap-4 rounded-lg border-l-4 px-3 py-2.5", color.block)}>
                      <div className={cn("w-12 shrink-0 text-sm font-semibold tabular-nums", color.text)}>
                        {c.startTime}
                        <p className="text-xs font-normal text-muted-foreground">{c.endTime}</p>
                      </div>
                      <div className="min-w-0">
                        <p className="font-semibold">
                          {c.courseCode} <span className="font-normal text-muted-foreground">· {c.courseTitle}</span>
                        </p>
                        <p className="mt-0.5 flex flex-wrap gap-x-3 text-xs text-muted-foreground">
                          <span className="flex items-center gap-1">
                            <MapPinIcon className="size-3" />
                            {c.room ?? "—"}
                          </span>
                          <span className="flex items-center gap-1">
                            <UserIcon className="size-3" />
                            {c.teacherName ?? "TBA"}
                          </span>
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
