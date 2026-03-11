import { useMemo } from "react";
import { format, startOfWeek, addDays, isToday, isSameDay } from "date-fns";
import { ptBR } from "date-fns/locale";
import { cn } from "@/lib/utils";
import { type Appointment } from "@/lib/appointments";

interface WeeklyCalendarProps {
  selectedDate: Date;
  onSelectDate: (date: Date) => void;
  appointments: Appointment[];
}

export function WeeklyCalendar({ selectedDate, onSelectDate, appointments }: WeeklyCalendarProps) {
  const weekDays = useMemo(() => {
    const start = startOfWeek(selectedDate, { weekStartsOn: 1 });
    return Array.from({ length: 7 }, (_, i) => addDays(start, i));
  }, [selectedDate]);

  const getCount = (date: Date) =>
    appointments.filter((a) => a.date === format(date, "yyyy-MM-dd")).length;

  return (
    <div className="flex gap-1.5 overflow-x-auto pb-2">
      {weekDays.map((day) => {
        const selected = isSameDay(day, selectedDate);
        const today = isToday(day);
        const count = getCount(day);

        return (
          <button
            key={day.toISOString()}
            onClick={() => onSelectDate(day)}
            className={cn(
              "flex flex-col items-center gap-1 rounded-xl px-3 py-2.5 min-w-[52px] transition-all",
              selected
                ? "gradient-primary text-primary-foreground shadow-md"
                : today
                ? "bg-accent text-accent-foreground"
                : "bg-card text-card-foreground hover:bg-accent"
            )}
          >
            <span className="text-[10px] font-medium uppercase tracking-wider opacity-80">
              {format(day, "EEE", { locale: ptBR })}
            </span>
            <span className="text-lg font-bold">{format(day, "d")}</span>
            {count > 0 && (
              <span
                className={cn(
                  "text-[10px] font-semibold rounded-full px-1.5 py-0.5 min-w-[18px] text-center",
                  selected ? "bg-primary-foreground/20 text-primary-foreground" : "bg-primary/10 text-primary"
                )}
              >
                {count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
