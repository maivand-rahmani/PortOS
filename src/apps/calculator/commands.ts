import type { AppCommand } from "@/entities/command";
import { calculateExpression } from "@/shared/lib/app-data/app-logic";

export const calcCommand: AppCommand = {
  name: "calc",
  summary: "Evaluate an expression",
  usage: "calc <expression>",
  async run({ args, stdin, stdout, stderr }) {
    const expression = args.length ? args.join(" ") : (await stdin.readAll()).trim();

    try {
      stdout(`${calculateExpression(expression)}\n`);

      return 0;
    } catch {
      stderr(`calc: invalid expression\n`);

      return 1;
    }
  },
};
