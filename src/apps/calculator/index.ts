import { defineApp } from "@/processes/os/sdk/define-app";

import { calcCommand } from "./commands";
import CalculatorIcon from "./icon";

export const calculatorAppConfig = defineApp({
  id: "calculator",
  commands: [calcCommand],
  name: "Calculator",
  description: "Calculator with history.",
  icon: CalculatorIcon,
  tint: "#f97316",
  category: "Utilities",
  order: 50,
  window: {
    width: 260,
    height: 450,
    minWidth: 260,
    minHeight: 450,
    chrome: "unified",
  },
  load: async () => {
    const appModule = await import("./ui/calculator-app");

    return { component: appModule.CalculatorApp };
  },
});
