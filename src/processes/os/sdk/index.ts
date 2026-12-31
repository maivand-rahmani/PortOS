"use client";

/**
 * The public API for apps. An app imports from here, from `shared/` and `entities/`, and
 * from its own folder. Nothing else is allowed: see `tests/app-boundaries.test.ts`.
 */
export * from "./files";
export * from "./windows";
export * from "./system";
export * from "./linux";
export * from "./device";
export { defineApp } from "./define-app";
export { shell, completeLine, HOME, type ShellSession } from "../model/shell";
export type { AppCommand, CommandContext } from "@/entities/command";
export type { AppComponentProps, AppConfig } from "@/entities/app";
