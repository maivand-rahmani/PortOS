import { cn } from "@/shared/lib";

type CalculatorDisplayProps = {
  expression: string;
  error: string | null;
};

export function CalculatorDisplay({ expression, error }: CalculatorDisplayProps) {
  const shown = expression.replaceAll("*", "×").replaceAll("/", "÷").replaceAll("-", "−");

  return (
    <div className="flex min-h-0 flex-1 flex-col justify-end px-4 pb-1 text-right text-white" aria-live="polite">
      {error ? <p className="text-[12px] text-[#ff9f0a]">{error}</p> : null}
      <p
        className={cn(
          "overflow-hidden text-ellipsis whitespace-nowrap font-light [direction:rtl] landscape:phone:!text-[22px]",
          shown.length > 9 ? "text-[28px]" : "text-[48px]",
        )}
      >
        <bdi>{shown}</bdi>
      </p>
    </div>
  );
}
