"use client";

import { useEffect, useMemo, useState } from "react";

import { useOSStore } from "@/processes";

/** Toasts, unread count and the notification center panel. */
export function useNotificationCenter() {
  const [isOpen, setOpen] = useState(false);
  const notifications = useOSStore((state) => state.notifications);
  const activeToastIds = useOSStore((state) => state.activeToastIds);
  const dismissToast = useOSStore((state) => state.dismissToast);
  const markAllNotificationsRead = useOSStore((state) => state.markAllNotificationsRead);

  const activeToasts = useMemo(
    () => activeToastIds.flatMap((id) => notifications.filter((item) => item.id === id)),
    [activeToastIds, notifications],
  );
  const unreadCount = notifications.filter((item) => !item.isRead).length;

  useEffect(() => {
    const timeoutIds = activeToasts.map((toast, index) =>
      window.setTimeout(() => dismissToast(toast.id), 4200 + index * 180),
    );

    return () => timeoutIds.forEach((id) => window.clearTimeout(id));
  }, [activeToasts, dismissToast]);

  useEffect(() => {
    if (isOpen) {
      markAllNotificationsRead();
    }
  }, [isOpen, markAllNotificationsRead]);

  return {
    isOpen,
    notifications,
    activeToasts,
    unreadCount,
    open: () => setOpen(true),
    close: () => setOpen(false),
    toggle: () => setOpen((value) => !value),
  };
}
