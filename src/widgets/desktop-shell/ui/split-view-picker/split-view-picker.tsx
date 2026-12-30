import type { AppConfig } from "@/entities/app";

type SplitViewPickerProps = {
  apps: AppConfig[];
  side: "left" | "right";
  onChooseApp: (appId: string) => void;
  onCancel: () => void;
};

export function SplitViewPicker({ apps, side, onChooseApp, onCancel }: SplitViewPickerProps) {
  return (
    <div className="pointer-events-auto relative flex h-full w-full flex-col justify-center bg-mac-menu px-6 py-8 text-mac-label backdrop-blur-3xl">
      <div className="mx-auto w-full max-w-[420px] text-center">
        <h2 className="text-[17px] font-semibold">
          Choose an app for the {side} side
        </h2>
        <p className="mt-1 text-mac-secondary">
          Open a second app in this fullscreen space. Running apps will reuse their latest window.
        </p>

        <div className="mt-6 flex flex-wrap justify-center gap-2">
          {apps.map((app) => {
            const Icon = app.icon;

            return (
              <button
                key={app.id}
                type="button"
                onClick={() => onChooseApp(app.id)}
                className="flex w-24 flex-col items-center gap-1 rounded-xl p-2 hover:bg-mac-fill focus-visible:outline-2 focus-visible:outline-accent"
              >
                <Icon className="h-14 w-14" aria-hidden="true" />
                <span className="text-[12px]">{app.name}</span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onCancel}
          className="mt-5 inline-flex min-h-[42px] items-center justify-center rounded-md bg-mac-fill px-4 font-medium focus-visible:outline-2 focus-visible:outline-accent"
        >
          Cancel Split
        </button>
      </div>
    </div>
  );
}
