/** Loads a source's player script once. A failed load can be tried again. */
const loading = new Map<string, Promise<void>>();

export function loadScript(src: string, ready: (done: () => void) => void): Promise<void> {
  let promise = loading.get(src);

  if (!promise) {
    promise = new Promise<void>((resolve, reject) => {
      const script = document.createElement("script");
      const fail = () => {
        window.clearTimeout(timeout);
        loading.delete(src);
        script.remove();
        reject(new Error("The player didn’t load."));
      };
      const timeout = window.setTimeout(fail, 15_000);
      const done = () => {
        window.clearTimeout(timeout);
        resolve();
      };

      ready(done);
      script.src = src;
      script.onerror = fail;
      document.head.append(script);
    });
    loading.set(src, promise);
  }

  return promise;
}
