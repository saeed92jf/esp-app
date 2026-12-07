// src/modules/dashboard/services/dashboard.service.ts
import type { HttpClient } from '@/services/core/http';
import type { UserRole } from '@/types/auth';

// ─── Types (از fake-dashboard.ts استخراج شد) ─────────────────────────────────

export type Trend    = 'up' | 'down' | 'neutral';
export type IconName = 'users'|'wallet'|'package'|'activity'|'wrench'|'check'|'clock'|'file'|'message';

export interface StatCard {
  id: string;
  labelKey: string;
  value: string;
  delta: string;
  trend: Trend;
  icon: IconName;
}

export interface ChartPoint  { labelKey: string; value: number; }
export interface ActivityItem {
  id: string;
  titleKey?: string;
  title?: string;
  timeKey: 'minutes' | 'hours' | 'days';
  count: number;
  status: 'success' | 'pending' | 'error';
}

export interface CalendarEvent {
  id: string;
  titleKey?: string;
  title?: string;
  date: string;
  type: 'meeting' | 'deadline' | 'review' | 'event' | 'official' | 'fair';
}

export interface TaskComment {
  id: string;
  authorName: string;
  authorRole: string;
  authorAvatar?: string;
  content: string;
  createdAt: string;
}

export interface TaskAttachment {
  id: string;
  name: string;
  size: string;
  type: string;
  uploadedAt: string;
  url?: string;
}

export interface DashboardTask {
  id: string;
  title: string;
  description?: string;
  status: 'pending' | 'in_progress' | 'completed';
  priority: 'low' | 'medium' | 'high' | 'urgent';
  category: string;
  createdBy: 'manager' | 'user';
  creatorName: string;
  assignedToName: string;
  dueDate?: string;
  completedAt?: string;
  completionExplanation?: string;
  isManagerDefined: boolean;
  comments: TaskComment[];
  attachments: TaskAttachment[];
  notificationSent?: boolean;
  emailSent?: boolean;
}

export type ChecklistPeriod = 'daily' | 'weekly' | 'monthly' | 'periodic';

export interface DetailedChecklistItem {
  id: string;
  title: string;
  completed: boolean;
  period: ChecklistPeriod;
  category: string;
  priority: 'low' | 'medium' | 'high' | 'urgent';
  createdAt: string;
  dueDate?: string;
}

export interface DailyRoutine {
  id: string;
  title: string;
  timeSlot?: string;
  period?: 'morning' | 'midday' | 'evening';
  streakDays?: number;
  completedToday?: boolean;
  category?: string;
  color?: 'purple' | 'emerald' | 'rose' | 'orange' | 'blue' | 'amber' | string;
  highlight?: boolean;
  completedDays?: Record<string, boolean>;
  weekKey?: string;
  createdAtDate?: string;
  scope?: 'week' | 'month' | 'year' | 'custom';
  weekKeys?: string[];
  monthKey?: string;
  yearKey?: string;
  customWeekNumbers?: number[];
  monthWeekIndices?: number[];
}

export interface DashboardNote {
  id: string;
  title: string;
  content: string;
  color: 'yellow' | 'blue' | 'emerald' | 'rose' | 'purple' | 'slate';
  isPinned: boolean;
  tags: string[];
  createdAt: string;
  updatedAt?: string;
}

export interface CustomLink {
  id: string;
  title: string;
  url: string;
  isInternal: boolean;
  category: string;
  description?: string;
  createdAt: string;
}

export interface DashboardNotificationItem {
  id: string;
  title: string;
  titleFa?: string;
  titleEn?: string;
  description: string;
  descriptionFa?: string;
  descriptionEn?: string;
  type: 'manager_task' | 'event' | 'routine' | 'system' | 'approval_req' | 'message';
  priority?: string;
  date: string;
  createdAt?: string;
  read: boolean;
  taskId?: string;
  actionUrl?: string;
  actionText?: string;
  targetRole?: string;
  targetUserId?: string | null;
  metadata?: Record<string, unknown>;
  emailPreview?: {
    subject: string;
    from: string;
    to: string;
    body: string;
    sentAt: string;
  };
}

export interface ChecklistItem {
  id: string;
  title: string;
  completed: boolean;
  category?: string;
  createdAt?: string;
  createdBy?: 'admin' | 'user';
}

export interface DashboardData {
  stats: StatCard[];
  allStats?: StatCard[];

  chart: ChartPoint[];
  activities: ActivityItem[];
  calendarEvents: CalendarEvent[];
  checklist: ChecklistItem[];
  tasks?: DashboardTask[];
  detailedChecklist?: DetailedChecklistItem[];
  routines?: DailyRoutine[];
  notes?: DashboardNote[];
  customLinks?: CustomLink[];
  notifications?: DashboardNotificationItem[];
}

// ─── Interface ────────────────────────────────────────────────────────────────

export interface IDashboardService {
  getByRole(role: UserRole, statCards?: string[], chartSource?: string): Promise<DashboardData>;
}

// ─── Default Fallback Data Generator ──────────────────────────────────────────

const DEFAULT_CHART: ChartPoint[] = [
  { labelKey: 'far', value: 42 },
  { labelKey: 'ord', value: 58 },
  { labelKey: 'kho', value: 75 },
  { labelKey: 'tir', value: 68 },
  { labelKey: 'mor', value: 89 },
  { labelKey: 'sha', value: 94 },
];

export const SAMPLE_TASKS: DashboardTask[] = [];
export const SAMPLE_DETAILED_CHECKLIST: DetailedChecklistItem[] = [];
export const SAMPLE_ROUTINES: DailyRoutine[] = [];
export const SAMPLE_NOTES: DashboardNote[] = [];
export const SAMPLE_CUSTOM_LINKS: CustomLink[] = [];
export const SAMPLE_NOTIFICATIONS: DashboardNotificationItem[] = [];

export function getDefaultDashboardData(role: UserRole = 'customer', statCards?: string[], _chartSource?: string): DashboardData {
  const cards = statCards || ['gold', 'gasoline', 'wti', 'btc', 'eur'];

  const ALL_STATS_DEFS = [
    { id: 'gold',     labelKey: 'gold'     },
    { id: 'silver',   labelKey: 'silver'   },
    { id: 'copper',   labelKey: 'copper'   },
    { id: 'aluminum', labelKey: 'aluminum' },
    { id: 'wti',      labelKey: 'wti'      },
    { id: 'brent',    labelKey: 'brent'    },
    { id: 'gasoline', labelKey: 'gasoline' },
    { id: 'eur',      labelKey: 'eur'      },
    { id: 'btc',      labelKey: 'btc'      },
    { id: 'eth',      labelKey: 'eth'      },
  ];

  const allStatsMapped: StatCard[] = ALL_STATS_DEFS.map((def) => ({
    id: def.id,
    labelKey: def.labelKey,
    value: '—',
    delta: '—',
    trend: 'neutral',
    icon: def.id === 'btc' || def.id === 'eth' || def.id === 'eur' ? 'wallet' : 'activity',
  }));

  const stats = cards
    .map((id) => allStatsMapped.find((s) => s.id === id) || null)
    .filter(Boolean) as StatCard[];

  while (stats.length < 5 && stats.length < allStatsMapped.length) {
    const unused = allStatsMapped.find((s) => !stats.some((b) => b.id === s.id));
    if (unused) stats.push(unused);
    else break;
  }

  return {
    stats,
    allStats: allStatsMapped,
    chart: DEFAULT_CHART,
    activities: [],
    calendarEvents: [],
    checklist: [],
    tasks: SAMPLE_TASKS,
    detailedChecklist: SAMPLE_DETAILED_CHECKLIST,
    routines: SAMPLE_ROUTINES,
    notes: SAMPLE_NOTES,
    customLinks: SAMPLE_CUSTOM_LINKS,
    notifications: SAMPLE_NOTIFICATIONS,
  };
}

// ─── Real ─────────────────────────────────────────────────────────────────────

export class RealDashboardService implements IDashboardService {
  constructor(private http: HttpClient) {}

  async getByRole(role: UserRole, statCards?: string[], chartSource?: string): Promise<DashboardData> {
    try {
      return await this.http.get<DashboardData>('/dashboard', {
        params: { role, statCards: statCards?.join(','), chartSource },
        revalidate: 60,
      });
    } catch {
      return getDefaultDashboardData(role, statCards, chartSource);
    }
  }
}

export function addUserNotification(item: {
  title: string;
  titleFa?: string;
  titleEn?: string;
  description: string;
  descriptionFa?: string;
  descriptionEn?: string;
  type?: 'manager_task' | 'event' | 'routine' | 'system' | 'approval_req';
  operatorName?: string;
  operatorRole?: string;
  targetRole?: string;
  actionUrl?: string;
  actionText?: string;
  metadata?: Record<string, unknown>;
}) {
  if (typeof window === "undefined") return;
  const isDocRtl = document.documentElement.lang === "fa";
  const newNotif: DashboardNotificationItem = {
    id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    title: item.title,
    titleFa: item.titleFa || item.title,
    titleEn: item.titleEn || item.title,
    description: item.description,
    descriptionFa: item.descriptionFa || item.description,
    descriptionEn: item.descriptionEn || item.description,
    type: (item.type as any) || 'system',
    date: isDocRtl ? "هم‌اکنون" : "Just now",
    read: false,
    targetRole: item.targetRole,
    actionUrl: item.actionUrl,
    actionText: item.actionText,
    metadata: item.metadata,
  };
  try {
    const raw = localStorage.getItem("esp_dashboard_notifications");
    let list: DashboardNotificationItem[] = [];
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        list = (parsed || []).filter((n: any) => !["notif-1", "notif-2", "notif-3", "notif-sys-1", "notif-admin-1", "notif-admin-req"].includes(n.id));
      } catch {}
    }
    list.unshift(newNotif);
    localStorage.setItem("esp_dashboard_notifications", JSON.stringify(list));
    window.dispatchEvent(new CustomEvent("esp_notification_added", { detail: newNotif }));
  } catch (err) {
    console.error("Failed to add user notification:", err);
  }
}

/** Resolve target route for clicking an in-app or desktop notification. */
export function resolveNotificationTargetUrl(notif: any): string {
  if (!notif) return "/dashboard";
  const type = notif.type;
  const targetRole = String(notif.targetRole || "").toLowerCase();
  const title = String(notif.titleFa || notif.titleEn || notif.title || "").toLowerCase();
  const desc = String(notif.descriptionFa || notif.descriptionEn || notif.description || "").toLowerCase();
  const rawAction = String(notif.actionUrl || "").trim();

  const isAdminRequestNotif =
    type === "approval_req" ||
    targetRole === "admin" ||
    title.startsWith("درخواست ویرایش اطلاعات:") ||
    title.startsWith("درخواست ثبت‌نام کاربری:") ||
    title.startsWith("درخواست عضویت جدید:") ||
    title.startsWith("درخواست سازمانی جدید:") ||
    title.startsWith("تأیید مدارک پرسنلی:") ||
    title.startsWith("ارسال مشخصات ورود:") ||
    title.startsWith("profile edit request:") ||
    title.startsWith("new registration request:");

  if (isAdminRequestNotif) {
    if (rawAction && rawAction !== "/admin" && !rawAction.startsWith("/profile")) {
      return rawAction;
    }
    return "/admin/requests";
  }

  if (rawAction) return rawAction;
  if (notif.link) return notif.link;
  if (notif.url) return notif.url;
  if (notif.taskId) return `/tasks/${notif.taskId}`;

  if (type === "manager_task") return "/tasks";
  if (type === "event") return "/calendar";
  if (type === "routine") return "/dashboard";

  if (
    title.includes("درخواست") ||
    desc.includes("درخواست") ||
    title.includes("request") ||
    desc.includes("request")
  ) {
    return "/admin/requests";
  }

  if (
    title.includes("فعال‌سازی") ||
    title.includes("تغییرات پروفایل") ||
    title.includes("حساب کاربری") ||
    title.includes("رمز عبور") ||
    title.includes("activated") ||
    title.includes("password")
  ) {
    return "/profile";
  }

  if (title.includes("پروژه") || desc.includes("پروژه") || title.includes("project") || desc.includes("project")) {
    return "/projects";
  }

  if (title.includes("تسک") || desc.includes("تسک") || title.includes("task") || desc.includes("task")) {
    return "/tasks";
  }

  return "/dashboard";
}
