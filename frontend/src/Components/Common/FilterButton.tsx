import { useState, useRef, useEffect } from "react";
import { Slider, DatePicker, ConfigProvider } from "antd";
import dayjs from "dayjs";
import { FilterIcon } from "../../assets/icons";
import styles from "./FilterButton.module.scss";

export interface FilterOption {
  label: string;
  value: string;
}

export interface FilterGroup {
  key: string;
  label: string;
  type?: "checkbox" | "date-range" | "number-range";
  options?: FilterOption[];
  prefix?: string;
  min?: number;
  max?: number;
  step?: number;
}

interface FilterButtonProps {
  filterGroups?: FilterGroup[];
  onFilterChange?: (activeFilters: Record<string, string[]>) => void;
}

const ANT_THEME = {
  token: {
    colorPrimary: "#4f46e5",
    colorPrimaryHover: "#4338ca",
    borderRadius: 6,
    fontSize: 13,
  },
} as const;

function countFilters(filters: Record<string, string[]>, groups: FilterGroup[]): number {
  return groups.reduce((sum, group) => {
    const vals = filters[group.key] ?? [];
    if (group.type === "date-range" || group.type === "number-range") {
      return sum + (vals.some((v) => v !== "") ? 1 : 0);
    }
    return sum + vals.length;
  }, 0);
}

const PANEL_CHROME_HEIGHT = 125; // header + footer + groups padding

export function FilterButton({ filterGroups = [], onFilterChange }: FilterButtonProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [pendingFilters, setPendingFilters] = useState<Record<string, string[]>>({});
  const [appliedFilters, setAppliedFilters] = useState<Record<string, string[]>>({});
  const [panelConfig, setPanelConfig] = useState<{ dir: "down" | "up"; groupsMaxHeight: number }>({
    dir: "down",
    groupsMaxHeight: 300,
  });
  const wrapperRef = useRef<HTMLDivElement>(null);

  const totalApplied = countFilters(appliedFilters, filterGroups);
  const pendingCount = countFilters(pendingFilters, filterGroups);

  useEffect(() => {
    function handleOutsideClick(e: MouseEvent) {
      const target = e.target as Element;
      if (wrapperRef.current && !wrapperRef.current.contains(target)) {
        // Ant Design portals (date picker calendar, etc.) render outside the wrapper
        // in document.body — don't close when the user clicks inside those.
        if (target.closest('[class*="ant-picker"]')) return;
        setIsOpen(false);
        setPendingFilters(appliedFilters);
      }
    }
    function handleEscape(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setIsOpen(false);
        setPendingFilters(appliedFilters);
      }
    }
    if (isOpen) {
      document.addEventListener("mousedown", handleOutsideClick);
      document.addEventListener("keydown", handleEscape);
    }
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [isOpen, appliedFilters]);

  const handleToggleOpen = () => {
    if (isOpen) {
      setIsOpen(false);
      setPendingFilters(appliedFilters);
    } else {
      if (wrapperRef.current) {
        const rect = wrapperRef.current.getBoundingClientRect();
        const spaceBelow = window.innerHeight - rect.bottom - 8;
        const spaceAbove = rect.top - 8;
        if (spaceBelow < spaceAbove && spaceBelow < PANEL_CHROME_HEIGHT + 80) {
          setPanelConfig({
            dir: "up",
            groupsMaxHeight: Math.max(80, Math.min(300, spaceAbove - PANEL_CHROME_HEIGHT)),
          });
        } else {
          setPanelConfig({
            dir: "down",
            groupsMaxHeight: Math.max(80, Math.min(300, spaceBelow - PANEL_CHROME_HEIGHT)),
          });
        }
      }
      setPendingFilters(appliedFilters);
      setIsOpen(true);
    }
  };

  const handleToggleOption = (groupKey: string, value: string) => {
    setPendingFilters((prev) => {
      const current = prev[groupKey] ?? [];
      const updated = current.includes(value)
        ? current.filter((v) => v !== value)
        : [...current, value];
      return { ...prev, [groupKey]: updated };
    });
  };

  const handleSliderChange = (groupKey: string, vals: [number, number]) => {
    setPendingFilters((prev) => ({
      ...prev,
      [groupKey]: [String(vals[0]), String(vals[1])],
    }));
  };

  const handleDateChange = (groupKey: string, dates: [dayjs.Dayjs | null, dayjs.Dayjs | null] | null) => {
    setPendingFilters((prev) => ({
      ...prev,
      [groupKey]: [
        dates?.[0]?.format("YYYY-MM-DD") ?? "",
        dates?.[1]?.format("YYYY-MM-DD") ?? "",
      ],
    }));
  };

  const handleApply = () => {
    const cleaned = Object.fromEntries(
      Object.entries(pendingFilters).filter(([, vals]) =>
        vals.some((v) => v !== "" && v.length > 0)
      )
    );
    setAppliedFilters(cleaned);
    onFilterChange?.(cleaned);
    setIsOpen(false);
  };

  const handleClearAll = () => {
    setPendingFilters({});
    setAppliedFilters({});
    onFilterChange?.({});
    setIsOpen(false);
  };

  const isChecked = (groupKey: string, value: string) =>
    (pendingFilters[groupKey] ?? []).includes(value);

  const getSliderValue = (groupKey: string, group: FilterGroup): [number, number] => {
    const raw = pendingFilters[groupKey] ?? ["", ""];
    return [
      raw[0] !== "" ? Number(raw[0]) : (group.min ?? 0),
      raw[1] !== "" ? Number(raw[1]) : (group.max ?? 10000),
    ];
  };

  const getDateValue = (groupKey: string): [dayjs.Dayjs, dayjs.Dayjs] | null => {
    const raw = pendingFilters[groupKey] ?? ["", ""];
    if (!raw[0] && !raw[1]) return null;
    const from = raw[0] ? dayjs(raw[0]) : null;
    const to = raw[1] ? dayjs(raw[1]) : null;
    if (from && to) return [from, to];
    return null;
  };

  return (
    <div className={styles.wrapper} ref={wrapperRef}>
      <button
        className={`${styles.filterButton} ${isOpen ? styles.open : ""} ${totalApplied > 0 && !isOpen ? styles.hasFilters : ""}`}
        aria-label="Filter"
        aria-expanded={isOpen}
        onClick={handleToggleOpen}
      >
        <FilterIcon />
        {totalApplied > 0 && (
          <span className={styles.badge}>{totalApplied}</span>
        )}
      </button>

      {isOpen && filterGroups.length > 0 && (
        <ConfigProvider theme={ANT_THEME}>
          <div
            className={`${styles.panel} ${panelConfig.dir === "up" ? styles.panelUp : ""}`}
            role="dialog"
            aria-label="Filter options"
          >
            <div className={styles.panelHeader}>
              <span className={styles.panelTitle}>Filters</span>
              {totalApplied > 0 && (
                <button className={styles.clearAll} onClick={handleClearAll}>
                  Clear all
                </button>
              )}
            </div>

            <div className={styles.groups} style={{ maxHeight: `${panelConfig.groupsMaxHeight}px` }}>
              {filterGroups.map((group) => (
                <div key={group.key} className={styles.group}>
                  <div className={styles.groupLabel}>{group.label}</div>

                  {(!group.type || group.type === "checkbox") && group.options && (
                    <div className={styles.options}>
                      {group.options.map((opt) => (
                        <label key={opt.value} className={styles.optionLabel}>
                          <input
                            type="checkbox"
                            className={styles.hiddenCheckbox}
                            checked={isChecked(group.key, opt.value)}
                            onChange={() => handleToggleOption(group.key, opt.value)}
                          />
                          <span className={styles.checkmark} />
                          <span className={styles.optionText}>{opt.label}</span>
                        </label>
                      ))}
                    </div>
                  )}

                  {group.type === "date-range" && (
                    <DatePicker.RangePicker
                      size="small"
                      style={{ width: "100%" }}
                      value={getDateValue(group.key)}
                      onChange={(dates) =>
                        handleDateChange(
                          group.key,
                          dates as [dayjs.Dayjs | null, dayjs.Dayjs | null] | null
                        )
                      }
                    />
                  )}

                  {group.type === "number-range" && (
                    <div className={styles.sliderWrapper}>
                      <Slider
                        range
                        min={group.min ?? 0}
                        max={group.max ?? 10000}
                        step={group.step ?? 1}
                        value={getSliderValue(group.key, group)}
                        onChange={(vals) => handleSliderChange(group.key, vals as [number, number])}
                        tooltip={{
                          formatter: (val) =>
                            group.prefix
                              ? `${group.prefix}${val?.toLocaleString()}`
                              : val?.toLocaleString(),
                        }}
                      />
                      <div className={styles.sliderBounds}>
                        <span>
                          {group.prefix}{(group.min ?? 0).toLocaleString()}
                        </span>
                        <span>
                          {group.prefix}{(group.max ?? 10000).toLocaleString()}
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>

            <div className={styles.panelFooter}>
              <button className={styles.applyButton} onClick={handleApply}>
                {pendingCount > 0 ? `Apply (${pendingCount})` : "Apply"}
              </button>
            </div>
          </div>
        </ConfigProvider>
      )}
    </div>
  );
}
