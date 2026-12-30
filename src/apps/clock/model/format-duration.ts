const pad = (value: number) => String(value).padStart(2, "0");

export function formatStopwatch(ms: number) {
  const centiseconds = Math.floor(ms / 10);

  return `${pad(Math.floor(centiseconds / 6000))}:${pad(Math.floor(centiseconds / 100) % 60)}.${pad(centiseconds % 100)}`;
}

export function formatCountdown(ms: number) {
  const total = Math.ceil(ms / 1000);

  return `${pad(Math.floor(total / 60))}:${pad(total % 60)}`;
}
