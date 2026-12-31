"use client";

import { Button, Toolbar, ToolbarTitle, useAppRequest, useCloseGuard, useUnsavedWork, type AppComponentProps } from "@portos/sdk";

import { parseCode } from "../model/protocol";
import { isUnfinished } from "../model/transfer";
import { useBeam } from "../model/use-beam";

import { ConnectedScreen } from "./connected-screen";
import { PairScreen } from "./pair-screen";
import { TOUCH } from "./styles";

export function BeamApp({ windowId }: AppComponentProps) {
  const beam = useBeam();
  const busy = beam.items.some(isUnfinished);
  const connected = beam.phase === "connected";
  // After a connection the history stays on screen, to save what arrived.
  const history = connected || (beam.phase === "ended" && beam.items.length > 0);

  useUnsavedWork(windowId, busy);
  useCloseGuard(windowId, () => !busy || window.confirm("A file is still on its way. Close Beam anyway?"));
  // A pairing link, opened by the shell.
  useAppRequest<{ code?: string }>(windowId, true, (request) => {
    const code = parseCode(request.code ?? "");

    if (code && !busy) {
      beam.start(code);
    }
  });

  return (
    <div className="flex h-full flex-col bg-mac-content text-mac-label">
      <Toolbar inset>
        <ToolbarTitle title="Beam" subtitle={connected ? "Connected directly" : beam.phase === "ended" ? "Disconnected" : undefined} />
        {connected || history ? (
          <Button className={`ml-auto ${TOUCH}`} onClick={() => beam.start()}>
            {connected ? "Disconnect" : "New Connection"}
          </Button>
        ) : null}
      </Toolbar>

      {history && beam.problem ? (
        <p role="alert" className="px-3 py-1 text-center text-status-error">
          {beam.problem}
        </p>
      ) : null}

      {history ? (
        <ConnectedScreen windowId={windowId} open={connected} {...beam} />
      ) : (
        <div className="flex min-h-0 flex-1 overflow-y-auto">
          {beam.phase === "ended" ? (
            <div className="m-auto flex max-w-xs flex-col items-center gap-3 px-6 text-center">
              <p role="alert">{beam.problem ?? "The other device disconnected."}</p>
              <Button variant="primary" className={TOUCH} onClick={() => beam.start()}>
                Try Again
              </Button>
            </div>
          ) : (
            <PairScreen
              code={beam.code}
              connecting={beam.phase === "connecting"}
              onJoin={beam.start}
              onCancel={() => beam.start()}
            />
          )}
        </div>
      )}
    </div>
  );
}
