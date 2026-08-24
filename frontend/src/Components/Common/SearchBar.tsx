import { SearchIcon } from "../../assets/icons";
import styles from "./SearchBar.module.scss";

interface SearchBarProps {
  searchQuery: string;
  onSearchChange: (query: string) => void;
  onCommit?: (query: string) => void;
  placeholder?: string;
}

export function SearchBar({
  searchQuery,
  onSearchChange,
  onCommit,
  placeholder = "Search products...",
}: SearchBarProps) {
  return (
    <div className={styles.searchBar}>
      {onCommit ? (
        <button
          type="button"
          className={styles.searchIconButton}
          onClick={() => onCommit(searchQuery)}
          aria-label="Search"
        >
          <SearchIcon />
        </button>
      ) : (
        <SearchIcon className={styles.searchIcon} />
      )}
      <input
        type="text"
        placeholder={placeholder}
        value={searchQuery}
        onChange={(e) => onSearchChange(e.target.value)}
        onKeyDown={onCommit ? (e) => { if (e.key === "Enter") onCommit(searchQuery); } : undefined}
        className={styles.searchInput}
      />
    </div>
  );
}
