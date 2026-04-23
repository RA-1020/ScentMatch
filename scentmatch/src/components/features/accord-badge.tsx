interface AccordBadgeProps {
  name: string;
  colorHex: string;
}

function hexToRgba(hex: string, alpha: number): string {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function AccordBadge({ name, colorHex }: AccordBadgeProps) {
  return (
    <span
      className="inline-flex items-center rounded-md px-2.5 py-1 font-sans text-xs font-medium"
      style={{
        background: hexToRgba(colorHex, 0.15),
        border: `1px solid ${hexToRgba(colorHex, 0.40)}`,
        color: colorHex,
      }}
    >
      {name}
    </span>
  );
}
