interface PriceTagProps {
  currency: string;
  amount: number;
  size: number;
  textSize?: "sm" | "md" | "lg";
}

const sizeStyles = {
  sm: "text-xs",
  md: "text-sm",
  lg: "text-base font-semibold",
};

export function PriceTag({ currency, amount, size, textSize = "md" }: PriceTagProps) {
  return (
    <span className={`font-sans ${sizeStyles[textSize]} text-plum-50`}>
      {amount} {currency} / {size}ml
    </span>
  );
}
