interface ChevronRightIconProps {
  width?: number;
  height?: number;
  className?: string;
}

export function ChevronRightIcon({ width = 16, height = 16, className }: Readonly<ChevronRightIconProps>) {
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
      <polyline points="9 18 15 12 9 6" />
    </svg>
  );
}
