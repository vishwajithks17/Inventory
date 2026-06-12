interface AdminIconProps {
  width?: number;
  height?: number;
  className?: string;
}

export function AdminIcon({ width = 16, height = 16, className }: Readonly<AdminIconProps>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={width}
      height={height}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <circle cx="12" cy="12" r="3"/>
      <path d="M12 1v6m0 6v6m5.66-13.66l-4.24 4.24m-2.83 2.83l-4.24 4.24m16.49-4.24l-4.24-4.24m-2.83-2.83l-4.24-4.24"/>
    </svg>
  );
}
