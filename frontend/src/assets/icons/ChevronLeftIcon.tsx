interface ChevronLeftIconProps {
  width?: number;
  height?: number;
  className?: string;
}

export function ChevronLeftIcon({ width = 16, height = 16, className }: Readonly<ChevronLeftIconProps>) {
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
      <polyline points="15 18 9 12 15 6" />
    </svg>
  );
}
