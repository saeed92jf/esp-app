// src/lib/server/notifications-store.ts
import type {
  AppNotification,
  CreateNotificationInput,
  GetNotificationsQuery,
} from "@/services/notifications.service";

declare global {
  // eslint-disable-next-line no-var
  var __espServerNotifications: AppNotification[] | undefined;
}

const INITIAL_NOTIFICATIONS: AppNotification[] = [];

if (!globalThis.__espServerNotifications) {
  globalThis.__espServerNotifications = JSON.parse(JSON.stringify(INITIAL_NOTIFICATIONS));
}

const ADMIN_NOTIFICATION_ROLES = new Set([
  "admin",
  "superadmin",
  "super_admin",
  "dept_admin",
  "office_admin",
  "manager",
]);

export function getServerNotifications(query?: GetNotificationsQuery): {
  notifications: AppNotification[];
  total: number;
  unreadCount: number;
} {
  const viewerRole = query?.role;
  const viewerUserId = query?.userId ? String(query.userId).trim().toLowerCase() : null;
  const isAdmin = Boolean(viewerRole && ADMIN_NOTIFICATION_ROLES.has(viewerRole));

  const accessible = [...(globalThis.__espServerNotifications || [])].filter((n: any) => {
    const itemUser = n.targetUserId ? String(n.targetUserId).trim().toLowerCase() : null;
    const itemRole = n.targetRole || "all";
    if (itemUser) {
      return Boolean(viewerUserId && itemUser === viewerUserId);
    }
    if (!isAdmin) {
      return itemRole === "all" || (viewerRole ? itemRole === viewerRole : false);
    }
    return true;
  });

  let list = accessible;
  if (query?.unreadOnly) {
    list = list.filter((n) => !n.read);
  }

  if (query?.type) {
    list = list.filter((n) => n.type === query.type);
  }

  const total = list.length;
  const unreadCount = accessible.filter((n) => !n.read).length;

  const offset = query?.offset || 0;
  const limit = query?.limit || 50;
  const paginated = list.slice(offset, offset + limit);

  return {
    notifications: paginated,
    total,
    unreadCount,
  };
}

export function createServerNotification(input: CreateNotificationInput): AppNotification {
  const list = globalThis.__espServerNotifications || [];
  const newNotif: AppNotification & { targetRole?: string; targetUserId?: string } = {
    id: `notif-${Date.now()}`,
    title: input.title,
    description: input.description,
    type: input.type || "system",
    priority: input.priority || "medium",
    date: "هم‌اکنون",
    createdAt: new Date().toISOString(),
    read: false,
    targetRole: input.targetRole || "all",
    targetUserId: input.recipientId,
    actionUrl: input.actionUrl,
    actionText: input.actionText,
    taskId: input.taskId,
    emailPreview: input.emailPreview,
    metadata: input.metadata,
  };

  list.unshift(newNotif);
  globalThis.__espServerNotifications = list;
  return newNotif;
}

export function markServerNotificationAsRead(id: string): boolean {
  const list = globalThis.__espServerNotifications || [];
  const item = list.find((n) => n.id === id);
  if (!item) return false;
  item.read = true;
  globalThis.__espServerNotifications = list;
  return true;
}

export function markAllServerNotificationsAsRead(): number {
  const list = globalThis.__espServerNotifications || [];
  let count = 0;
  list.forEach((n) => {
    if (!n.read) {
      n.read = true;
      count++;
    }
  });
  globalThis.__espServerNotifications = list;
  return count;
}

export function clearServerNotifications(): number {
  const list = globalThis.__espServerNotifications || [];
  const count = list.length;
  globalThis.__espServerNotifications = [];
  return count;
}

