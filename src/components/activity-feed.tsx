import { format } from "date-fns";
import { CalendarIcon, Filter, Search, X } from "lucide-react";
import {
  createParser,
  parseAsArrayOf,
  parseAsString,
  useQueryState,
  useQueryStates,
} from "nuqs";
import { useMemo } from "react";
import type { DateRange } from "react-day-picker";
import CalendarPicker from "@/components/calendar-picker";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import data from "@/data.json";

const uniqueTypes = Array.from(new Set(data.map((item) => item.type)));
const uniqueStatuses = Array.from(new Set(data.map((item) => item.status)));
const uniqueSubjects = Array.from(new Set(data.map((item) => item.subject)));

const highlightText = (text: string, query: string) => {
  if (!query.trim()) {
    return text;
  }

  const escapedQuery = query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const regex = new RegExp(`(${escapedQuery})`, "gi");
  const parts = text.split(regex);
  const queryLower = query.toLowerCase();

  return (
    <>
      {parts.map((part, index) => {
        const key = `${part}-${index}`;

        return part.toLowerCase() === queryLower ? (
          <mark
            className="rounded bg-yellow-200 px-0.5 dark:bg-yellow-900/50"
            key={key}
          >
            {part}
          </mark>
        ) : (
          <span key={key}>{part}</span>
        );
      })}
    </>
  );
};

const getStatusVariant = (
  status: string
): "success" | "default" | "destructive" | "outline" => {
  switch (status.toUpperCase()) {
    case "COMPLETED":
      return "success";
    case "FAILED":
      return "destructive";
    case "IN_PROGRESS":
      return "default";
    default:
      return "outline";
  }
};

const parseAsDateRange = createParser({
  parse(value) {
    if (!value || value.trim() === "") {
      return null;
    }
    try {
      const [fromStr, toStr] = value.split("|");
      const from = fromStr ? new Date(fromStr) : undefined;
      const to = toStr ? new Date(toStr) : undefined;
      const hasDateRange = from || to;
      if (!hasDateRange) {
        return null;
      }
      return { from, to } as DateRange;
    } catch {
      return null;
    }
  },
  serialize(value: DateRange | null): string {
    if (!value) {
      return "";
    }
    const hasDateRange = value.from || value.to;
    if (!hasDateRange) {
      return "";
    }
    const from = value.from?.toISOString() || "";
    const to = value.to?.toISOString() || "";
    return `${from}|${to}`;
  },
});

function ActivityFeed() {
  const [searchQuery, setSearchQuery] = useQueryState(
    "search",
    parseAsString.withDefault("")
  );
  const [filters, setFilters] = useQueryStates({
    type: parseAsArrayOf(parseAsString).withDefault([]),
    status: parseAsArrayOf(parseAsString).withDefault([]),
    subject: parseAsArrayOf(parseAsString).withDefault([]),
  });
  const [dateRange, setDateRange] = useQueryState("date", parseAsDateRange);

  const matchesFilter = (activeFilterValues: string[], value: string) =>
    activeFilterValues.length === 0 || activeFilterValues.includes(value);

  const matchesDateFilter = (activity: (typeof data)[0]) => {
    const hasDateRange = dateRange?.from || dateRange?.to;
    if (!hasDateRange) {
      return true;
    }

    const activityDate = new Date(activity.createdAt);

    if (dateRange.from) {
      const fromDate = new Date(dateRange.from);
      if (activityDate < fromDate) {
        return false;
      }
    }

    if (dateRange.to) {
      const toDate = new Date(dateRange.to);
      if (activityDate > toDate) {
        return false;
      }
    }

    return true;
  };

  const matchesSearchQuery = (activity: (typeof data)[0]) => {
    if (!searchQuery.trim()) {
      return true;
    }

    const query = searchQuery.toLowerCase();
    const searchableFields = [
      activity.user.name,
      activity.description,
      activity.type,
      activity.status,
      activity.subject,
      activity.supportTicket,
    ];

    return searchableFields.some((field) =>
      field?.toLowerCase().includes(query)
    );
  };

  const filteredActivities = data
    .filter(
      (activity) =>
        matchesFilter(filters.type, activity.type) &&
        matchesFilter(filters.status, activity.status) &&
        matchesFilter(filters.subject, activity.subject) &&
        matchesDateFilter(activity) &&
        matchesSearchQuery(activity)
    )
    .sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );

  const dateFilterLabel = useMemo(() => {
    const hasDateRange = dateRange?.from || dateRange?.to;
    if (!hasDateRange) {
      return null;
    }

    const fromStr = dateRange.from
      ? format(dateRange.from, "MMM d, yyyy")
      : "...";
    const toStr = dateRange.to ? format(dateRange.to, "MMM d, yyyy") : "...";

    return {
      category: "date",
      value: `${dateRange.from?.toISOString() || ""}-${dateRange.to?.toISOString() || ""}`,
      label: `${fromStr} - ${toStr}`,
    };
  }, [dateRange]);

  const activeFilters = useMemo(() => {
    const activeFiltersList = Object.entries(filters).flatMap(
      ([category, values]) =>
        values.map((value) => ({
          category,
          value,
          label: value,
        }))
    );

    if (dateFilterLabel) {
      activeFiltersList.push(dateFilterLabel);
    }

    return activeFiltersList;
  }, [filters, dateFilterLabel]);

  const removeFilter = (
    category: "type" | "status" | "subject" | "date",
    value: string
  ) => {
    if (category === "date") {
      setDateRange(null);
      return;
    }
    setFilters({
      [category]: filters[category].filter((item) => item !== value),
    });
  };

  const toggleFilter = (
    category: "type" | "status" | "subject",
    value: string
  ) => {
    const currentFilters = filters[category];
    const newFilters = currentFilters.includes(value)
      ? currentFilters.filter((item) => item !== value)
      : [...currentFilters, value];
    setFilters({ [category]: newFilters });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3">
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="-translate-y-1/2 absolute top-1/2 left-3 size-4 text-muted-foreground" />
            <Input
              className="pl-10"
              onChange={(e) => {
                setSearchQuery(e.target.value || null);
              }}
              placeholder="Search activities by user, description, type, status, subject, or ticket..."
              type="text"
              value={searchQuery}
            />
          </div>

          <Popover>
            <PopoverTrigger asChild>
              <Button
                size="lg"
                variant={
                  filters.type.length > 0 ||
                  filters.status.length > 0 ||
                  filters.subject.length > 0
                    ? "default"
                    : "outline"
                }
              >
                <Filter className="size-4" />
                Filters
                {(filters.type.length > 0 ||
                  filters.status.length > 0 ||
                  filters.subject.length > 0) && (
                  <Badge
                    className="ml-1 rounded-full px-1.5 py-0 text-xs"
                    variant="secondary"
                  >
                    {filters.type.length +
                      filters.status.length +
                      filters.subject.length}
                  </Badge>
                )}
              </Button>
            </PopoverTrigger>
            <PopoverContent align="start" className="w-80">
              <div className="space-y-6">
                <div>
                  <h3 className="mb-3 font-semibold text-sm">Type</h3>
                  <div className="space-y-2">
                    {uniqueTypes.map((type) => (
                      <label
                        className="flex cursor-pointer items-center gap-2 text-sm"
                        key={type}
                      >
                        <input
                          checked={filters.type.includes(type)}
                          className="size-4 rounded border-input"
                          onChange={() => {
                            toggleFilter("type", type);
                          }}
                          type="checkbox"
                        />
                        <span>{type}</span>
                      </label>
                    ))}
                  </div>
                </div>
                <div>
                  <h3 className="mb-3 font-semibold text-sm">Status</h3>
                  <div className="space-y-2">
                    {uniqueStatuses.map((status) => (
                      <label
                        className="flex cursor-pointer items-center gap-2 text-sm"
                        key={status}
                      >
                        <input
                          checked={filters.status.includes(status)}
                          className="size-4 rounded border-input"
                          onChange={() => {
                            toggleFilter("status", status);
                          }}
                          type="checkbox"
                        />
                        <span>{status}</span>
                      </label>
                    ))}
                  </div>
                </div>
                <div>
                  <h3 className="mb-3 font-semibold text-sm">Subject</h3>
                  <div className="space-y-2">
                    {uniqueSubjects.map((subject) => (
                      <label
                        className="flex cursor-pointer items-center gap-2 text-sm"
                        key={subject}
                      >
                        <input
                          checked={filters.subject.includes(subject)}
                          className="size-4 rounded border-input"
                          onChange={() => {
                            toggleFilter("subject", subject);
                          }}
                          type="checkbox"
                        />
                        <span>{subject}</span>
                      </label>
                    ))}
                  </div>
                </div>
              </div>
            </PopoverContent>
          </Popover>

          <Popover>
            <PopoverTrigger asChild>
              <Button
                size="lg"
                variant={
                  dateRange?.from || dateRange?.to ? "default" : "outline"
                }
              >
                <CalendarIcon className="size-4" />
                Date
              </Button>
            </PopoverTrigger>
            <PopoverContent align="start" className="w-auto p-0">
              <CalendarPicker
                dateRange={dateRange ?? undefined}
                onSelect={(range) => {
                  setDateRange((range ?? null) as DateRange | null);
                }}
              />
            </PopoverContent>
          </Popover>
        </div>

        {activeFilters.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {activeFilters.map((filter) => (
              <Badge
                className="gap-1 pr-1"
                key={`${filter.category}-${filter.value}`}
                variant="secondary"
              >
                <span className="font-medium text-xs">
                  {filter.category}: {filter.label}
                </span>
                <button
                  className="cursor-pointer rounded-full hover:bg-background/20"
                  onClick={() => {
                    removeFilter(
                      filter.category as "type" | "status" | "subject" | "date",
                      filter.value
                    );
                  }}
                  type="button"
                >
                  <X className="size-3" />
                </button>
              </Badge>
            ))}
          </div>
        )}
      </div>

      {filteredActivities.length === 0 ? (
        <div className="py-8 text-center text-muted-foreground">
          No activities found matching your search.
        </div>
      ) : (
        filteredActivities.map((activity) => (
          <Card className="transition-shadow hover:shadow-md" key={activity.id}>
            <CardHeader className="pb-3">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="flex flex-col">
                    <span className="font-semibold text-foreground">
                      {highlightText(activity.user.name, searchQuery)}
                    </span>
                    <span className="text-muted-foreground text-xs">
                      {new Date(activity.createdAt).toLocaleString()}
                    </span>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge className="text-xs" variant="outline">
                    {highlightText(activity.type, searchQuery)}
                  </Badge>
                  <Badge
                    className="text-xs"
                    variant={getStatusVariant(activity.status)}
                  >
                    {highlightText(activity.status, searchQuery)}
                  </Badge>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-2">
              <div className="flex items-center gap-2">
                <span className="font-medium text-foreground text-sm">
                  {highlightText(activity.subject, searchQuery)}
                </span>
                {activity.supportTicket && (
                  <Badge className="text-xs" variant="secondary">
                    {highlightText(activity.supportTicket, searchQuery)}
                  </Badge>
                )}
              </div>
              <p className="text-muted-foreground text-sm">
                {highlightText(activity.description, searchQuery)}
              </p>
            </CardContent>
          </Card>
        ))
      )}
    </div>
  );
}

export default ActivityFeed;
