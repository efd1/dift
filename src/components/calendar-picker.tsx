import type { DateRange } from "react-day-picker";
import { Calendar } from "@/components/ui/calendar";

type CalendarPickerProps = {
  dateRange?: DateRange | undefined;
  onSelect?: (range: DateRange | undefined) => void;
};

export default function CalendarPicker({
  dateRange,
  onSelect,
}: CalendarPickerProps) {
  return (
    <div className="flex flex-col gap-4">
      <Calendar
        captionLayout="dropdown"
        className="rounded-lg border shadow-sm"
        defaultMonth={dateRange?.from}
        mode="range"
        numberOfMonths={2}
        onSelect={onSelect}
        selected={dateRange}
      />
    </div>
  );
}
