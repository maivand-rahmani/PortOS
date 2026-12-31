"use client";

import { memo } from "react";

import { useOSStore } from "@/processes";
import { WindowErrorBoundary } from "@/shared/ui/window-error-boundary";

type AppHostProps = {
  appId: string;
  appName: string;
  processId: string;
  windowId: string;
  title: string;
};

/**
 * The running app inside one window. Memoized so that moving, resizing or focusing the
 * window never re-renders the app.
 */
export const AppHost = memo(function AppHost({ appId, appName, processId, windowId, title }: AppHostProps) {
  const AppComponent = useOSStore((state) => state.loadedApps[appId]);
  const loadError = useOSStore((state) => state.appLoadErrors[appId]);
  const store = useOSStore.getState;

  if (AppComponent) {
    return (
      <WindowErrorBoundary appName={appName} windowTitle={title} onClose={() => store().closeWindow(windowId)}>
        {/* Apps lay out by the width of their window, with Tailwind's @ variants. */}
        <div className="@container h-full">
          <AppComponent processId={processId} windowId={windowId} />
        </div>
      </WindowErrorBoundary>
    );
  }

  if (!loadError) {
    return <div className="flex h-full items-center justify-center text-mac-secondary">Loading {appName}…</div>;
  }

  return (
    <div role="alert" className="flex h-full flex-col items-center justify-center gap-3 px-6 text-center">
      <p className="text-[15px] font-semibold">{appName} didn’t load</p>
      <p className="max-w-sm text-mac-secondary">
        The rest of PortOS is still running. If trying again doesn’t help, check your connection and reload the page.
      </p>
      <div className="flex gap-3">
        <button
          type="button"
          onClick={() => void store().loadAppComponent(appId)}
          className="h-7 rounded-md bg-accent px-3 text-white"
        >
          Try Again
        </button>
        <button
          type="button"
          onClick={() => store().closeWindow(windowId)}
          className="h-7 rounded-md bg-mac-fill px-3"
        >
          Close Window
        </button>
      </div>
    </div>
  );
});
