// src/services/notifications.service.ts
import type { HttpClient } from "./core/http";

export type NotificationType =
  | "system"
  | "manager_task"
  | "approval_req"
  | "event"
  | "routine"
  | "message";

export type NotificationPriority = "low" | "medium" | "high" | "urgent";

export interface EmailPreview {
  subject: string;
  from: string;
  to: string;
  body: string;
  sentAt: string;
}

export interface AppNotification {
  id: string;
  title: string;
  description: string;
  type: NotificationType;
  priority?: NotificationPriority;
  date: string;
  createdAt?: string;
  read: boolean;
  taskId?: string;
  actionUrl?: string;
  actionText?: string;
  emailPreview?: EmailPreview;
  metadata?: Record<string, unknown>;
}

export interface NotificationsListResponse {
  notifications: AppNotification[];
  total: number;
  unreadCount: number;
}

export interface GetNotificationsQuery {
  unreadOnly?: boolean;
  type?: NotificationType;
  role?: string;
  userId?: string;
  limit?: number;
  offset?: number;
}

export interface CreateNotificationInput {
  title: string;
  description: string;
  type?: NotificationType;
  priority?: NotificationPriority;
  targetRole?: string;
  recipientId?: string;
  actionUrl?: string;
  actionText?: string;
  taskId?: string;
  emailPreview?: EmailPreview;
  metadata?: Record<string, unknown>;
}

export interface INotificationsService {
  getNotifications(query?: GetNotificationsQuery): Promise<NotificationsListResponse>;
  getUnreadCount(query?: Pick<GetNotificationsQuery, "role" | "userId">): Promise<number>;
  markAsRead(notificationId: string): Promise<{ success: boolean; id: string }>;
  markAllAsRead(query?: Pick<GetNotificationsQuery, "role" | "userId">): Promise<{ success: boolean; count: number }>;
  clearAll(query?: Pick<GetNotificationsQuery, "role" | "userId">): Promise<{ success: boolean; count: number }>;
  deleteNotification(notificationId: string): Promise<{ success: boolean; id: string }>;
  createNotification(input: CreateNotificationInput): Promise<AppNotification>;
}

// ─── Real Implementation ───────────────────────────────────────────────────────

export class RealNotificationsService implements INotificationsService {
  constructor(private http: HttpClient) {}

  async getNotifications(query?: GetNotificationsQuery): Promise<NotificationsListResponse> {
    return this.http.get<NotificationsListResponse>("/notifications", {
      params: {
        unreadOnly: query?.unreadOnly,
        type: query?.type,
        role: query?.role,
        userId: query?.userId,
        limit: query?.limit,
        offset: query?.offset,
      },
    });
  }

  async getUnreadCount(query?: Pick<GetNotificationsQuery, "role" | "userId">): Promise<number> {
    const res = await this.http.get<{ count: number }>("/notifications/unread-count", {
      params: {
        role: query?.role,
        userId: query?.userId,
      },
    });
    return res.count;
  }

  async markAsRead(notificationId: string): Promise<{ success: boolean; id: string }> {
    return this.http.patch<{ success: boolean; id: string }>(`/notifications/${notificationId}/read`);
  }

  async markAllAsRead(query?: Pick<GetNotificationsQuery, "role" | "userId">): Promise<{ success: boolean; count: number }> {
    return this.http.patch<{ success: boolean; count: number }>("/notifications/read-all", undefined, {
      params: {
        role: query?.role,
        userId: query?.userId,
      },
    });
  }

  async clearAll(query?: Pick<GetNotificationsQuery, "role" | "userId">): Promise<{ success: boolean; count: number }> {
    return this.http.delete<{ success: boolean; count: number }>("/notifications", {
      params: {
        role: query?.role,
        userId: query?.userId,
      },
    });
  }

  async deleteNotification(notificationId: string): Promise<{ success: boolean; id: string }> {
    return this.http.delete<{ success: boolean; id: string }>(`/notifications/${notificationId}`);
  }

  async createNotification(input: CreateNotificationInput): Promise<AppNotification> {
    return this.http.post<AppNotification>("/notifications", input);
  }
}

