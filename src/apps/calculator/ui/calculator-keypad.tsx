import { cn } from "@/shared/lib";

type Key = { value: string; label: string; tone: "function" | "digit" | "operator" };

const fn = (value: string, label = value): Key => ({ value, label, tone: "function" });
const digit = (value: string): Key => ({ value, label: value, tone: "digit" });
const op = (value: string, label = value): Key => ({ value, label, tone: "operator" });

const KEYS: Key[] = [
  fn("AC"), fn("("), fn(")"), op("/", "÷"),
  digit("7"), digit("8"), digit("9"), op("*", "×"),
  digit("4"), digit("5"), digit("6"), op("-", "−"),
  digit("1"), digit("2"), digit("3"), op("+"),
  fn("%"), digit("0"), digit("."), op("="),
];

const TONES = {
  function: "bg-calc-function",
  digit: "bg-calc-digit",
  operator: "bg-calc-operator text-[24px]",
};

export function CalculatorKeypad({ onKey }: { onKey: (value: string) => void }) {
  return (
    <div className="mx-auto grid w-full max-w-[420px] grid-cols-4 grid-rows-5 gap-2 px-2.5 pb-2.5 pt-1 landscape:phone:gap-1">
      {KEYS.map((key) => (
        <button
          key={key.value}
          type="button"
          tabIndex={-1}
          onClick={() => onKey(key.value)}
          className={cn(
            "aspect-square w-full landscape:phone:aspect-auto landscape:phone:h-9 rounded-full text-[19px] text-white shadow-[inset_0_0.5px_0_rgba(255,255,255,0.28)] active:brightness-150",
            TONES[key.tone],
          )}
        >
          {key.label}
        </button>
      ))}
    </div>
  );
}
