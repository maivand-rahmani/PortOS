declare module "v86/build/libv86.mjs" {
  export const V86: new (options: Record<string, unknown>) => import("../src/processes/os/model/linux/v86").Machine;
}
