import React, { useState, useEffect, useLayoutEffect, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { SearchBar, FilterButton } from "./index";
import type { FilterGroup } from "./FilterButton";
import { MoreVerticalIcon, ChevronLeftIcon, ChevronRightIcon } from "../../assets/icons";
import styles from "./DataTable.module.scss";

export interface Column<T> {
  header: string;
  accessor: keyof T | ((row: T) => ReactNode);
  render?: (value: any, row: T) => ReactNode;
}

interface ExternalPagination {
  page: number;
  hasMore: boolean;
  onPageChange: (page: number) => void;
}

interface DataTableProps<T> {
  title: string;
  subtitle: string;
  columns: Column<T>[];
  data: T[];
  renderMenu?: (row: T, closeMenu: () => void) => ReactNode;
  searchPlaceholder?: string;
  itemsPerPage?: number;
  getRowKey: (row: T) => string;
  filterGroups?: FilterGroup[];
  onSearch?: (query: string) => void;
  searchMode?: "instant" | "enter";
  onFilterChange?: (filters: Record<string, string[]>) => void;
  externalPagination?: ExternalPagination;
  renderExpanded?: (row: T) => ReactNode;
}

export function DataTable<T>({
  title,
  subtitle,
  columns,
  data,
  renderMenu,
  searchPlaceholder = "Search...",
  itemsPerPage = 5,
  getRowKey,
  filterGroups,
  onSearch,
  searchMode = "instant",
  onFilterChange,
  externalPagination,
  renderExpanded,
}: Readonly<DataTableProps<T>>) {
  const [searchQuery, setSearchQuery] = useState("");
  const [inputQuery, setInputQuery] = useState("");
  const [activeFilters, setActiveFilters] = useState<Record<string, string[]>>({});
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [menuPos, setMenuPos] = useState<{ top: number; right: number; buttonTop: number } | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const menuPosRef = useRef(menuPos);
  menuPosRef.current = menuPos;
  const [currentPage, setCurrentPage] = useState(1);
  const [expandedRowKey, setExpandedRowKey] = useState<string | null>(null);

  useEffect(() => {
    if (!openMenuId) return;
    const close = () => { setOpenMenuId(null); setMenuPos(null); };
    document.addEventListener("click", close);
    document.addEventListener("scroll", close, true);
    return () => {
      document.removeEventListener("click", close);
      document.removeEventListener("scroll", close, true);
    };
  }, [openMenuId]);

  useLayoutEffect(() => {
    if (!menuRef.current || !menuPosRef.current) return;
    const { height, bottom } = menuRef.current.getBoundingClientRect();
    if (bottom > window.innerHeight) {
      const correctedTop = menuPosRef.current.buttonTop - height - 4;
      setMenuPos(prev => prev && { ...prev, top: Math.max(4, correctedTop) });
    }
  }, [openMenuId]);

  useEffect(() => {
    setExpandedRowKey(null);
  }, [currentPage, data, renderExpanded]);

  const handleFilterChange = (filters: Record<string, string[]>) => {
    setActiveFilters(filters);
    setCurrentPage(1);
    onFilterChange?.(filters);
  };

  const filteredData = data.filter((row) => {
    const matchesSearch =
      onSearch != null ||
      searchQuery === "" ||
      columns.some((col) => {
        if (typeof col.accessor === "function") return false;
        const value = row[col.accessor];
        return String(value ?? "").toLowerCase().includes(searchQuery.toLowerCase());
      });

    const matchesFilters = onFilterChange != null || Object.entries(activeFilters).every(([key, values]) => {
      if (values.length === 0) return true;
      const rowValue = (row as Record<string, unknown>)[key];
      const group = filterGroups?.find((g) => g.key === key);

      if (group?.type === "date-range") {
        const [from, to] = values;
        const rowDate = String(rowValue ?? "");
        if (from && from !== "" && rowDate < from) return false;
        if (to && to !== "" && rowDate > to) return false;
        return true;
      }

      if (group?.type === "number-range") {
        const [min, max] = values;
        const rowNum = Number(rowValue ?? 0);
        if (min !== "" && !isNaN(Number(min)) && rowNum < Number(min)) return false;
        if (max !== "" && !isNaN(Number(max)) && rowNum > Number(max)) return false;
        return true;
      }

      return values.includes(String(rowValue ?? ""));
    });

    return matchesSearch && matchesFilters;
  });

  // Pagination logic
  const totalPages = Math.ceil(filteredData.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const currentData = externalPagination ? filteredData : filteredData.slice(startIndex, endIndex);

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  const handlePrevious = () => {
    if (currentPage > 1) {
      setCurrentPage(currentPage - 1);
    }
  };

  const handleNext = () => {
    if (currentPage < totalPages) {
      setCurrentPage(currentPage + 1);
    }
  };

  const getCellValue = (row: T, column: Column<T>) => {
    if (typeof column.accessor === "function") {
      return column.accessor(row);
    }
    return row[column.accessor];
  };

  return (
    <>
    <div className={styles.dataTable}>
      <div className={styles.header}>
        <div className={styles.titleSection}>
          <h2 className={styles.title}>{title}</h2>
          <p className={styles.subtitle}>{subtitle}</p>
        </div>
        <div className={styles.controls}>
          <SearchBar
            searchQuery={searchMode === "enter" ? inputQuery : searchQuery}
            onSearchChange={(q) => {
              if (searchMode === "enter") {
                setInputQuery(q);
              } else {
                setSearchQuery(q);
                setCurrentPage(1);
                onSearch?.(q);
              }
            }}
            onCommit={searchMode === "enter" ? (q) => {
              setSearchQuery(q);
              setCurrentPage(1);
              onSearch?.(q);
            } : undefined}
            placeholder={searchPlaceholder}
          />
          <FilterButton filterGroups={filterGroups} onFilterChange={handleFilterChange} />
        </div>
      </div>

      <div className={styles.tableContainer}>
        <table className={styles.table}>
          <thead>
            <tr>
              {renderExpanded && <th className={styles.chevronCell} />}
              {columns.map((column, index) => (
                <th key={index}>{column.header}</th>
              ))}
              {renderMenu && <th />}
            </tr>
          </thead>
          <tbody>
            {currentData.map((row) => {
              const rowKey = getRowKey(row);
              const isExpanded = expandedRowKey === rowKey;
              const colSpan =
                columns.length +
                (renderExpanded ? 1 : 0) +
                (renderMenu ? 1 : 0);

              return (
                <React.Fragment key={rowKey}>
                  <tr>
                    {renderExpanded && (
                      <td className={styles.chevronCell}>
                        <button
                          className={`${styles.chevronButton} ${isExpanded ? styles.expanded : ""}`}
                          aria-label={isExpanded ? "Collapse row" : "Expand row"}
                          onClick={() =>
                            setExpandedRowKey(isExpanded ? null : rowKey)
                          }
                        >
                          <ChevronRightIcon />
                        </button>
                      </td>
                    )}
                    {columns.map((column, index) => {
                      const value = getCellValue(row, column);
                      return (
                        <td key={index}>
                          {column.render ? column.render(value, row) : String(value ?? "")}
                        </td>
                      );
                    })}
                    {renderMenu && (
                      <td>
                        <div className={styles.menuWrapper}>
                          <button
                            className={styles.menuButton}
                            aria-label="Row actions"
                            onClick={(e) => {
                              e.stopPropagation();
                              if (openMenuId === rowKey) {
                                setOpenMenuId(null);
                                setMenuPos(null);
                              } else {
                                const rect = e.currentTarget.getBoundingClientRect();
                                setMenuPos({
                                  top: rect.bottom + 4,
                                  right: window.innerWidth - rect.right,
                                  buttonTop: rect.top,
                                });
                                setOpenMenuId(rowKey);
                              }
                            }}
                          >
                            <MoreVerticalIcon />
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                  {renderExpanded && isExpanded && (
                    <tr className={styles.expandedRow}>
                      <td colSpan={colSpan} className={styles.expandedCell}>
                        <div className={styles.expandedContent}>
                          {renderExpanded(row)}
                        </div>
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              );
            })}
          </tbody>
        </table>

        {filteredData.length === 0 && (
          <div className={styles.emptyState}>
            {data.length === 0 ? (
              <p className={styles.emptyMessage}>No entries found.</p>
            ) : (
              <p className={styles.emptyMessage}>
                No results match your search or filters.
              </p>
            )}
          </div>
        )}
      </div>

      {externalPagination ? (
        <div className={styles.pagination}>
          <button
            className={styles.paginationButton}
            onClick={() => externalPagination.onPageChange(externalPagination.page - 1)}
            disabled={externalPagination.page === 0}
          >
            <ChevronLeftIcon />
            Previous
          </button>
          <span className={styles.pageInfo}>Page {externalPagination.page + 1}</span>
          <button
            className={styles.paginationButton}
            onClick={() => externalPagination.onPageChange(externalPagination.page + 1)}
            disabled={!externalPagination.hasMore}
          >
            Next
            <ChevronRightIcon />
          </button>
        </div>
      ) : filteredData.length > 0 && (
        <div className={styles.pagination}>
          <button
            className={styles.paginationButton}
            onClick={handlePrevious}
            disabled={currentPage === 1}
          >
            <ChevronLeftIcon />
            Previous
          </button>

          <div className={styles.pageNumbers}>
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
              <button
                key={page}
                className={`${styles.pageButton} ${
                  currentPage === page ? styles.active : ""
                }`}
                onClick={() => handlePageChange(page)}
              >
                {page}
              </button>
            ))}
          </div>

          <button
            className={styles.paginationButton}
            onClick={handleNext}
            disabled={currentPage === totalPages}
          >
            Next
            <ChevronRightIcon />
          </button>
        </div>
      )}
    </div>

    {openMenuId && menuPos && renderMenu && (() => {
      const activeRow = currentData.find((r) => getRowKey(r) === openMenuId);
      if (!activeRow) return null;
      return createPortal(
        <div
          ref={menuRef}
          className={styles.dropdownMenu}
          style={{ position: "fixed", top: menuPos.top, right: menuPos.right }}
          onClick={(e) => e.stopPropagation()}
        >
          {renderMenu(activeRow, () => { setOpenMenuId(null); setMenuPos(null); })}
        </div>,
        document.body
      );
    })()}
    </>
  );
}
