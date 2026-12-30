// src/modules/tasks/components/TaskProgressView.tsx
"use client";

import React, { useState, useRef, useEffect, useCallback, useMemo } from "react";
import { useLocale } from "next-intl";
import { motion, AnimatePresence } from "motion/react";
import { CheckCircle as CheckCircle2, Clock, Users, PaperPlaneRight as Send, SpinnerGap as Loader2, CheckSquare, WarningCircle as AlertCircle, FileText, FileCode, Tag, Buildings as Building2, ShieldCheck, Trash as Trash2, CaretDown as ChevronDown, CaretUp as ChevronUp, ArrowLeft, ArrowDown, Paperclip, Image as ImageIcon, Folder as FolderKanban, Bell, Play, CalendarBlank as Calendar, PencilSimple as Edit2, X, Checks as CheckCheck, ArrowBendUpLeft as CornerUpLeft, DownloadSimple as Download, Eye, Smiley as Smile, Copy, Check, Chat as MessageSquare, Plus, UserPlus, MagnifyingGlass as Search } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { DatePicker, getJalaliDate } from "@/components/ui/date-picker";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Popover,
  PopoverTrigger,
  PopoverContent,
} from "@/components/ui/popover";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { filterActivePersonnel } from "@/lib/active-personnel";
import { fetchWithTimeout } from "@/lib/fetch-with-timeout";
import {
  segmentedAccordionMotion,
  getSegmentedAccordionHeaderClass,
} from "@/lib/animations/segmented-accordion";
import {
  NewTask,
  NewTaskProgress,
  NewTaskAssignee,
  newTasksService,
  TaskAttachmentItem,
} from "../services/new-tasks.service";

export interface SystemPersonnel {
  id: string;
  name: string;
  fullName?: string;
  fullNameFa?: string;
  email: string;
  jobTitle?: string;
  role?: string;
  department?: string;
  company?: string;
  avatarColor?: string;
  avatar?: string;
}
import {
  TaskAttachmentList,
  readAttachmentFile,
  downloadAttachment,
  isImageAttachment,
  formatBytes,
} from "./TaskAttachmentList";
import { TelegramEmojiPicker } from "./TelegramEmojiPicker";
import { TaskCommentThread } from "./task-comment-thread";
import { TaskComment, TaskCommentReply, TaskAttachment } from "../types/tasks.types";
import { PaperPlaneTilt } from "@phosphor-icons/react";
import { formatPersonName, formatRoleName } from "@/lib/person-names";

export interface StagedAttachment extends TaskAttachmentItem {
  stagingId: string;
  isUploading?: boolean;
  previewUrl?: string;
  file?: File;
}
import {
  playNotificationChime,
  triggerDesktopNotification,
} from "@/modules/notifications/components/desktop-notification-manager";
import { toast } from "sonner";
import type { User } from "@/types/auth";

interface TaskProgressViewProps {
  task: NewTask;
  currentUser: User;
  isAdmin: boolean;
  onTaskUpdated: (task: NewTask) => void;
  onTaskDeleted?: () => void;
  onBack?: () => void;
}

const STATUS_CONFIG: Record<string, { labelFa: string; labelEn: string; color: string }> = {
  todo: { labelFa: "برای انجام", labelEn: "To Do", color: "text-slate-600 bg-slate-100 dark:bg-slate-800" },
  in_progress: { labelFa: "در حال انجام", labelEn: "In Progress", color: "text-amber-600 bg-amber-100 dark:bg-amber-900/30" },
  review: { labelFa: "بازبینی", labelEn: "Review", color: "text-pink-600 bg-pink-100 dark:bg-pink-900/30" },
  done: { labelFa: "انجام‌شده", labelEn: "Done", color: "text-emerald-600 bg-emerald-100 dark:bg-emerald-900/30" },
  cancelled: { labelFa: "لغو شده", labelEn: "Cancelled", color: "text-red-600 bg-red-100 dark:bg-red-900/30" },
};

const PRIORITY_CONFIG: Record<string, { labelFa: string; labelEn: string; color: string }> = {
  low: { labelFa: "عادی", labelEn: "Low", color: "text-slate-500" },
  medium: { labelFa: "متوسط", labelEn: "Medium", color: "text-blue-500" },
  high: { labelFa: "مهم", labelEn: "High", color: "text-orange-500" },
  critical: { labelFa: "فوری", labelEn: "Critical", color: "text-red-500" },
};

const LIFECYCLE_STEPS = [
  { key: "todo", labelFa: "۱. برای انجام", labelEn: "1. To Do", descFa: "تعریف تسک در انتظار شروع", descEn: "Task created and ready to start" },
  { key: "in_progress", labelFa: "۲. در حال انجام", labelEn: "2. In Progress", descFa: "شروع کار یا ثبت اولین پیام/گزارش", descEn: "Work started or first message/report" },
  { key: "review", labelFa: "۳. بازبینی و بررسی", labelEn: "3. Under Review", descFa: "بررسی کیفیت و تایید مدیر", descEn: "Quality check and manager review" },
  { key: "done", labelFa: "۴. تکمیل و مختومه", labelEn: "4. Completed", descFa: "تایید نهایی مدیر سیستم", descEn: "Final system admin approval" },
] as const;

// Telegram name colors
const TELEGRAM_NAME_COLORS = [
  "#2481cc", // Telegram Blue
  "#2f9e44", // Telegram Green
  "#e8590c", // Telegram Orange
  "#845ef7", // Telegram Violet
  "#d6336c", // Telegram Pink
  "#0ca678", // Telegram Teal
  "#d9480f", // Telegram Warm Brown
];

export function getSenderColor(name?: string): string {
  if (!name) return "#2481cc";
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  const idx = Math.abs(hash) % TELEGRAM_NAME_COLORS.length;
  return TELEGRAM_NAME_COLORS[idx];
}

export function getMessageDateKey(dateStr: string): string {
  try {
    const d = new Date(dateStr);
    return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
  } catch {
    return dateStr;
  }
}

export function formatDateSeparator(dateStr: string, isRtl: boolean): string {
  try {
    const d = new Date(dateStr);
    const now = new Date();
    const isToday =
      d.getDate() === now.getDate() &&
      d.getMonth() === now.getMonth() &&
      d.getFullYear() === now.getFullYear();

    const yesterday = new Date(now);
    yesterday.setDate(now.getDate() - 1);
    const isYesterday =
      d.getDate() === yesterday.getDate() &&
      d.getMonth() === yesterday.getMonth() &&
      d.getFullYear() === yesterday.getFullYear();

    if (isToday) return isRtl ? "امروز" : "Today";
    if (isYesterday) return isRtl ? "دیروز" : "Yesterday";

    // Show day of the week if within the last 6 days (like Telegram: Monday, Thursday)
    const diffDays = Math.floor((now.getTime() - d.getTime()) / (1000 * 60 * 60 * 24));
    if (diffDays >= 0 && diffDays < 7) {
      return d.toLocaleDateString(isRtl ? "fa-IR" : "en-US", { weekday: "long" });
    }

    if (isRtl) {
      return d.toLocaleDateString("fa-IR", {
        weekday: "long",
        day: "numeric",
        month: "long",
      });
    }
    return d.toLocaleDateString("en-US", {
      weekday: "long",
      month: "short",
      day: "numeric",
    });
  } catch {
    return dateStr;
  }
}

export function formatMessageTime(dateStr: string, isRtl: boolean): string {
  try {
    const d = new Date(dateStr);
    return d.toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });
  } catch {
    return "";
  }
}

// Bilingual formatter for system messages in task chat
export function formatSystemEventContent(
  rawContent: string | undefined,
  isRtl: boolean,
  authorName?: string
): string {
  if (!rawContent) return "";
  const c = rawContent.trim();
  const locale = isRtl ? "fa" : "en";

  // Generic attachment labels
  if (c === "تصویر پیوست" || c === "Attached photo") return isRtl ? "تصویر پیوست" : "Attached photo";
  if (c === "فایل پیوست" || c === "Attached file") return isRtl ? "فایل پیوست" : "Attached file";

  // 1. Submit for Review ("ارسال جهت بازبینی و تایید" or "Submitted for review and approval")
  if (
    c.includes("ارسال جهت بازبینی") ||
    c.includes("ارسال جهت باز بینی") ||
    c.includes("Submitted for review") ||
    c.includes("submitted for review")
  ) {
    const defaultFaNote = "این تسک توسط کارشناس تکمیل و جهت بازبینی و تایید نهایی به مدیر سیستم ارجاع شد.";
    const defaultEnNote = "This task was completed by the specialist and referred to the manager for final review and approval.";

    const colonIdx = c.indexOf(":");
    let note = colonIdx !== -1 ? c.substring(colonIdx + 1).trim() : "";
    const isDefault = !note || note === defaultFaNote || note === defaultEnNote;

    if (isRtl) {
      return isDefault
        ? `📋 ارسال جهت بازبینی و تایید: ${defaultFaNote}`
        : `📋 ارسال جهت بازبینی و تایید: ${note}`;
    } else {
      return isDefault
        ? `📋 Submitted for review and approval: ${defaultEnNote}`
        : `📋 Submitted for review and approval: ${note}`;
    }
  }

  // 2. Task Started ("آغاز به کار تسک" or "Task Started")
  if (
    c.includes("آغاز به کار تسک") ||
    c.includes("Task Started") ||
    c.includes("وضعیت «در حال انجام» قرار گرفت")
  ) {
    const nameMatch = c.match(/توسط\s+([^«\n]+?)\s+در وضعیت/i) || c.match(/by\s+([^"\n]+?)\s+(?:in|to)/i);
    const rawName = nameMatch ? nameMatch[1].trim() : (authorName || "");
    const formattedName = rawName ? formatPersonName(rawName, locale) : (isRtl ? "کارشناس" : "Specialist");

    if (isRtl) {
      return `🚀 آغاز به کار تسک: این تسک توسط ${formattedName} در وضعیت «در حال انجام» قرار گرفت.`;
    } else {
      return `🚀 Task Started: This task was moved to "In Progress" by ${formattedName}.`;
    }
  }

  // 3. Task Approved ("تایید و مختومه" or "Task Approved")
  if (
    c.includes("تایید و مختومه") ||
    c.includes("Task Approved") ||
    c.includes("approved and closed")
  ) {
    const nameMatch = c.match(/توسط\s+([^«\n]+?)\s+تایید/i) || c.match(/by\s+([^"\n.]+?)(?:\s+was|\.)/i);
    const rawName = nameMatch ? nameMatch[1].trim() : (authorName || "");
    const formattedName = rawName ? formatPersonName(rawName, locale) : (isRtl ? "مدیر" : "Manager");

    if (isRtl) {
      return `✅ این تسک توسط ${formattedName} تایید و مختومه اعلام شد.`;
    } else {
      return `✅ Task Approved: This task was approved and closed by ${formattedName}.`;
    }
  }

  // 4. Revision / Changes Requested ("درخواست اصلاحات و بازنگری" or "Revision Requested")
  if (
    c.includes("درخواست اصلاحات") ||
    c.includes("Revision Requested") ||
    c.includes("Changes Requested")
  ) {
    const colonIdx = c.indexOf(":");
    const feedback = colonIdx !== -1 ? c.substring(colonIdx + 1).trim() : "";
    if (isRtl) {
      return feedback ? `⚠️ درخواست اصلاحات و بازنگری: ${feedback}` : "⚠️ درخواست اصلاحات و بازنگری";
    } else {
      return feedback ? `⚠️ Revision Requested: ${feedback}` : "⚠️ Revision Requested";
    }
  }

  return c;
}

export function TaskProgressView({
  task,
  currentUser,
  isAdmin,
  onTaskUpdated,
  onTaskDeleted,
  onBack,
}: TaskProgressViewProps) {
  const locale = useLocale();
  const isRtl = locale === "fa";
  const [currentTask, setCurrentTask] = useState<NewTask>(task);
  const [progressContent, setProgressContent] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [isStartingTask, setIsStartingTask] = useState(false);
  const [isApprovingTask, setIsApprovingTask] = useState(false);
  const [isSubmittingReview, setIsSubmittingReview] = useState(false);
  const [isRequestingChanges, setIsRequestingChanges] = useState(false);
  const [showChangesBox, setShowChangesBox] = useState(false);
  const [changesFeedback, setChangesFeedback] = useState("");
  const [openSegments, setOpenSegments] = useState<Record<string, boolean>>({
    details: true,
    attachments: false,
    subtasks: true,
    comments: true,
  });
  const [isChatCollapsed, setIsChatCollapsed] = useState(false);

  const handleAddComment = async (
    _taskId: string,
    content: string,
    attachments?: TaskAttachment[]
  ) => {
    const authorName = currentUser.name || (currentUser as any).fullName || (currentUser as any).fullNameFa || "سعید جلیلی";
    const authorRole = currentUser.role || "superadmin";
    const newComment: TaskComment = {
      id: `comm_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      authorName,
      authorRole,
      authorAvatar: currentUser.avatar,
      content,
      createdAt: new Intl.DateTimeFormat(isRtl ? "fa-IR" : "en-US", {
        dateStyle: "medium",
        timeStyle: "short",
      }).format(new Date()),
      likes: 0,
      attachments: attachments || [],
      replies: [],
    };

    const updatedComments = [...(currentTask.comments || []), newComment];
    const updatedTask = {
      ...currentTask,
      comments: updatedComments,
    };

    try {
      await newTasksService.updateTask(currentTask.id, {
        comments: updatedComments,
      } as any);
    } catch (err) {
      console.error("Failed to persist comment to backend:", err);
    }

    setCurrentTask(updatedTask);
    onTaskUpdated(updatedTask);
    toast.success(isRtl ? "کامنت شما با موفقیت ثبت گردید." : "Comment posted successfully.");
  };

  const handleAddReply = async (
    _taskId: string,
    commentId: string,
    content: string,
    attachments?: TaskAttachment[],
    replyToAuthorName?: string
  ) => {
    const authorName = currentUser.name || (currentUser as any).fullName || (currentUser as any).fullNameFa || "سعید جلیلی";
    const authorRole = currentUser.role || "superadmin";
    const newReply: TaskCommentReply = {
      id: `reply_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      commentId,
      authorName,
      authorRole,
      authorAvatar: currentUser.avatar,
      content,
      createdAt: new Intl.DateTimeFormat(isRtl ? "fa-IR" : "en-US", {
        dateStyle: "medium",
        timeStyle: "short",
      }).format(new Date()),
      likes: 0,
      attachments: attachments || [],
      replyToAuthorName,
    };

    const updatedComments = (currentTask.comments || []).map((c: any) => {
      if (c.id === commentId) {
        return {
          ...c,
          replies: [...(c.replies || []), newReply],
        };
      }
      return c;
    });

    const updatedTask = {
      ...currentTask,
      comments: updatedComments,
    };

    try {
      await newTasksService.updateTask(currentTask.id, {
        comments: updatedComments,
      } as any);
    } catch (err) {
      console.error("Failed to persist reply to backend:", err);
    }

    setCurrentTask(updatedTask);
    onTaskUpdated(updatedTask);
    toast.success(isRtl ? "پاسخ شما با موفقیت ثبت گردید." : "Reply posted successfully.");
  };

  const handleDeleteComment = async (commentId: string) => {
    if (!confirm(isRtl ? "آیا از حذف این نظر اطمینان دارید؟" : "Delete this comment?")) return;
    const updatedComments = (currentTask.comments || []).filter((c: any) => c.id !== commentId);
    const updatedTask = {
      ...currentTask,
      comments: updatedComments,
    };
    try {
      await newTasksService.updateTask(currentTask.id, {
        comments: updatedComments,
      } as any);
    } catch (err) {
      console.error("Failed to delete comment:", err);
    }
    setCurrentTask(updatedTask);
    onTaskUpdated(updatedTask);
    toast.success(isRtl ? "نظر با موفقیت حذف گردید." : "Comment deleted successfully.");
  };

  const handleDeleteReply = async (commentId: string, replyId: string) => {
    if (!confirm(isRtl ? "آیا از حذف این پاسخ اطمینان دارید؟" : "Delete this reply?")) return;
    const updatedComments = (currentTask.comments || []).map((c: any) => {
      if (c.id === commentId) {
        return {
          ...c,
          replies: (c.replies || []).filter((r: any) => r.id !== replyId),
        };
      }
      return c;
    });
    const updatedTask = {
      ...currentTask,
      comments: updatedComments,
    };
    try {
      await newTasksService.updateTask(currentTask.id, {
        comments: updatedComments,
      } as any);
    } catch (err) {
      console.error("Failed to delete reply:", err);
    }
    setCurrentTask(updatedTask);
    onTaskUpdated(updatedTask);
    toast.success(isRtl ? "پاسخ با موفقیت حذف گردید." : "Reply deleted successfully.");
  };

  const handleEmailComment = async (comment: TaskComment, recipientEmails: string[], includeAttachments: boolean) => {
    try {
      const payload = {
        comment_id: comment.id,
        comment_content: comment.content,
        author_name: comment.authorName,
        author_role: comment.authorRole,
        recipient_emails: recipientEmails,
        include_attachments: includeAttachments,
        attachments: comment.attachments || [],
      };
      let res = await fetchWithTimeout(`/api/tasks/${currentTask.id}/email-comment`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      }, 30000);
      if (!res.ok) {
        res = await fetchWithTimeout(`/api/real/tasks/${currentTask.id}/email-comment`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }, 30000);
      }
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || errData.detail || "Failed to send email");
      }
      toast.success(isRtl ? "ایمیل نظر با موفقیت برای مخاطبان ارسال گردید." : "Comment email sent successfully.");
    } catch (err: any) {
      toast.error(err?.message || (isRtl ? "خطا در ارسال ایمیل نظر" : "Failed to email comment"));
    }
  };

  const toggleSegment = (key: string) => {
    setOpenSegments((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleBack = () => {
    if (onBack) {
      onBack();
      return;
    }
    if (typeof window !== "undefined") {
      if (window.history.length > 1) {
        window.history.back();
      } else {
        window.location.href = "/tasks";
      }
    }
  };

  const [isEditingDeadline, setIsEditingDeadline] = useState(false);
  const [deadlineDate, setDeadlineDate] = useState<Date | undefined>(undefined);
  const [isSavingDeadline, setIsSavingDeadline] = useState(false);
  const [pendingAttachments, setPendingAttachments] = useState<StagedAttachment[]>([]);
  const [isReadingFiles, setIsReadingFiles] = useState(false);
  const [isDraggingOver, setIsDraggingOver] = useState(false);
  const [replyingTo, setReplyingTo] = useState<{ id: string; author_name: string; content: string } | null>(null);
  const [previewImage, setPreviewImage] = useState<TaskAttachmentItem | null>(null);
  const [contextMenu, setContextMenu] = useState<{
    x: number;
    y: number;
    message: NewTaskProgress;
  } | null>(null);
  const [selectedMessageIds, setSelectedMessageIds] = useState<Set<string>>(new Set());
  const [showScrollBottom, setShowScrollBottom] = useState(false);
  const [deletingMessages, setDeletingMessages] = useState<NewTaskProgress[] | null>(null);
  const [isDeletingMessage, setIsDeletingMessage] = useState(false);

  const handleStartSelection = (msgId: string) => {
    setSelectedMessageIds(new Set([msgId]));
  };

  const handleToggleSelect = (msgId: string) => {
    setSelectedMessageIds((prev) => {
      const next = new Set(prev);
      if (next.has(msgId)) {
        next.delete(msgId);
      } else {
        next.add(msgId);
      }
      return next;
    });
  };

  const handleCancelSelection = () => {
    setSelectedMessageIds(new Set());
  };

  const handleTriggerBatchDelete = () => {
    if (selectedMessageIds.size === 0) return;
    const msgs = (currentTask.progress || []).filter((p) => selectedMessageIds.has(p.id));
    if (msgs.length > 0) {
      setDeletingMessages(msgs);
    }
  };

  // State for dynamic assignee management (add/remove performers by creator & admin)
  const [personnelList, setPersonnelList] = useState<SystemPersonnel[]>([]);
  const [isLoadingPersonnel, setIsLoadingPersonnel] = useState(false);
  const [assigneeSearchQuery, setAssigneeSearchQuery] = useState("");
  const [isAssigneePopoverOpen, setIsAssigneePopoverOpen] = useState(false);
  const [isUpdatingAssignees, setIsUpdatingAssignees] = useState(false);

  const [showAttachMenu, setShowAttachMenu] = useState(false);
  const attachMenuRef = useRef<HTMLDivElement>(null);
  const attachMenuTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const photoInputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cadInputRef = useRef<HTMLInputElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const messagesContainerRef = useRef<HTMLDivElement>(null);

  // Close context menu on outside click or scroll
  useEffect(() => {
    if (!contextMenu) return;
    const handleClose = () => setContextMenu(null);
    window.addEventListener("click", handleClose);
    window.addEventListener("scroll", handleClose, true);
    return () => {
      window.removeEventListener("click", handleClose);
      window.removeEventListener("scroll", handleClose, true);
    };
  }, [contextMenu]);

  const handleMessageContextMenu = (e: React.MouseEvent, msg: NewTaskProgress) => {
    e.preventDefault();
    e.stopPropagation();

    const menuWidth = 200;
    const menuHeight = 150;
    let posX = e.clientX;
    let posY = e.clientY;

    if (posX + menuWidth > window.innerWidth) {
      posX = Math.max(10, window.innerWidth - menuWidth - 12);
    }
    if (posY + menuHeight > window.innerHeight) {
      posY = Math.max(10, window.innerHeight - menuHeight - 12);
    }

    setContextMenu({
      x: posX,
      y: posY,
      message: msg,
    });
  };

  const handleConfirmDeleteMessages = async () => {
    if (!deletingMessages || deletingMessages.length === 0) return;
    const idsToDelete = new Set(deletingMessages.map((m) => m.id));
    const idsArray = Array.from(idsToDelete);
    setIsDeletingMessage(true);

    // Optimistically remove the messages immediately
    setCurrentTask((prev) => ({
      ...prev,
      progress: (prev.progress || []).filter((p) => !idsToDelete.has(p.id)),
    }));

    try {
      const updated = await newTasksService.deleteProgress(task.id, idsArray);
      if (updated && updated.progress) {
        setCurrentTask(updated);
      }
      setSelectedMessageIds(new Set());
      toast.success(
        isRtl
          ? (idsArray.length === 1 ? "پیام برای همه حذف شد." : `${idsArray.length} پیام برای همه حذف شدند.`)
          : "Message(s) deleted for everyone."
      );
    } catch (err: any) {
      console.error("Failed to delete progress message(s):", err);
      toast.error(err?.message || (isRtl ? "خطا در حذف پیام" : "Failed to delete message"));
      try {
        const fresh = await newTasksService.getTaskById(task.id);
        if (fresh) {
          setCurrentTask(fresh);
        }
      } catch {}
    } finally {
      setIsDeletingMessage(false);
      setDeletingMessages(null);
    }
  };

  // Close menus when clicking outside
  useEffect(() => {
    if (!showAttachMenu) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (showAttachMenu && attachMenuRef.current && !attachMenuRef.current.contains(e.target as Node)) {
        setShowAttachMenu(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [showAttachMenu]);

  const handleAttachMouseEnter = () => {
    if (attachMenuTimeoutRef.current) {
      clearTimeout(attachMenuTimeoutRef.current);
      attachMenuTimeoutRef.current = null;
    }
    setShowAttachMenu(true);
  };

  const handleAttachMouseLeave = () => {
    attachMenuTimeoutRef.current = setTimeout(() => {
      setShowAttachMenu(false);
    }, 220);
  };

  const handleInsertEmoji = (emoji: string) => {
    const textarea = textareaRef.current;
    if (textarea) {
      const start = textarea.selectionStart ?? progressContent.length;
      const end = textarea.selectionEnd ?? progressContent.length;
      const nextVal = progressContent.substring(0, start) + emoji + progressContent.substring(end);
      setProgressContent(nextVal);
      setTimeout(() => {
        textarea.focus();
        const newPos = start + emoji.length;
        textarea.setSelectionRange(newPos, newPos);
      }, 0);
    } else {
      setProgressContent((prev) => prev + emoji);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingOver(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingOver(false);
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      await handleStageAttachments(e.dataTransfer.files);
    }
  };

  const getDeadlineStatus = useCallback((deadline?: string | null) => {
    if (!deadline) return null;
    try {
      const parts = deadline.split("/").map(Number);
      if (parts.length === 3 && parts[0] > 1300 && parts[0] < 1500) {
        const curJ = getJalaliDate(new Date());
        const targetDays = parts[0] * 365 + parts[1] * 30 + parts[2];
        const curDays = curJ.year * 365 + curJ.month * 30 + curJ.day;
        const diff = targetDays - curDays;
        if (diff < 0) return { label: isRtl ? "مهلت گذشته است" : "Overdue", color: "text-rose-600 bg-rose-500/10 border-rose-500/30" };
        if (diff === 0) return { label: isRtl ? "سررسید امروز" : "Due Today", color: "text-amber-600 bg-amber-500/10 border-amber-500/30" };
        if (diff <= 2) return { label: isRtl ? `${diff} روز مانده (فوری)` : `${diff} days left`, color: "text-amber-600 bg-amber-500/10 border-amber-500/30" };
        return { label: isRtl ? `${diff} روز مانده` : `${diff} days left`, color: "text-emerald-600 bg-emerald-500/10 border-emerald-500/30" };
      }
      const d = new Date(deadline);
      if (!isNaN(d.getTime())) {
        const now = new Date();
        const diffMs = d.getTime() - now.getTime();
        const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
        if (diffDays < 0) return { label: isRtl ? "مهلت گذشته است" : "Overdue", color: "text-rose-600 bg-rose-500/10 border-rose-500/30" };
        if (diffDays === 0) return { label: isRtl ? "سررسید امروز" : "Due Today", color: "text-amber-600 bg-amber-500/10 border-amber-500/30" };
        return { label: isRtl ? `${diffDays} روز مانده` : `${diffDays} days left`, color: "text-emerald-600 bg-emerald-500/10 border-emerald-500/30" };
      }
    } catch {}
    return null;
  }, [isRtl]);

  const handleStartTask = async () => {
    setIsStartingTask(true);
    try {
      const updated = await newTasksService.startTask(
        task.id,
        currentUser.id,
        formatPersonName(currentUser.fullName || currentUser.fullNameFa || currentUser.name, locale) || (isRtl ? "کارشناس" : "Engineer")
      );
      setCurrentTask(updated);
      onTaskUpdated(updated);
      toast.success(
        isRtl
          ? "تسک با موفقیت وارد مرحله «در حال انجام» شد."
          : "Task moved to In Progress."
      );
    } catch (err: any) {
      toast.error(err?.message || (isRtl ? "خطا در شروع تسک" : "Failed to start task"));
    } finally {
      setIsStartingTask(false);
    }
  };

  const handleSaveDeadline = async (selectedDate?: Date) => {
    setIsSavingDeadline(true);
    try {
      let deadlineStr = "";
      if (selectedDate) {
        if (isRtl) {
          const j = getJalaliDate(selectedDate);
          deadlineStr = `${j.year}/${String(j.month).padStart(2, "0")}/${String(j.day).padStart(2, "0")}`;
        } else {
          deadlineStr = selectedDate.toISOString().split("T")[0];
        }
      }
      const updated = await newTasksService.updateTask(task.id, {
        deadline: deadlineStr || undefined,
      });
      setCurrentTask(updated);
      onTaskUpdated(updated);
      setIsEditingDeadline(false);
      toast.success(
        isRtl
          ? deadlineStr ? `مهلت تسک به ${deadlineStr} تنظیم شد.` : "مهلت زمانی تسک حذف گردید."
          : "Deadline updated."
      );
    } catch (err: any) {
      toast.error(err?.message || (isRtl ? "خطا در به‌روزرسانی مهلت" : "Failed to update deadline"));
    } finally {
      setIsSavingDeadline(false);
    }
  };

  const handleChatScroll = useCallback(() => {
    const el = messagesContainerRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    setShowScrollBottom(distanceFromBottom > 100);
  }, []);

  const scrollToBottom = useCallback((smooth = true) => {
    if (messagesContainerRef.current) {
      messagesContainerRef.current.scrollTo({
        top: messagesContainerRef.current.scrollHeight,
        behavior: smooth ? "smooth" : "auto",
      });
    } else if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: smooth ? "smooth" : "auto" });
    }
  }, []);

  // Sync when prop task changes
  useEffect(() => {
    setCurrentTask(task);
  }, [task]);

  // Initial scroll to bottom on mount
  useEffect(() => {
    scrollToBottom(false);
  }, [scrollToBottom]);

  // High-frequency auto-refresh polling (every 3s) with background unthrottled sync
  useEffect(() => {
    let isMounted = true;

    const syncTaskData = async () => {
      try {
        const fresh = await newTasksService.getTaskById(task.id);
        if (fresh && isMounted) {
          const oldLen = currentTask.progress?.length || 0;
          const newLen = fresh.progress?.length || 0;
          if (newLen !== oldLen || fresh.status !== currentTask.status) {
            // Check if new messages arrived from other participants
            if (newLen > oldLen) {
              const incoming = (fresh.progress || []).slice(oldLen);
              const myUid = currentUser?.id ? String(currentUser.id).trim().toLowerCase() : "";
              const fromOtherUser = incoming.some(
                (m) => m.author_id && String(m.author_id).trim().toLowerCase() !== myUid
              );
              if (fromOtherUser) {
                // Play deduplicated single chime
                playNotificationChime();

                // If window or tab is hidden/minimized, trigger native Windows desktop toast
                if (typeof document !== "undefined" && document.hidden) {
                  const lastMsg = incoming[incoming.length - 1];
                  triggerDesktopNotification({
                    title: isRtl
                      ? `پیام جدید در تسک: ${fresh.title}`
                      : `New message in: ${fresh.title}`,
                    body: `${formatPersonName(lastMsg.author_name, locale)}: ${formatSystemEventContent(lastMsg.content, isRtl, lastMsg.author_name)}`,
                    actionUrl: `/tasks`,
                    tag: `task-${fresh.id}-${lastMsg.id}`,
                  });
                }
              }
            }

            setCurrentTask(fresh);
            onTaskUpdated(fresh);
            setTimeout(() => scrollToBottom(true), 50);
          }
        }
      } catch {
        // ignore background poll errors
      }
    };

    const interval = setInterval(syncTaskData, 3000);

    const handleFocusOrVisible = () => {
      if (typeof document !== "undefined" && !document.hidden) {
        syncTaskData();
      }
    };
    document.addEventListener("visibilitychange", handleFocusOrVisible);
    window.addEventListener("focus", handleFocusOrVisible);

    return () => {
      isMounted = false;
      clearInterval(interval);
      document.removeEventListener("visibilitychange", handleFocusOrVisible);
      window.removeEventListener("focus", handleFocusOrVisible);
    };
  }, [task.id, currentTask.progress?.length, currentTask.status, currentUser.id, isRtl, onTaskUpdated, scrollToBottom]);

  const handleStageAttachments = async (files: FileList | File[] | null) => {
    if (!files) return;
    const fileList = Array.from(files);
    if (fileList.length === 0) return;

    // Create immediate staged items with local blob URLs (0ms instant preview)
    const newItems: StagedAttachment[] = fileList.map((file) => {
      const isImg =
        file.type.startsWith("image/") ||
        /\.(jpg|jpeg|png|webp|gif|svg|bmp|avif|heic)$/i.test(file.name);
      const stagingId = `staging_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
      let previewUrl: string | undefined = undefined;
      try {
        if (isImg && typeof window !== "undefined" && window.URL) {
          previewUrl = window.URL.createObjectURL(file);
        }
      } catch {}

      return {
        stagingId,
        id: stagingId,
        name: file.name,
        size: formatBytes(file.size),
        type: file.name.split(".").pop()?.toLowerCase() || (isImg ? "image" : "file"),
        url: previewUrl,
        previewUrl,
        file,
        isUploading: true,
      };
    });

    setPendingAttachments((prev) => [...prev, ...newItems]);

    // Concurrently upload to /api/tasks/upload in background
    for (const item of newItems) {
      if (!item.file) continue;
      try {
        const uploaded = await newTasksService.uploadAttachment(item.file);
        setPendingAttachments((prev) =>
          prev.map((p) =>
            p.stagingId === item.stagingId
              ? {
                  ...p,
                  ...uploaded,
                  previewUrl: p.previewUrl || uploaded.url,
                  isUploading: false,
                }
              : p
          )
        );
      } catch (err: any) {
        // Fallback: convert to base64 DataURL so user never loses file
        try {
          const fallback = await readAttachmentFile(item.file);
          setPendingAttachments((prev) =>
            prev.map((p) =>
              p.stagingId === item.stagingId
                ? {
                    ...p,
                    ...fallback,
                    previewUrl: fallback.url,
                    isUploading: false,
                  }
                : p
            )
          );
        } catch (inner: any) {
          toast.error(
            err?.message || (isRtl ? `خطا در آپلود ${item.name}` : `Failed to upload ${item.name}`)
          );
          setPendingAttachments((prev) => prev.filter((p) => p.stagingId !== item.stagingId));
        }
      }
    }
  };

  const removePendingAttachment = (stagingId: string) => {
    setPendingAttachments((prev) => {
      const target = prev.find((item) => item.stagingId === stagingId);
      if (
        target?.previewUrl &&
        target.previewUrl.startsWith("blob:") &&
        typeof window !== "undefined"
      ) {
        try {
          window.URL.revokeObjectURL(target.previewUrl);
        } catch {}
      }
      return prev.filter((item) => item.stagingId !== stagingId);
    });
  };

  const status = STATUS_CONFIG[task.status] || STATUS_CONFIG.todo;
  const priority = PRIORITY_CONFIG[task.priority] || PRIORITY_CONFIG.medium;

  const handleSendProgress = async () => {
    if (!progressContent.trim() && pendingAttachments.length === 0) return;
    if (isSending) return;

    if (pendingAttachments.some((a) => a.isUploading)) {
      toast.info(
        isRtl
          ? "لطفاً تا اتمام بارگذاری فایل‌ها صبور باشید..."
          : "Please wait for attachments to upload..."
      );
      return;
    }

    const textToSend = progressContent.trim();
    const attachmentsToSend: TaskAttachmentItem[] = pendingAttachments.map((att) => ({
      id: att.id,
      name: att.name,
      size: att.size,
      type: att.type,
      url: att.url || att.previewUrl,
      uploaded_at: att.uploaded_at || new Date().toISOString(),
    }));

    const currentReply = replyingTo
      ? { id: replyingTo.id, author_name: replyingTo.author_name, content: replyingTo.content }
      : null;

    // Optimistic entry for instant 0ms chat feel
    const optimisticMsg: NewTaskProgress = {
      id: `opt_${Date.now()}`,
      author_id: currentUser.id,
      author_name: formatPersonName(currentUser.fullName || currentUser.fullNameFa || currentUser.name, locale) || (isRtl ? "کاربر" : "User"),
      author_role: formatRoleName(currentUser.role, locale) || (isRtl ? "کارشناس" : "Engineer"),
      content: textToSend,
      attachments: attachmentsToSend,
      created_at: new Date().toISOString(),
      is_admin_note: isAdmin,
      reply_to: currentReply,
    };

    setReplyingTo(null);
    setShowAttachMenu(false);
    setProgressContent("");
    setPendingAttachments([]);
    setCurrentTask((prev) => ({
      ...prev,
      status: prev.status === "todo" ? "in_progress" : prev.status,
      progress: [...(prev.progress || []), optimisticMsg],
    }));
    setTimeout(() => scrollToBottom(true), 25);

    setIsSending(true);
    try {
      const updatedTask = await newTasksService.addProgress(task.id, {
        author_id: currentUser.id,
        author_name: formatPersonName(currentUser.fullName || currentUser.fullNameFa || currentUser.name, locale) || (isRtl ? "کاربر" : "User"),
        author_role: formatRoleName(currentUser.role, locale) || (isRtl ? "کارشناس" : "Engineer"),
        content: textToSend,
        attachments: attachmentsToSend,
        is_admin_note: isAdmin,
        reply_to: currentReply,
      });
      setCurrentTask(updatedTask);
      onTaskUpdated(updatedTask);
      setTimeout(() => scrollToBottom(true), 40);
    } catch (err: any) {
      toast.error(err?.message || (isRtl ? "خطا در ارسال پیام" : "Failed to send message"));
      setProgressContent(textToSend);
      setPendingAttachments(
        attachmentsToSend.map((a) => ({ ...a, stagingId: a.id || `staging_${Date.now()}` }))
      );
      if (currentReply) setReplyingTo(currentReply);
    } finally {
      setIsSending(false);
    }
  };

  const handleApprove = async () => {
    if (!confirm(isRtl ? "آیا از تایید و بستن این تسک اطمینان دارید؟" : "Approve and close this task?")) return;
    setIsApprovingTask(true);
    try {
      const updatedTask = await newTasksService.approveTask(
        task.id,
        currentUser.id,
        formatPersonName(currentUser.fullName || currentUser.fullNameFa || currentUser.name, locale) || (isRtl ? "مدیر" : "Manager")
      );
      onTaskUpdated(updatedTask);
      toast.success(isRtl ? "تسک تایید و بسته شد." : "Task approved and closed.");
    } catch (err: any) {
      toast.error(err?.message || (isRtl ? "خطا در تایید تسک" : "Failed to approve task"));
    } finally {
      setIsApprovingTask(false);
    }
  };

  const handleSubmitForReview = async () => {
    if (!confirm(isRtl ? "آیا از تکمیل فعالیت‌ها و ارسال تسک جهت بازبینی و تایید نهایی مدیر اطمینان دارید؟" : "Submit task for manager review?")) return;
    setIsSubmittingReview(true);
    try {
      const updatedTask = await newTasksService.submitForReview(
        task.id,
        currentUser.id,
        formatPersonName(currentUser.fullName || currentUser.fullNameFa || currentUser.name, locale) || (isRtl ? "کارشناس" : "Engineer")
      );
      onTaskUpdated(updatedTask);
      toast.success(isRtl ? "تسک به مرحله بازبینی و تایید مدیر منتقل گردید." : "Task submitted for manager review.");
    } catch (err: any) {
      toast.error(err?.message || (isRtl ? "خطا در ارسال جهت بررسی" : "Failed to submit for review"));
    } finally {
      setIsSubmittingReview(false);
    }
  };

  const handleRequestChanges = async () => {
    if (!changesFeedback.trim()) {
      toast.error(isRtl ? "لطفاً توضیحات و موارد نیازمند اصلاح را وارد کنید." : "Please enter revision feedback.");
      return;
    }
    setIsRequestingChanges(true);
    try {
      const updatedTask = await newTasksService.requestChanges(
        task.id,
        currentUser.id,
        formatPersonName(currentUser.fullName || currentUser.fullNameFa || currentUser.name, locale) || (isRtl ? "مدیر" : "Manager"),
        changesFeedback.trim()
      );
      onTaskUpdated(updatedTask);
      setShowChangesBox(false);
      setChangesFeedback("");
      toast.success(isRtl ? "درخواست اصلاحات ثبت و وضعیت تسک به «در حال انجام» بازگردانده شد." : "Changes requested.");
    } catch (err: any) {
      toast.error(err?.message || (isRtl ? "خطا در ثبت درخواست اصلاحات" : "Failed to request changes"));
    } finally {
      setIsRequestingChanges(false);
    }
  };

  const isCreator = Boolean(
    currentUser && (
      currentUser.id === currentTask.created_by ||
      currentUser.email === currentTask.created_by ||
      (currentTask.created_by_name && (
        currentUser.fullName === currentTask.created_by_name ||
        currentUser.fullNameFa === currentTask.created_by_name ||
        currentUser.name === currentTask.created_by_name
      ))
    )
  );
  const effectiveIsAdmin = isAdmin || currentUser?.role === "admin" || currentUser?.role === "superadmin";
  const canControlTask = effectiveIsAdmin || isCreator;
  const canToggleSubtask = canControlTask;

  const handleToggleSubtask = async (subtaskId: string, isDone: boolean) => {
    if (!canToggleSubtask) {
      toast.error(isRtl ? "تنها سازنده تسک و ادمین مجاز به تیک زدن و تغییر وضعیت مراحل هستند." : "Only task creator and admin can toggle steps.");
      return;
    }
    const prevTask = currentTask;
    const authorName = formatPersonName(currentUser.fullName || currentUser.fullNameFa || currentUser.name, locale) || (isRtl ? "کاربر" : "User");

    // 0ms instantaneous optimistic update
    const updatedSubtasks = (currentTask.subtasks || []).map((s) => {
      if (s.id === subtaskId) {
        return {
          ...s,
          is_done: isDone,
          completed_by_id: isDone ? currentUser.id : undefined,
          completed_by_name: isDone ? authorName : undefined,
          completed_at: isDone ? new Date().toISOString() : undefined,
        };
      }
      return s;
    });

    const optimisticTask: NewTask = {
      ...currentTask,
      subtasks: updatedSubtasks,
    };
    setCurrentTask(optimisticTask);
    onTaskUpdated(optimisticTask);

    try {
      const updatedTask = await newTasksService.toggleSubtask(
        currentTask.id,
        subtaskId,
        isDone,
        {
          id: currentUser.id,
          name: authorName,
        },
        updatedSubtasks
      );
      setCurrentTask(updatedTask);
      onTaskUpdated(updatedTask);
    } catch (err: any) {
      // Revert optimistic update on failure
      setCurrentTask(prevTask);
      onTaskUpdated(prevTask);
      toast.error(err?.message || (isRtl ? "خطا در تغییر وضعیت ریزتسک" : "Failed to update subtask"));
    }
  };

  const handleDelete = async () => {
    if (!confirm(isRtl ? `آیا از حذف تسک "${task.title}" اطمینان دارید؟` : `Delete task "${task.title}"?`)) return;
    try {
      await newTasksService.deleteTask(task.id);
      toast.success(isRtl ? "تسک حذف شد." : "Task deleted.");
      onTaskDeleted?.();
    } catch (err: any) {
      toast.error(err?.message || "Failed to delete task");
    }
  };

  // Fetch real system personnel for assignee assignment when allowed
  useEffect(() => {
    if (!canControlTask || personnelList.length > 0) return;
    let isMounted = true;
    async function fetchPersonnel() {
      setIsLoadingPersonnel(true);
      try {
        const res = await fetch("/api/admin/users?limit=100");
        if (res.ok) {
          const json = await res.json();
          const items: any[] = Array.isArray(json) ? json : (json.data || json.users || []);
          if (isMounted) {
            const mapped: SystemPersonnel[] = filterActivePersonnel(items).map((u) => {
              const displayName = u.fullNameFa || u.name || u.fullName || u.email?.split("@")[0] || "کاربر";
              return {
                id: String(u.id),
                name: displayName,
                fullName: u.fullName,
                fullNameFa: u.fullNameFa,
                email: u.email || "",
                jobTitle: u.jobTitle || u.role || "کارشناس",
                role: u.role,
                department: u.department,
                company: u.company || (u.companyId === "nano" ? "نانو پالایش سرام" : "یورو اسلات پارس"),
                avatarColor: u.avatarColor || "#0284c7",
                avatar: u.avatar,
              };
            });
            setPersonnelList(mapped);
          }
        }
      } catch (err) {
        console.error("Failed to load personnel list for task assignees:", err);
      } finally {
        if (isMounted) setIsLoadingPersonnel(false);
      }
    }
    fetchPersonnel();
    return () => {
      isMounted = false;
    };
  }, [canControlTask, personnelList.length]);

  const filteredPersonnel = useMemo(() => {
    if (!assigneeSearchQuery.trim()) return personnelList;
    const q = assigneeSearchQuery.toLowerCase().trim();
    return personnelList.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        (p.fullName && p.fullName.toLowerCase().includes(q)) ||
        (p.fullNameFa && p.fullNameFa.toLowerCase().includes(q)) ||
        (p.email && p.email.toLowerCase().includes(q)) ||
        (p.jobTitle && p.jobTitle.toLowerCase().includes(q)) ||
        (p.department && p.department.toLowerCase().includes(q))
    );
  }, [personnelList, assigneeSearchQuery]);

  const handleToggleAssignee = async (person: SystemPersonnel) => {
    if (!canControlTask) {
      toast.error(isRtl ? "تنها سازنده تسک و ادمین مجاز به ویرایش مجریان هستند." : "Only task creator and admin can edit assignees.");
      return;
    }
    if (isUpdatingAssignees) return;

    const personId = String(person.id);
    const currentAssignees = currentTask.assignees || [];
    const isAssigned = currentAssignees.some((a) => String(a.userId) === personId);

    const prevTask = currentTask;
    let nextAssignees: NewTaskAssignee[];

    if (isAssigned) {
      nextAssignees = currentAssignees.filter((a) => String(a.userId) !== personId);
    } else {
      const newAssignee: NewTaskAssignee = {
        userId: personId,
        name: person.name,
        email: person.email,
        role: person.jobTitle || person.role,
        avatar: person.avatar,
      };
      nextAssignees = [...currentAssignees, newAssignee];
    }

    const optimisticTask: NewTask = {
      ...currentTask,
      assignees: nextAssignees,
    };
    setCurrentTask(optimisticTask);
    onTaskUpdated(optimisticTask);
    setIsUpdatingAssignees(true);

    try {
      const updatedTask = await newTasksService.updateTask(currentTask.id, {
        assignees: nextAssignees,
      });
      setCurrentTask(updatedTask);
      onTaskUpdated(updatedTask);
      toast.success(
        isAssigned
          ? (isRtl ? `${formatPersonName(person.name, locale)} از لیست مجریان تسک حذف شد.` : `${formatPersonName(person.name, locale)} removed from assignees.`)
          : (isRtl ? `${formatPersonName(person.name, locale)} به عنوان مجری تسک افزوده شد.` : `${formatPersonName(person.name, locale)} added as assignee.`)
      );
    } catch (err: any) {
      setCurrentTask(prevTask);
      onTaskUpdated(prevTask);
      toast.error(err?.message || (isRtl ? "خطا در به‌روزرسانی لیست مجریان" : "Failed to update assignees"));
    } finally {
      setIsUpdatingAssignees(false);
    }
  };

  const handleRemoveAssignee = async (userId: string, name: string) => {
    if (!canControlTask) {
      toast.error(isRtl ? "تنها سازنده تسک و ادمین مجاز به حذف مجری هستند." : "Only task creator and admin can remove assignees.");
      return;
    }
    if (isUpdatingAssignees) return;

    const prevTask = currentTask;
    const currentAssignees = currentTask.assignees || [];
    const nextAssignees = currentAssignees.filter((a) => String(a.userId) !== String(userId));

    const optimisticTask: NewTask = {
      ...currentTask,
      assignees: nextAssignees,
    };
    setCurrentTask(optimisticTask);
    onTaskUpdated(optimisticTask);
    setIsUpdatingAssignees(true);

    try {
      const updatedTask = await newTasksService.updateTask(currentTask.id, {
        assignees: nextAssignees,
      });
      setCurrentTask(updatedTask);
      onTaskUpdated(updatedTask);
      toast.success(isRtl ? `${formatPersonName(name, locale)} از لیست مجریان تسک حذف شد.` : `${formatPersonName(name, locale)} removed from assignees.`);
    } catch (err: any) {
      setCurrentTask(prevTask);
      onTaskUpdated(prevTask);
      toast.error(err?.message || (isRtl ? "خطا در حذف مجری" : "Failed to remove assignee"));
    } finally {
      setIsUpdatingAssignees(false);
    }
  };

  const doneSubtasks = currentTask.subtasks?.filter((s) => s.is_done).length ?? 0;
  const totalSubtasks = currentTask.subtasks?.length ?? 0;

  return (
    <div className="max-w-[1580px] w-full mx-auto pb-8">
      {/* Top Header: Title with Back Button (Profile Manager Style) */}
      <div className="flex items-center gap-3 sm:gap-4 mb-5">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={handleBack}
          className="rounded-full hover:bg-muted/60 size-10 shrink-0 cursor-pointer"
          title={isRtl ? "بازگشت" : "Back"}
        >
          <ArrowLeft className="size-6 text-foreground rtl:rotate-180" />
        </Button>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 flex-wrap mb-1">
            <span className={cn("text-[11px] font-bold px-2.5 py-0.5 rounded-full", status.color)}>
              {isRtl ? status.labelFa : status.labelEn}
            </span>
            <span className={cn("text-[11px] font-bold px-2 py-0.5 rounded-full bg-muted/60", priority.color)}>
              {isRtl ? priority.labelFa : priority.labelEn}
            </span>
            {currentTask.is_approved && (
              <span className="text-[11px] font-bold text-emerald-600 bg-emerald-100 dark:bg-emerald-900/30 px-2.5 py-0.5 rounded-full flex items-center gap-1">
                <ShieldCheck className="size-3" />
                {isRtl ? "تایید شده" : "Approved"}
              </span>
            )}
          </div>
          <h1 className="text-xl sm:text-2xl md:text-3xl font-bold text-foreground truncate leading-tight">
            {currentTask.title}
          </h1>
        </div>
      </div>

      {/* 2-Column Responsive Layout: Segment Lists (Col 1) + Live Task Chat Column (Col 2) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start w-full">
        {/* ── Left / Main Column: Segment Lists (سگمنت لیست‌ها) ── */}
        <div className="lg:col-span-7 xl:col-span-7 flex flex-col space-y-4 min-w-0">
          {/* ======================================================== */}
          {/* SEGMENT 1: مشخصات و اطلاعات تسک (Task Details & Approve) */}
          {/* ======================================================== */}
        <div className="segmented-list flex flex-col gap-[2px] w-full">
          {/* Accordion Header as authentic segmented-item */}
          <div
            role="button"
            tabIndex={0}
            onClick={() => toggleSegment("details")}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                toggleSegment("details");
              }
            }}
            className={cn(
              "segmented-item group relative flex items-center justify-between gap-3 p-4 sm:p-5 w-full outline-none cursor-pointer border border-border/60 shadow-xs text-start select-none",
              getSegmentedAccordionHeaderClass(openSegments.details, { isTopRounded: true, fullCapsuleWhenClosed: true })
            )}
          >
            <div className="flex items-center gap-3 min-w-0 flex-1">
              <div className="p-2 rounded-xl bg-primary/10 text-primary shrink-0">
                <FolderKanban className="size-5" />
              </div>
              <div className="min-w-0 flex-1">
                <h3 className="text-sm sm:text-base font-bold text-foreground truncate leading-snug">
                  {isRtl ? "مشخصات و جزئیات تکمیلی تسک" : "Task Details & Information"}
                </h3>
                <p className="text-xs text-muted-foreground truncate mt-0.5">
                  {currentTask.project_name ? `${currentTask.project_name} · ` : ""}
                  {currentTask.assignees?.length > 0
                    ? (currentTask.assignees.length <= 3
                        ? currentTask.assignees.map((a) => formatPersonName(a.name, locale)).join(isRtl ? "، " : ", ")
                        : (isRtl
                            ? `${currentTask.assignees.slice(0, 3).map((a) => formatPersonName(a.name, locale)).join("، ")} و ${(currentTask.assignees.length - 3)} نفر دیگر`
                            : `${currentTask.assignees.slice(0, 3).map((a) => formatPersonName(a.name, locale)).join(", ")} and ${currentTask.assignees.length - 3} more`))
                    : (isRtl ? "بدون مجری" : "No assignees")}
                </p>
              </div>
            </div>

            {/* Action on Item 1: APPROVE BUTTON & Controls */}
            <div className="flex items-center gap-2 shrink-0">
              {canControlTask && !currentTask.is_approved && currentTask.status !== "cancelled" && (
                <Button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleApprove();
                  }}
                  disabled={isApprovingTask}
                  size="sm"
                  className="rounded-xl h-8 px-3.5 text-xs font-bold gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs cursor-pointer shrink-0"
                  title={isRtl ? "تایید نهایی و مختومه کردن تسک" : "Approve & Complete Task"}
                >
                  {isApprovingTask ? (
                    <Loader2 className="size-3.5 animate-spin" />
                  ) : (
                    <ShieldCheck className="size-3.5" />
                  )}
                  <span>{isRtl ? "تایید نهایی تسک" : "Approve Task"}</span>
                </Button>
              )}

              {isAdmin && onTaskDeleted && (
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-8 hover:bg-destructive/10 hover:text-destructive rounded-xl shrink-0"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDelete();
                  }}
                  title={isRtl ? "حذف تسک" : "Delete task"}
                >
                  <Trash2 className="size-4" />
                </Button>
              )}

              <div className="size-8 rounded-full bg-muted/40 hover:bg-muted/70 flex items-center justify-center text-muted-foreground transition-colors shrink-0">
                <ChevronDown className={cn("size-4 transition-transform duration-200", openSegments.details && "rotate-180")} />
              </div>
            </div>
          </div>

          {/* Accordion Body for Item 1 */}
          <AnimatePresence initial={false}>
            {openSegments.details && (
              <motion.div
                key="details-body"
                initial={segmentedAccordionMotion.initial}
                animate={segmentedAccordionMotion.animate}
                exit={segmentedAccordionMotion.exit}
                className="flex flex-col overflow-hidden gap-[2px]"
              >
                <div className="segmented-item no-hover-bg rounded-t-[6px] rounded-b-[32px] p-5 w-full border border-border/60 shadow-xs space-y-4">
            {currentTask.description && (
              <p className="pt-4 text-sm text-muted-foreground leading-relaxed">
                {currentTask.description}
              </p>
            )}

            {/* Meta info */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-3 border-t border-border/40">
              {/* Project linkage */}
              <div className="flex items-start gap-2">
                <FolderKanban className="size-4 text-muted-foreground shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs text-muted-foreground mb-0.5">{isRtl ? "پروژه مرتبط" : "Linked Project"}</p>
                  <p className="text-sm font-semibold text-foreground">
                    {currentTask.project_name ? (
                      <span className="text-primary font-bold">
                        {currentTask.project_esp_number ? `${currentTask.project_esp_number} - ` : ""}
                        {currentTask.project_name}
                      </span>
                    ) : (
                      <span className="text-muted-foreground">{isRtl ? "تسک مستقل (عمومی)" : "Independent Task"}</span>
                    )}
                  </p>
                </div>
              </div>

              {/* Task Creator */}
              <div className="flex items-start gap-2">
                <ShieldCheck className="size-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs text-muted-foreground mb-0.5">{isRtl ? "سازنده تسک" : "Task Creator"}</p>
                  <p className="text-sm font-semibold text-foreground flex items-center gap-1.5">
                    <span>{formatPersonName(currentTask.created_by_name || (isRtl ? "مدیر سیستم" : "System Admin"), locale)}</span>
                    <Badge variant="outline" className="text-[10px] h-4 px-1.5 font-normal bg-emerald-500/10 text-emerald-600 border-emerald-500/20">
                      {isRtl ? "ایجادکننده" : "Creator"}
                    </Badge>
                  </p>
                </div>
              </div>

              {/* Deadline Block */}
              <div className="flex items-start gap-2 min-w-[200px]">
                <Clock className="size-4 text-muted-foreground shrink-0 mt-0.5" />
                <div className="flex-1">
                  <div className="flex items-center justify-between gap-1 mb-0.5">
                    <p className="text-xs text-muted-foreground">{isRtl ? "مهلت تحویل (Deadline)" : "Deadline"}</p>
                    {isAdmin && !isEditingDeadline && (
                      <button
                        type="button"
                        onClick={() => setIsEditingDeadline(true)}
                        className="text-[10px] text-primary hover:underline flex items-center gap-0.5 font-medium cursor-pointer"
                      >
                        <Edit2 className="size-2.5" />
                        <span>{currentTask.deadline ? (isRtl ? "ویرایش" : "Edit") : (isRtl ? "+ تنظیم مهلت" : "+ Set")}</span>
                      </button>
                    )}
                  </div>

                  {isEditingDeadline ? (
                    <div className="flex items-center gap-1.5 mt-1">
                      <div className="w-[160px]">
                        <DatePicker
                          value={deadlineDate}
                          onChange={(d) => {
                            setDeadlineDate(d);
                            handleSaveDeadline(d);
                          }}
                          placeholder={isRtl ? "انتخاب تاریخ..." : "Select date..."}
                          className="h-8 text-xs"
                        />
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => setIsEditingDeadline(false)}
                        className="h-8 px-2 text-xs"
                      >
                        <X className="size-3" />
                      </Button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2 flex-wrap mt-0.5">
                      <span className="text-sm font-semibold fa-num">
                        {currentTask.deadline || (isRtl ? "تعیین نشده" : "Not set")}
                      </span>
                      {currentTask.deadline && (
                        <span
                          className={cn(
                            "text-[10px] font-bold px-2 py-0.5 rounded-full border fa-num",
                            getDeadlineStatus(currentTask.deadline)?.color || "text-slate-600 bg-muted border-border/40"
                          )}
                        >
                          {getDeadlineStatus(currentTask.deadline)?.label}
                        </span>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {currentTask.company && (
                <div className="flex items-start gap-2">
                  <Building2 className="size-4 text-muted-foreground shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs text-muted-foreground mb-0.5">{isRtl ? "شرکت" : "Company"}</p>
                    <p className="text-sm font-semibold">{currentTask.company}</p>
                  </div>
                </div>
              )}

              {currentTask.tags?.length > 0 && (
                <div className="flex items-start gap-2">
                  <Tag className="size-4 text-muted-foreground shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs text-muted-foreground mb-0.5">{isRtl ? "تگ‌ها" : "Tags"}</p>
                    <div className="flex flex-wrap gap-1">
                      {currentTask.tags.map((t) => (
                        <span key={t} className="text-xs bg-primary/10 text-primary rounded-full px-2 py-0.5">{t}</span>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Dedicated Assignees Container (Supports dynamic add/remove by creator & admin) */}
            <div className="pt-3 border-t border-border/40">
              <div className="flex items-start gap-2.5">
                <Users className="size-4 text-primary shrink-0 mt-1" />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2 mb-2 flex-wrap">
                    <div className="flex items-center gap-2">
                      <p className="text-xs font-semibold text-foreground">
                        {isRtl ? `مجری یا مجریان تسک (${currentTask.assignees?.length || 0} نفر)` : `Performers / Assignees (${currentTask.assignees?.length || 0})`}
                      </p>
                      {(currentTask.assignees?.length || 0) > 8 && (
                        <span className="text-[10px] text-muted-foreground fa-num hidden sm:inline">
                          {isRtl ? "برای مشاهده همه اعضا اسکرول کنید" : "Scroll to view all"}
                        </span>
                      )}
                    </div>
                    {canControlTask && (
                      <Popover open={isAssigneePopoverOpen} onOpenChange={setIsAssigneePopoverOpen}>
                        <PopoverTrigger asChild>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="h-7 px-2 text-xs font-medium text-primary hover:text-primary hover:bg-primary/10 rounded-lg gap-1.5 cursor-pointer"
                          >
                            <UserPlus className="size-3.5" />
                            <span>{isRtl ? "مدیریت / افزودن مجری" : "Manage / Add Assignee"}</span>
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent
                          align={isRtl ? "start" : "end"}
                          sideOffset={6}
                          className="w-72 sm:w-80 p-3 rounded-2xl bg-card border border-border shadow-xl space-y-2.5 z-50"
                        >
                          <div className="flex items-center justify-between pb-2 border-b border-border/60">
                            <span className="text-xs font-bold text-foreground flex items-center gap-1.5">
                              <Users className="size-3.5 text-primary" />
                              <span>{isRtl ? "تخصیص مجریان تسک" : "Assign Team Members"}</span>
                            </span>
                            <span className="text-[10px] text-muted-foreground fa-num">
                              {currentTask.assignees?.length || 0} {isRtl ? "نفر انتخاب‌شده" : "selected"}
                            </span>
                          </div>

                          <div className="relative">
                            <Search className="absolute start-2.5 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground pointer-events-none" />
                            <Input
                              value={assigneeSearchQuery}
                              onChange={(e) => setAssigneeSearchQuery(e.target.value)}
                              placeholder={isRtl ? "جستجوی نام یا سمت..." : "Search member..."}
                              className="h-8 ps-8 text-xs rounded-xl bg-muted/30"
                              autoFocus
                            />
                          </div>

                          <div className="max-h-56 overflow-y-auto space-y-1 pe-1 scrollbar-thin">
                            {isLoadingPersonnel ? (
                              <div className="py-6 flex flex-col items-center justify-center gap-1.5 text-muted-foreground text-xs">
                                <Loader2 className="size-4 animate-spin text-primary" />
                                <span>{isRtl ? "در حال دریافت لیست پرسنل..." : "Loading personnel..."}</span>
                              </div>
                            ) : filteredPersonnel.length === 0 ? (
                              <div className="py-5 text-center text-xs text-muted-foreground">
                                {isRtl ? "موردی یافت نشد." : "No members found."}
                              </div>
                            ) : (
                              filteredPersonnel.map((person) => {
                                const isAssigned = (currentTask.assignees || []).some(
                                  (a) => String(a.userId) === String(person.id)
                                );
                                return (
                                  <button
                                    key={person.id}
                                    type="button"
                                    onClick={() => handleToggleAssignee(person)}
                                    disabled={isUpdatingAssignees}
                                    className={cn(
                                      "w-full flex items-center justify-between gap-2 p-1.5 rounded-xl text-start transition-colors cursor-pointer text-xs",
                                      isAssigned
                                        ? "bg-primary/10 text-primary font-medium hover:bg-primary/15"
                                        : "hover:bg-muted text-foreground"
                                    )}
                                  >
                                    <div className="flex items-center gap-2 min-w-0">
                                      <span
                                        className="size-6 rounded-full flex items-center justify-center text-[10px] font-bold text-white shrink-0 shadow-2xs overflow-hidden"
                                        style={{ backgroundColor: person.avatarColor || "#0284c7" }}
                                      >
                                        {person.avatar ? (
                                          <img src={person.avatar} alt="" className="size-full object-cover" />
                                        ) : (
                                          formatPersonName(person.name, locale).charAt(0)
                                        )}
                                      </span>
                                      <div className="min-w-0">
                                        <p className="truncate text-xs font-semibold leading-tight">
                                          {formatPersonName(person.name, locale)}
                                        </p>
                                        {person.jobTitle && (
                                          <p className="truncate text-[10px] text-muted-foreground leading-tight">
                                            {person.jobTitle}
                                          </p>
                                        )}
                                      </div>
                                    </div>
                                    <div className="shrink-0 flex items-center">
                                      {isAssigned ? (
                                        <span className="size-5 rounded-full bg-primary text-primary-foreground flex items-center justify-center">
                                          <Check className="size-3" />
                                        </span>
                                      ) : (
                                        <span className="size-5 rounded-full border border-border/80 flex items-center justify-center text-muted-foreground hover:border-primary/50">
                                          <Plus className="size-3" />
                                        </span>
                                      )}
                                    </div>
                                  </button>
                                );
                              })
                            )}
                          </div>
                        </PopoverContent>
                      </Popover>
                    )}
                  </div>
                  {currentTask.assignees?.length > 0 ? (
                    <div className="max-h-36 overflow-y-auto pe-1 flex flex-wrap gap-1.5 scrollbar-thin">
                      {currentTask.assignees.map((a, idx) => (
                        <span
                          key={a.userId || idx}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium bg-muted/60 hover:bg-muted text-foreground border border-border/50 shadow-2xs transition-colors group"
                          title={a.email || undefined}
                        >
                          <span className="size-5 rounded-full bg-primary/10 text-primary flex items-center justify-center text-[10px] font-bold">
                            {formatPersonName(a.name, locale).slice(0, 1)}
                          </span>
                          <span className="truncate max-w-[160px]">{formatPersonName(a.name, locale)}</span>
                          {canControlTask && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleRemoveAssignee(a.userId, a.name);
                              }}
                              disabled={isUpdatingAssignees}
                              aria-label={isRtl ? `حذف ${a.name} از مجریان` : `Remove ${a.name}`}
                              title={isRtl ? `حذف ${a.name} از مجریان` : `Remove ${a.name}`}
                              className="size-4 rounded-full flex items-center justify-center text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors ms-0.5 rtl:me-0.5 rtl:ms-0 cursor-pointer disabled:opacity-50"
                            >
                              <X className="size-3" />
                            </button>
                          )}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs text-muted-foreground italic">
                        {isRtl ? "هنوز مجری مشخصی برای این تسک تخصیص نیافته است." : "No assignees assigned yet."}
                      </p>
                      {canControlTask && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => setIsAssigneePopoverOpen(true)}
                          className="h-6 text-[11px] px-2 rounded-md border-dashed"
                        >
                          <Plus className="size-3 me-1" />
                          <span>{isRtl ? "افزودن اولین مجری" : "Add first assignee"}</span>
                        </Button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Automated Task Lifecycle Tracker */}
            <div className="pt-3 border-t border-border/40 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-muted-foreground flex items-center gap-1.5">
                  <Clock className="size-3.5 text-primary" />
                  <span>{isRtl ? "چرخه عمر و وضعیت خودکار تسک:" : "Automated Task Lifecycle:"}</span>
                </span>
                <span className={cn("text-[11px] font-bold px-3 py-1 rounded-full", status.color)}>
                  {isRtl ? status.labelFa : status.labelEn}
                </span>
              </div>

              {/* 4-Step Lifecycle Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {LIFECYCLE_STEPS.map((step) => {
                  const isActive = currentTask.status === step.key;
                  const isPast =
                    (step.key === "todo" && currentTask.status !== "todo") ||
                    (step.key === "in_progress" && (currentTask.status === "review" || currentTask.status === "done")) ||
                    (step.key === "review" && currentTask.status === "done");

                  return (
                    <div
                      key={step.key}
                      className={cn(
                        "p-3 rounded-2xl border transition-all text-start flex flex-col justify-between min-h-[72px]",
                        isActive
                          ? "bg-primary/10 border-primary text-primary font-bold shadow-xs ring-2 ring-primary/20"
                          : isPast
                          ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-300 font-semibold"
                          : "bg-muted/20 border-border/40 text-muted-foreground"
                      )}
                    >
                      <div className="flex items-center justify-between gap-1 mb-1">
                        <span className="text-xs font-bold leading-tight truncate">
                          {isRtl ? step.labelFa : step.labelEn}
                        </span>
                        {isPast && <CheckCircle2 className="size-3.5 text-emerald-600 shrink-0" />}
                        {isActive && <span className="size-2 rounded-full bg-primary animate-pulse shrink-0" />}
                      </div>
                      <span className="text-[10px] opacity-75 truncate">{isRtl ? step.descFa : step.descEn}</span>
                    </div>
                  );
                })}
              </div>

              {/* Workflow Action Bar */}
              <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
                <p className="text-[11px] text-muted-foreground flex items-center gap-1.5">
                  <AlertCircle className="size-3.5 text-primary shrink-0" />
                  <span>
                    {currentTask.status === "todo"
                      ? (isRtl
                          ? "تسک در انتظار شروع: با کلیک بر روی «شروع انجام تسک» یا ارسال پیام در بخش گفتگو، تسک به «در حال انجام» منتقل می‌شود."
                          : "Task ready: Click 'Start Working on Task' or send a message to transition to In Progress.")
                      : isRtl
                      ? "وضعیت تسک با ثبت گزارش، پیشرفت زیرفعالیت‌ها و تایید مدیریت به‌صورت خودکار به‌روزرسانی می‌شود."
                      : "Task status transitions automatically through reports, subtasks, and managerial approval."}
                  </span>
                </p>

                <div className="flex items-center gap-2 shrink-0 justify-end flex-wrap">
                  {currentTask.status === "todo" && (
                    canControlTask ? (
                      <Button
                        onClick={handleStartTask}
                        disabled={isStartingTask}
                        size="sm"
                        className="rounded-xl h-9 px-4 text-xs font-bold gap-1.5 bg-blue-600 hover:bg-blue-700 text-white shadow-xs cursor-pointer"
                      >
                        {isStartingTask ? (
                          <Loader2 className="size-3.5 animate-spin" />
                        ) : (
                          <Play className="size-3.5 fill-current" />
                        )}
                        <span>{isRtl ? "شروع انجام تسک" : "Start Working on Task"}</span>
                      </Button>
                    ) : (
                      <Badge variant="outline" className="text-xs bg-muted/60 text-muted-foreground border-border/40 px-3 py-1.5">
                        {isRtl ? "در انتظار شروع توسط سازنده یا مدیر" : "Pending start by creator or admin"}
                      </Badge>
                    )
                  )}

                  {currentTask.status === "in_progress" && (
                    canControlTask ? (
                      <Button
                        onClick={handleSubmitForReview}
                        disabled={isSubmittingReview}
                        size="sm"
                        className="rounded-xl h-9 px-4 text-xs font-bold gap-1.5 bg-pink-600 hover:bg-pink-700 text-white shadow-xs cursor-pointer"
                      >
                        {isSubmittingReview ? (
                          <Loader2 className="size-3.5 animate-spin" />
                        ) : (
                          <Send className="size-3.5" />
                        )}
                        <span>{isRtl ? "ارسال جهت بررسی و تایید مدیر" : "Submit for Review"}</span>
                      </Button>
                    ) : (
                      <Badge variant="outline" className="text-xs bg-muted/60 text-muted-foreground border-border/40 px-3 py-1.5">
                        {isRtl ? "در حال اجرا توسط مجریان" : "In Progress"}
                      </Badge>
                    )
                  )}

                  {currentTask.status === "review" && canControlTask && (
                    <>
                      <Button
                        onClick={() => setShowChangesBox(!showChangesBox)}
                        variant="outline"
                        size="sm"
                        className="rounded-xl h-9 px-3.5 text-xs font-bold gap-1.5 border-amber-500/50 text-amber-600 dark:text-amber-400 hover:bg-amber-500/10"
                      >
                        <AlertCircle className="size-3.5" />
                        <span>{isRtl ? "درخواست اصلاحات" : "Request Changes"}</span>
                      </Button>
                      <Button
                        onClick={handleApprove}
                        disabled={isApprovingTask}
                        size="sm"
                        className="rounded-xl h-9 px-4 text-xs font-bold gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs"
                      >
                        {isApprovingTask ? (
                          <Loader2 className="size-3.5 animate-spin" />
                        ) : (
                          <ShieldCheck className="size-3.5" />
                        )}
                        <span>{isRtl ? "تایید نهایی و مختومه کردن" : "Approve & Complete"}</span>
                      </Button>
                    </>
                  )}

                  {currentTask.status === "review" && !canControlTask && (
                    <Badge variant="outline" className="text-xs bg-pink-500/10 text-pink-600 border-pink-500/30 px-3 py-1">
                      {isRtl ? "تسک در حال بازبینی و بررسی مدیریت می‌باشد" : "Under Manager Review"}
                    </Badge>
                  )}

                  {currentTask.status === "done" && (
                    <Badge variant="outline" className="text-xs bg-emerald-500/10 text-emerald-600 border-emerald-500/30 px-3 py-1 gap-1">
                      <CheckCircle2 className="size-3.5" />
                      <span>{isRtl ? "تسک تایید و مختومه شده است" : "Task Completed & Approved"}</span>
                    </Badge>
                  )}
                </div>
              </div>

              {/* Admin Changes Feedback Box */}
              {showChangesBox && canControlTask && (
                <div className="p-3.5 rounded-2xl border border-amber-500/40 bg-amber-500/5 space-y-2 mt-2">
                  <label className="text-xs font-bold text-amber-700 dark:text-amber-400 block">
                    {isRtl ? "توضیحات و موارد نیازمند اصلاح و بازنگری:" : "Revision Feedback:"}
                  </label>
                  <Textarea
                    value={changesFeedback}
                    onChange={(e) => setChangesFeedback(e.target.value)}
                    placeholder={isRtl ? "موارد نقایص فنی، مستندات مورد نیاز یا تغییرات درخواستی را بنویسید..." : "Specify required changes..."}
                    rows={2}
                    className="text-xs rounded-xl bg-background resize-none"
                  />
                  <div className="flex items-center justify-end gap-2 pt-1">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setShowChangesBox(false)}
                      className="rounded-xl h-8 px-3 text-xs"
                    >
                      {isRtl ? "انصراف" : "Cancel"}
                    </Button>
                    <Button
                      size="sm"
                      onClick={handleRequestChanges}
                      disabled={isRequestingChanges || !changesFeedback.trim()}
                      className="rounded-xl h-8 px-4 text-xs font-bold bg-amber-600 hover:bg-amber-700 text-white gap-1"
                    >
                      {isRequestingChanges ? (
                        <Loader2 className="size-3 animate-spin" />
                      ) : (
                        <Send className="size-3" />
                      )}
                      <span>{isRtl ? "ثبت بازخورد و بازگشت به کار" : "Submit Feedback"}</span>
                    </Button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  </div>

  {/* ======================================================== */}
  {/* SEGMENT 2: مستندات و فایل‌های تسک (Initial Attachments) */}
  {/* ======================================================== */}
  {currentTask.attachments && currentTask.attachments.length > 0 && (
    <div className="segmented-list flex flex-col gap-[2px] w-full">
      <div
        role="button"
        tabIndex={0}
        onClick={() => toggleSegment("attachments")}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            toggleSegment("attachments");
          }
        }}
        className={cn(
          "segmented-item group relative flex items-center justify-between gap-3 p-4 sm:p-5 w-full outline-none cursor-pointer border border-border/60 shadow-xs text-start select-none",
          getSegmentedAccordionHeaderClass(openSegments.attachments, { isTopRounded: true, fullCapsuleWhenClosed: true })
        )}
      >
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-primary/10 text-primary shrink-0">
            <Paperclip className="size-4" />
          </div>
          <h3 className="font-bold text-sm text-foreground">
            {isRtl ? "مستندات و فایل‌های پیوست تسک" : "Task Attachments"}
          </h3>
          <Badge variant="secondary" className="text-xs fa-num font-medium">
            {currentTask.attachments.length} {isRtl ? "فایل" : "files"}
          </Badge>
        </div>
        <div className="size-8 rounded-full bg-muted/40 hover:bg-muted/70 flex items-center justify-center text-muted-foreground transition-colors shrink-0">
          <ChevronDown className={cn("size-4 transition-transform duration-200", openSegments.attachments && "rotate-180")} />
        </div>
      </div>
      <AnimatePresence initial={false}>
        {openSegments.attachments && (
          <motion.div
            key="attachments-body"
            initial={segmentedAccordionMotion.initial}
            animate={segmentedAccordionMotion.animate}
            exit={segmentedAccordionMotion.exit}
            className="flex flex-col overflow-hidden gap-[2px]"
          >
            <div className="segmented-item no-hover-bg rounded-t-[6px] rounded-b-[32px] p-5 w-full border border-border/60 shadow-xs">
              <TaskAttachmentList attachments={currentTask.attachments} isRtl={isRtl} />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )}

        {/* ======================================================== */}
        {/* SEGMENT 3: ریزتسک‌ها و چک‌لیست فعالیت‌ها (Subtasks) */}
        {/* ======================================================== */}
        {totalSubtasks > 0 && (
          <div className="segmented-list flex flex-col gap-[2px] w-full">
            <div
              role="button"
              tabIndex={0}
              onClick={() => toggleSegment("subtasks")}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  toggleSegment("subtasks");
                }
              }}
              className={cn(
                "segmented-item group relative flex items-center justify-between gap-3 p-4 sm:p-5 w-full outline-none cursor-pointer border border-border/60 shadow-xs text-start select-none",
                getSegmentedAccordionHeaderClass(openSegments.subtasks, { isTopRounded: true, fullCapsuleWhenClosed: true })
              )}
            >
              <div className="flex items-center gap-2.5 flex-1 min-w-0">
                <div className="p-2 rounded-xl bg-primary/10 text-primary shrink-0">
                  <CheckSquare className="size-4" />
                </div>
                <h3 className="font-bold text-sm text-foreground">
                  {isRtl ? "ریزتسک‌ها و چک‌لیست فعالیت‌ها" : "Subtasks Checklist"}
                </h3>
                <Badge variant="secondary" className="text-xs fa-num font-medium">
                  {doneSubtasks} {isRtl ? "از" : "of"} {totalSubtasks}
                </Badge>
                {/* Mini progress bar in header */}
                <div className="w-24 h-1.5 rounded-full bg-muted overflow-hidden hidden sm:block ms-2">
                  <div
                    className="h-full rounded-full bg-emerald-600 transition-all duration-300"
                    style={{ width: `${totalSubtasks > 0 ? (doneSubtasks / totalSubtasks) * 100 : 0}%` }}
                  />
                </div>
              </div>

              <div className="size-8 rounded-full bg-muted/40 hover:bg-muted/70 flex items-center justify-center text-muted-foreground transition-colors shrink-0">
                <ChevronDown className={cn("size-4 transition-transform duration-200", openSegments.subtasks && "rotate-180")} />
              </div>
            </div>

            <AnimatePresence initial={false}>
              {openSegments.subtasks && (
                <motion.div
                  key="subtasks-body"
                  initial={segmentedAccordionMotion.initial}
                  animate={segmentedAccordionMotion.animate}
                  exit={segmentedAccordionMotion.exit}
                  className="flex flex-col overflow-hidden gap-[2px]"
                >
                  <div className="segmented-item no-hover-bg rounded-t-[6px] rounded-b-[32px] p-5 w-full border border-border/60 shadow-xs space-y-3">
                    {/* Permission & Attribution Banner */}
                    <div className="flex items-center justify-between text-xs p-2.5 rounded-2xl bg-blue-500/10 border border-blue-500/20 text-blue-800 dark:text-blue-300 gap-2 flex-wrap">
                      <span className="flex items-center gap-1.5 font-bold">
                        <ShieldCheck className="size-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
                        <span>{isRtl ? "افراد مجاز برای تیک‌زدن ریزتسک‌ها:" : "Authorized to check off subtasks:"}</span>
                      </span>
                      <span className="font-semibold text-[11px]">
                        {isRtl ? "فقط سازنده تسک و مدیر سیستم" : "Task Creator & System Admin only"}
                      </span>
                    </div>

                    {/* Progress bar */}
                    <div className="w-full h-2 rounded-full bg-muted overflow-hidden mb-2">
                      <div
                        className="h-full rounded-full bg-emerald-600 transition-all duration-300"
                        style={{ width: `${totalSubtasks > 0 ? (doneSubtasks / totalSubtasks) * 100 : 0}%` }}
                      />
                    </div>

                    {/* Checklist */}
                    <div className="space-y-2">
                      {currentTask.subtasks.map((sub) => (
                        <div
                          key={sub.id}
                          className="flex items-center justify-between gap-3 p-2.5 rounded-2xl border border-border/40 hover:bg-muted/30 transition-colors"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <button
                              type="button"
                              onClick={() => canControlTask && handleToggleSubtask(sub.id, !sub.is_done)}
                              disabled={!canControlTask}
                              className={cn(
                                "size-5 rounded-md border-2 flex items-center justify-center transition-all shrink-0",
                                canControlTask ? "cursor-pointer" : "cursor-not-allowed opacity-50",
                                sub.is_done
                                  ? "bg-emerald-600 border-emerald-600 text-white"
                                  : "border-border hover:border-primary"
                              )}
                              title={
                                !canControlTask
                                  ? (isRtl ? "فقط سازنده تسک و ادمین می‌توانند استپ‌ها را تیک بزنند" : "Only task creator and admin can toggle steps")
                                  : (isRtl ? "تغییر وضعیت ریزتسک" : "Toggle subtask")
                              }
                            >
                              {sub.is_done && <CheckCircle2 className="size-3" />}
                            </button>
                            <span className={cn("text-sm", sub.is_done && "line-through text-muted-foreground")}>
                              {sub.title}
                            </span>
                          </div>

                          <div className="shrink-0">
                            {sub.is_done ? (
                              <span className="text-[11px] text-emerald-700 dark:text-emerald-300 bg-emerald-500/10 px-2.5 py-0.5 rounded-full font-medium flex items-center gap-1 border border-emerald-500/20">
                                <CheckCircle2 className="size-3 text-emerald-600" />
                                <span>
                                  {sub.completed_by_name
                                    ? (isRtl ? `تکمیل‌شده توسط ${formatPersonName(sub.completed_by_name, locale)}` : `Completed by ${formatPersonName(sub.completed_by_name, locale)}`)
                                    : (isRtl ? "تکمیل‌شده" : "Completed")}
                                </span>
                              </span>
                            ) : sub.assigned_to_name ? (
                              <span className="text-[10px] text-muted-foreground bg-muted/60 px-2 py-0.5 rounded-full flex items-center gap-1">
                                <Users className="size-2.5" />
                                <span>{formatPersonName(sub.assigned_to_name, locale)}</span>
                              </span>
                            ) : null}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}

        {/* ======================================================== */}
        {/* SEGMENT 4: کامنت (Task Comments & Discussions)           */}
        {/* ======================================================== */}
        <div className="segmented-list flex flex-col gap-[2px] w-full">
          {/* Accordion Header for Item 4: کامنت */}
          <div
            role="button"
            tabIndex={0}
            onClick={() => toggleSegment("comments")}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                toggleSegment("comments");
              }
            }}
            className={cn(
              "segmented-item group relative flex items-center justify-between gap-3 p-4 sm:p-5 w-full outline-none cursor-pointer border border-border/60 shadow-xs text-start select-none",
              getSegmentedAccordionHeaderClass(openSegments.comments, { isTopRounded: true, fullCapsuleWhenClosed: true })
            )}
          >
            <div className="flex items-center gap-3 min-w-0 flex-1">
              <div className="p-2 rounded-xl bg-violet-500/10 text-violet-600 dark:text-violet-400 shrink-0">
                <MessageSquare className="size-5" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <h3 className="text-sm sm:text-base font-bold text-foreground truncate leading-snug">
                    {isRtl ? "کامنت" : "Comments"}
                  </h3>
                  <span className="text-xs font-mono text-muted-foreground fa-num">
                    ({(currentTask.comments || []).length})
                  </span>
                </div>
                <p className="text-xs text-muted-foreground truncate mt-0.5">
                  {isRtl ? "نظرات، تبادل‌نظر فنی و یادداشت‌های اعضای تیم" : "Technical comments, discussions and notes"}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <div className="size-8 rounded-full bg-muted/40 hover:bg-muted/70 flex items-center justify-center text-muted-foreground transition-colors shrink-0">
                <ChevronDown className={cn("size-4 transition-transform duration-200", openSegments.comments && "rotate-180")} />
              </div>
            </div>
          </div>

          <AnimatePresence initial={false}>
            {openSegments.comments && (
              <motion.div
                key="comments-body"
                initial={segmentedAccordionMotion.initial}
                animate={segmentedAccordionMotion.animate}
                exit={segmentedAccordionMotion.exit}
                className="flex flex-col gap-[2px]"
              >
                <div className="segmented-item no-hover-bg rounded-t-[6px] rounded-b-[32px] p-4 sm:p-5 w-full border border-border/60 shadow-xs">
                  <TaskCommentThread
                    taskId={currentTask.id}
                    task={{
                      id: currentTask.id,
                      title: currentTask.title,
                      status: currentTask.status as any,
                      priority: currentTask.priority as any,
                      category: currentTask.tags?.[0] || "عمومی",
                      company: (currentTask.company || "ESP") as any,
                      createdBy: "user",
                      creatorName: currentTask.created_by_name,
                      assignedToName: currentTask.assignees?.[0]?.name || "",
                      assignees: currentTask.assignees?.map((a) => ({
                        id: a.userId,
                        name: a.name,
                        email: a.email,
                        role: a.role,
                      })) || [],
                      comments: currentTask.comments || [],
                    } as any}
                    comments={currentTask.comments || []}
                    onAddComment={handleAddComment}
                    onAddReply={handleAddReply}
                    onDeleteComment={handleDeleteComment}
                    onDeleteReply={handleDeleteReply}
                    onEmailComment={handleEmailComment}
                  />
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* ── Column 2: Live Task Chat (ستون عمودی گفتگوی زنده تسک با قابلیت جمع‌شدن و استیک بهینه زیر هدر) ── */}
      <div className="lg:col-span-5 xl:col-span-5 flex flex-col w-full min-w-0 lg:sticky lg:top-[calc(var(--header-height)+1.25rem)] z-20">
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={cn(
            "w-full border border-border/60 shadow-xs flex flex-col relative overflow-hidden transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]",
            isChatCollapsed
              ? "rounded-[24px] sm:rounded-[28px] h-auto bg-card/90 dark:bg-card/75 backdrop-blur-md"
              : "rounded-[32px] h-[640px] lg:h-[calc(100dvh-var(--header-height)-2.5rem)] min-h-[520px] max-h-[850px] bg-gradient-to-br from-[#dcf6e1] via-[#bee9c4] to-[#9ad2a4] dark:from-[#0d1c27] dark:via-[#132735] dark:to-[#08131c]"
          )}
        >
          {/* Live Chat Column Header */}
          <div
            onClick={() => isChatCollapsed && setIsChatCollapsed(false)}
            className={cn(
              "relative z-10 px-4 py-3 bg-white/80 dark:bg-black/60 backdrop-blur-md border-b border-border/40 flex items-center justify-between gap-2 shrink-0 select-none transition-colors",
              isChatCollapsed && "border-b-0 cursor-pointer hover:bg-white/90 dark:hover:bg-black/70"
            )}
          >
            <div className="flex items-center gap-2 min-w-0">
              <div className="p-1.5 rounded-xl bg-primary/10 text-primary shrink-0">
                <FileText className="size-4 text-primary" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h3 className="font-bold text-xs sm:text-sm text-foreground truncate">
                    {isRtl ? "گفتگوی زنده تسک" : "Live Task Chat"}
                  </h3>
                  <span className="text-[11px] font-mono text-muted-foreground fa-num">
                    ({currentTask.progress?.length || 0})
                  </span>
                  {isChatCollapsed && (
                    <span className="text-[10px] font-medium text-primary bg-primary/10 border border-primary/20 px-2 py-0.5 rounded-full hidden sm:inline-block">
                      {isRtl ? "کلیک برای باز کردن" : "Click to expand"}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {!isChatCollapsed && (
                <button
                  type="button"
                  onClick={async (e) => {
                    e.stopPropagation();
                    if (typeof window !== "undefined") {
                      if ((window as any).__espTriggerTestNotification) {
                        await (window as any).__espTriggerTestNotification();
                      } else {
                        playNotificationChime();
                        await triggerDesktopNotification({
                          title: isRtl ? "تست اعلان ویندوز - گفتگوی تسک" : "Test Notification - Task Chat",
                          body: isRtl
                            ? "سامانه اعلان‌های زنده ویندوز با موفقیت متصل و فعال است."
                            : "Desktop notification is active.",
                          actionUrl: "/tasks",
                        });
                      }
                      toast.success(
                        isRtl ? "اعلان تستی به ویندوز ارسال گردید." : "Test desktop toast sent."
                      );
                    }
                  }}
                  title={isRtl ? "بررسی و ارسال اعلان تستی به ویندوز" : "Test Windows Notification"}
                  className="flex items-center gap-1 px-2.5 py-1 rounded-full border border-border/70 bg-background/90 hover:bg-background text-[10px] font-medium text-foreground transition-colors cursor-pointer shadow-2xs"
                >
                  <Bell className="size-3 text-primary" />
                  <span className="hidden sm:inline">{isRtl ? "تست اعلان ویندوز" : "Test Alert"}</span>
                </button>
              )}

              <div className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-[10px] font-semibold">
                <span className="size-1.5 rounded-full bg-emerald-500 animate-pulse inline-block" />
                <span>{isRtl ? "زنده" : "Live"}</span>
              </div>

              {/* Collapse / Expand Toggle Button */}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setIsChatCollapsed((prev) => !prev);
                }}
                aria-label={isChatCollapsed ? (isRtl ? "باز کردن گفتگوی زنده" : "Expand Live Chat") : (isRtl ? "جمع کردن گفتگوی زنده" : "Collapse Live Chat")}
                title={isChatCollapsed ? (isRtl ? "باز کردن گفتگوی زنده" : "Expand Live Chat") : (isRtl ? "جمع کردن گفتگوی زنده" : "Collapse Live Chat")}
                className="size-7 sm:size-8 rounded-full hover:bg-black/5 dark:hover:bg-white/10 text-muted-foreground hover:text-foreground flex items-center justify-center transition-all cursor-pointer shrink-0"
              >
                {isChatCollapsed ? (
                  <ChevronDown className="size-4 sm:size-4.5 transition-transform" />
                ) : (
                  <ChevronUp className="size-4 sm:size-4.5 transition-transform" />
                )}
              </button>
            </div>
          </div>

          {/* Collapsible Chat Body */}
          {!isChatCollapsed && (
            <div className="flex-1 flex flex-col min-h-0 relative">
                  {/* Drag & Drop Overlay */}
                  {isDraggingOver && (
                    <div className="absolute inset-0 z-50 bg-black/55 backdrop-blur-xs flex flex-col items-center justify-center text-white font-bold gap-2 select-none animate-in fade-in-50 duration-150">
                      <Paperclip className="size-10 animate-bounce text-white" />
                      <span className="text-sm bg-black/60 px-4 py-2 rounded-2xl border border-white/20">
                        {isRtl ? "فایل‌ها یا تصاویر را رها کنید تا در گفتگو ارسال شوند" : "Drop files or images here to send to chat"}
                      </span>
                    </div>
                  )}

                  {/* Dense Seamless Engineering Doodle Wallpaper (Stationary Background across whole chat) */}
                  <div
                    className="absolute inset-0 pointer-events-none bg-[url('/images/telegram-doodle.svg')] dark:bg-[url('/images/telegram-doodle-dark.svg')] bg-repeat [background-size:520px_520px]"
                  />

                  <div
                    ref={messagesContainerRef}
                    onScroll={handleChatScroll}
                    dir="ltr"
                    className="relative z-0 p-3.5 sm:p-4 space-y-2.5 flex-1 min-h-0 overflow-y-auto overflow-x-hidden scroll-smooth select-text pb-4 -mb-16"
                    style={{
                      maskImage: "linear-gradient(to bottom, black 0%, black calc(100% - 90px), rgba(0, 0, 0, 0.35) 100%)",
                      WebkitMaskImage: "linear-gradient(to bottom, black 0%, black calc(100% - 90px), rgba(0, 0, 0, 0.35) 100%)",
                    }}
                  >
                      {(!currentTask.progress || currentTask.progress.length === 0) ? (
                        <div className="flex flex-col items-center justify-center py-16 text-white drop-shadow-sm select-none bg-transparent" dir={isRtl ? "rtl" : "ltr"}>
                          <div className="p-3 rounded-full bg-transparent border border-white/20 mb-2">
                            <FileText className="size-6 text-white" />
                          </div>
                          <p className="font-semibold text-sm">{isRtl ? "هنوز پیامی در این تسک رد و بدل نشده است." : "No messages yet."}</p>
                          <p className="text-xs text-white/80">{isRtl ? "می‌توانید اولین پیام، عکس یا گزارش کار را از کادر زیر ارسال نمایید." : "Send the first message or photo below to start."}</p>
                        </div>
                      ) : (
                        currentTask.progress.map((p, idx) => {
                          const prevMsg = idx > 0 ? currentTask.progress[idx - 1] : null;
                          const isNewDate = !prevMsg || getMessageDateKey(prevMsg.created_at) !== getMessageDateKey(p.created_at);
                          const dateLabel = isNewDate ? formatDateSeparator(p.created_at, isRtl) : null;
                          const isSysEvent = isSystemEventMessage(p);
                          const isSelected = selectedMessageIds.has(p.id);
                          const isSelectionMode = selectedMessageIds.size > 0;

                          return (
                            <React.Fragment key={p.id}>
                              {dateLabel && (
                                <div className="flex justify-center my-3 select-none" dir="ltr">
                                  <span className="px-3.5 py-0.5 rounded-full text-[11px] font-medium bg-black/35 dark:bg-black/55 text-white backdrop-blur-xs shadow-xs fa-num">
                                    {dateLabel}
                                  </span>
                                </div>
                              )}
                              {isSysEvent ? (
                                <SystemEventPill
                                  progress={p}
                                  isRtl={isRtl}
                                  onContextMenu={handleMessageContextMenu}
                                  isSelected={isSelected}
                                  isSelectionMode={isSelectionMode}
                                  onToggleSelect={() => handleToggleSelect(p.id)}
                                />
                              ) : (
                                <ProgressItem
                                  progress={p}
                                  isRtl={isRtl}
                                  currentUser={currentUser}
                                  currentUserId={currentUser.id}
                                  isAdmin={isAdmin}
                                  onReply={(msg) => {
                                    setReplyingTo({
                                      id: msg.id,
                                      author_name: msg.author_name,
                                      content: msg.content.substring(0, 90),
                                    });
                                  }}
                                  onPreviewImage={(att) => setPreviewImage(att)}
                                  onContextMenu={handleMessageContextMenu}
                                  isSelected={isSelected}
                                  isSelectionMode={isSelectionMode}
                                  onToggleSelect={() => handleToggleSelect(p.id)}
                                />
                              )}
                            </React.Fragment>
                          );
                        })
                      )}
                      {/* Generous bottom spacer so the last message always rests cleanly with an offset above the input capsule */}
                      <div className="h-20 sm:h-24 shrink-0 pointer-events-none" />
                      <div ref={messagesEndRef} />
                    </div>

                    {/* Telegram Scroll-To-Bottom Floating Button */}
                    <AnimatePresence>
                      {showScrollBottom && (
                        <motion.button
                          initial={{ opacity: 0, scale: 0.8, y: 10 }}
                          animate={{ opacity: 1, scale: 1, y: 0 }}
                          exit={{ opacity: 0, scale: 0.8, y: 10 }}
                          transition={{ duration: 0.18, ease: "easeOut" }}
                          type="button"
                          onClick={() => scrollToBottom(true)}
                          title={isRtl ? "برو به آخرین پیام" : "Scroll to bottom"}
                          aria-label={isRtl ? "برو به آخرین پیام" : "Scroll to bottom"}
                          className={cn(
                            "absolute z-30 size-10 rounded-full flex items-center justify-center cursor-pointer transition-all duration-150",
                            "bg-card/95 text-foreground hover:text-primary",
                            "border border-border/80 shadow-[0_4px_16px_rgba(0,0,0,0.18)] hover:shadow-[0_6px_20px_rgba(0,0,0,0.24)]",
                            "backdrop-blur-md active:scale-90",
                            "bottom-24 sm:bottom-28",
                            isRtl ? "left-4" : "right-4"
                          )}
                        >
                          <ArrowDown className="size-5 stroke-[2.2]" />
                        </motion.button>
                      )}
                    </AnimatePresence>

                    {/* Chat Input Area directly inside the chat environment: Transparent background so doodle wallpaper shows cleanly */}
                    <div className="relative z-10 p-2.5 sm:p-3.5 space-y-2 bg-transparent">
                      {/* Active Reply Banner */}
                      {replyingTo && (
                        <div className="flex items-center justify-between gap-3 px-3.5 py-2 bg-card/80 backdrop-blur-md border-s-4 border-primary rounded-e-xl text-xs animate-in fade-in-50 duration-150">
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 font-bold text-primary">
                              <CornerUpLeft className="size-3" />
                              <span>{isRtl ? `پاسخ به ${formatPersonName(replyingTo.author_name, locale)}` : `Reply to ${formatPersonName(replyingTo.author_name, locale)}`}</span>
                            </div>
                            <p className="truncate text-foreground/80 text-[11px] mt-0.5 max-w-md">
                              {formatSystemEventContent(replyingTo.content, isRtl, replyingTo.author_name)}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => setReplyingTo(null)}
                            className="p-1 hover:bg-black/10 dark:hover:bg-white/10 rounded-full transition-colors text-muted-foreground hover:text-foreground cursor-pointer"
                            title={isRtl ? "لغو پاسخ" : "Cancel reply"}
                          >
                            <X className="size-3.5" />
                          </button>
                        </div>
                      )}

                      {/* Telegram-style Pending Attachments Staging Bar */}
                      {pendingAttachments.length > 0 && (
                        <div className="p-2.5 bg-white/70 dark:bg-black/60 backdrop-blur-md border border-white/30 dark:border-white/10 rounded-2xl space-y-2 animate-in fade-in-50 duration-150">
                          <div className="flex items-center justify-between text-xs font-semibold text-muted-foreground px-1">
                            <span className="flex items-center gap-1.5">
                              <Paperclip className="size-3.5 text-primary" />
                              <span>{isRtl ? "پیوست‌های این پیام (آماده ارسال با متن):" : "Staged attachments (will send with text):"}</span>
                            </span>
                            <span className="fa-num text-[11px] bg-primary/10 text-primary px-2.5 py-0.5 rounded-full font-bold">
                              {pendingAttachments.length} {isRtl ? "مورد" : "items"}
                            </span>
                          </div>

                          <div className="flex items-center gap-2.5 overflow-x-auto py-1 px-0.5 select-none scrollbar-thin">
                            {pendingAttachments.map((att) => {
                              const isImg = isImageAttachment(att);
                              const ext = (att.name?.split(".").pop() || att.type || "file").toLowerCase();

                              if (isImg && (att.previewUrl || att.url)) {
                                return (
                                  <div
                                    key={att.stagingId}
                                    className="relative size-18 sm:size-20 rounded-xl overflow-hidden shrink-0 border-2 border-primary/30 dark:border-primary/20 bg-black/10 group shadow-xs"
                                  >
                                    <img
                                      src={att.previewUrl || att.url}
                                      alt={att.name}
                                      onClick={() => setPreviewImage(att)}
                                      className="w-full h-full object-cover cursor-pointer hover:scale-105 transition-transform"
                                    />

                                    {att.isUploading ? (
                                      <div className="absolute inset-0 bg-black/60 flex flex-col items-center justify-center gap-1 text-white">
                                        <Loader2 className="size-4 animate-spin" />
                                        <span className="text-[9px] font-medium">{isRtl ? "در حال آپلود..." : "Uploading..."}</span>
                                      </div>
                                    ) : (
                                      <button
                                        type="button"
                                        onClick={() => removePendingAttachment(att.stagingId)}
                                        className="absolute top-1 end-1 size-5 rounded-full bg-black/70 hover:bg-black/90 text-white flex items-center justify-center cursor-pointer transition-transform hover:scale-110 shadow-xs z-10"
                                        title={isRtl ? "حذف این تصویر" : "Remove image"}
                                      >
                                        <X className="size-3.5" />
                                      </button>
                                    )}

                                    <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/70 to-transparent p-1 pointer-events-none">
                                      <p className="text-[9px] text-white truncate font-medium">{att.name}</p>
                                    </div>
                                  </div>
                                );
                              }

                              return (
                                <div
                                  key={att.stagingId}
                                  className="relative flex items-center gap-2.5 p-2 pe-8 rounded-xl bg-background/90 dark:bg-card/90 border border-border/70 shrink-0 max-w-[210px] shadow-xs group"
                                  dir={isRtl ? "rtl" : "ltr"}
                                >
                                  <div className="size-9 rounded-lg bg-primary text-primary-foreground flex flex-col items-center justify-center relative overflow-hidden shrink-0 shadow-2xs">
                                    <div className="absolute top-0 end-0 w-2.5 h-2.5 bg-white/40 rounded-bl-[2px]" />
                                    <span className="font-bold text-[9px] lowercase tracking-tight leading-none mt-0.5">
                                      {ext.slice(0, 4)}
                                    </span>
                                  </div>

                                  <div className="min-w-0 flex-1">
                                    <p className="font-semibold text-xs text-foreground truncate leading-tight">
                                      {att.name}
                                    </p>
                                    <span className="text-[10px] text-muted-foreground font-mono fa-num">
                                      {att.size}
                                    </span>
                                  </div>

                                  {att.isUploading ? (
                                    <div className="absolute top-2.5 end-2">
                                      <Loader2 className="size-3.5 animate-spin text-primary" />
                                    </div>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() => removePendingAttachment(att.stagingId)}
                                      className="absolute top-2 end-2 size-5 rounded-full hover:bg-muted text-muted-foreground hover:text-foreground flex items-center justify-center cursor-pointer transition-colors"
                                      title={isRtl ? "حذف این فایل" : "Remove file"}
                                    >
                                      <X className="size-3.5" />
                                    </button>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {/* Hidden Native File Inputs */}
                      <input
                        ref={photoInputRef}
                        type="file"
                        accept="image/*"
                        multiple
                        className="hidden"
                        onChange={(e) => {
                          const files = e.target.files ? Array.from(e.target.files) : [];
                          e.target.value = "";
                          if (files.length > 0) {
                            handleStageAttachments(files);
                          }
                        }}
                      />
                      <input
                        ref={fileInputRef}
                        type="file"
                        multiple
                        className="hidden"
                        onChange={(e) => {
                          const files = e.target.files ? Array.from(e.target.files) : [];
                          e.target.value = "";
                          if (files.length > 0) {
                            handleStageAttachments(files);
                          }
                        }}
                      />
                      <input
                        ref={cadInputRef}
                        type="file"
                        accept=".dwg,.dxf,.step,.stp,.iges,.igs,.stl,.pdf,.zip,.rar"
                        multiple
                        className="hidden"
                        onChange={(e) => {
                          const files = e.target.files ? Array.from(e.target.files) : [];
                          e.target.value = "";
                          if (files.length > 0) {
                            handleStageAttachments(files);
                          }
                        }}
                      />

                      {/* Text input row with Telegram Attachment Popover + Textarea + Emoji Popover + Send */}
                      {/* Pill-shaped Composer Bar without shadow or focus */}
                      <div className="flex items-center gap-1.5 sm:gap-2 px-3 py-1.5 rounded-full bg-white dark:bg-zinc-900 border border-black/10 dark:border-white/15 shadow-none transition-colors">
                        {/* If messages are selected: show Delete button instead of attach button */}
                        {selectedMessageIds.size > 0 ? (
                          <button
                            type="button"
                            onClick={handleTriggerBatchDelete}
                            className="size-9 rounded-full bg-red-500/10 hover:bg-red-500/20 text-red-600 dark:text-red-400 flex items-center justify-center shrink-0 cursor-pointer transition-colors"
                            title={isRtl ? "حذف پیام‌های انتخاب‌شده" : "Delete selected messages"}
                          >
                            <Trash2 className="size-5" />
                          </button>
                        ) : (
                          /* Telegram Attachment Button with Popover Menu (Pill, Hover Trigger, Airy Top Spacing) */
                          <div
                            className="relative shrink-0"
                            ref={attachMenuRef}
                            onMouseEnter={handleAttachMouseEnter}
                            onMouseLeave={handleAttachMouseLeave}
                          >
                            <button
                              type="button"
                              onClick={() => setShowAttachMenu((prev) => !prev)}
                              disabled={isSending}
                              className={cn(
                                "size-9 rounded-full bg-transparent hover:bg-black/5 dark:hover:bg-white/10 text-muted-foreground hover:text-foreground flex items-center justify-center shrink-0 cursor-pointer transition-colors relative",
                                showAttachMenu && "text-foreground",
                                isSending && "opacity-50 pointer-events-none cursor-not-allowed"
                              )}
                              title={isRtl ? "پیوست فایل، عکس یا نقشه" : "Attach file, photo or drawing"}
                            >
                              <Paperclip className="size-5" />
                            </button>

                            {/* Floating Attachment Menu (Simple, No Shadow, Transparent & Blur, Text Color Icons, Floating Above) */}
                            <AnimatePresence>
                              {showAttachMenu && (
                                <motion.div
                                  initial={{ opacity: 0, y: 8, scale: 0.96 }}
                                  animate={{ opacity: 1, y: 0, scale: 1 }}
                                  exit={{ opacity: 0, y: 8, scale: 0.96 }}
                                  transition={{ duration: 0.12 }}
                                  className={cn(
                                    "absolute bottom-full mb-3.5 sm:mb-4 z-50 w-56 sm:w-60 p-2 rounded-2xl bg-white/95 dark:bg-zinc-900/95 backdrop-blur-xl border border-black/10 dark:border-white/10 shadow-lg space-y-1 select-none",
                                    isRtl ? "right-0" : "left-0"
                                  )}
                                  style={{ transformOrigin: isRtl ? "bottom right" : "bottom left" }}
                                  dir={isRtl ? "rtl" : "ltr"}
                                >
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setShowAttachMenu(false);
                                      photoInputRef.current?.click();
                                    }}
                                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-black/5 dark:hover:bg-white/10 text-foreground transition-colors text-start cursor-pointer group"
                                  >
                                    <ImageIcon className="size-4.5 text-foreground shrink-0 transition-transform group-hover:scale-110" />
                                    <span className="font-medium text-xs text-foreground flex-1">
                                      {isRtl ? "عکس یا تصویر" : "Photo or Image"}
                                    </span>
                                  </button>

                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setShowAttachMenu(false);
                                      fileInputRef.current?.click();
                                    }}
                                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-black/5 dark:hover:bg-white/10 text-foreground transition-colors text-start cursor-pointer group"
                                  >
                                    <FileText className="size-4.5 text-foreground shrink-0 transition-transform group-hover:scale-110" />
                                    <span className="font-medium text-xs text-foreground flex-1">
                                      {isRtl ? "سند یا فایل" : "Document or File"}
                                    </span>
                                  </button>

                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setShowAttachMenu(false);
                                      cadInputRef.current?.click();
                                    }}
                                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-black/5 dark:hover:bg-white/10 text-foreground transition-colors text-start cursor-pointer group"
                                  >
                                    <FileCode className="size-4.5 text-foreground shrink-0 transition-transform group-hover:scale-110" />
                                    <span className="font-medium text-xs text-foreground flex-1">
                                      {isRtl ? "نقشه مهندسی و ۳ بعدی" : "Engineering CAD & 3D"}
                                    </span>
                                  </button>
                                </motion.div>
                              )}
                            </AnimatePresence>
                          </div>
                        )}

                        {/* Textarea OR Selected Messages Count Banner */}
                        {selectedMessageIds.size > 0 ? (
                          <div className="flex-1 flex items-center justify-between px-2 text-sm select-none min-h-[38px]">
                            <span className="font-bold text-foreground fa-num text-xs sm:text-sm">
                              {isRtl
                                ? `${selectedMessageIds.size} پیام انتخاب شده`
                                : `${selectedMessageIds.size} message${selectedMessageIds.size > 1 ? "s" : ""} selected`}
                            </span>
                            <button
                              type="button"
                              onClick={handleCancelSelection}
                              className="px-2.5 py-1 rounded-full text-xs font-semibold text-muted-foreground hover:text-foreground hover:bg-black/5 dark:hover:bg-white/10 transition-colors cursor-pointer flex items-center gap-1"
                            >
                              <X className="size-3.5" />
                              <span>{isRtl ? "انصراف" : "Cancel"}</span>
                            </button>
                          </div>
                        ) : (
                          <div className="flex-1 relative">
                            <Textarea
                              ref={textareaRef}
                              value={progressContent}
                              onChange={(e) => setProgressContent(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === "Enter" && !e.shiftKey) {
                                  e.preventDefault();
                                  handleSendProgress();
                                }
                              }}
                              onPaste={(e) => {
                                const items = e.clipboardData?.items;
                                if (!items) return;
                                const imageFiles: File[] = [];
                                for (let i = 0; i < items.length; i++) {
                                  if (items[i].type.startsWith("image/")) {
                                    const file = items[i].getAsFile();
                                    if (file) {
                                      const namedFile = new File([file], `screenshot_${Date.now()}.png`, { type: file.type });
                                      imageFiles.push(namedFile);
                                    }
                                  }
                                }
                                if (imageFiles.length > 0) {
                                  e.preventDefault();
                                  handleStageAttachments(imageFiles);
                                }
                              }}
                              placeholder={isRtl ? "پیام" : "Message"}
                              className="flex-1 rounded-full resize-none min-h-[38px] max-h-[120px] py-2 px-2 text-sm leading-relaxed bg-transparent border-0 shadow-none focus:outline-none focus:ring-0 focus-visible:ring-0 focus-visible:outline-none placeholder:text-muted-foreground/60 transition-colors"
                              rows={1}
                            />
                          </div>
                        )}

                        {/* Telegram Fast Emoji Popover */}
                        {selectedMessageIds.size === 0 && (
                          <TelegramEmojiPicker
                            onSelectEmoji={handleInsertEmoji}
                            isRtl={isRtl}
                          />
                        )}

                        {/* Send Button: Always visible with faint background, zooms and bounces when typing */}
                        {selectedMessageIds.size === 0 && (
                          <div className="size-9 flex items-center justify-center shrink-0">
                            {(() => {
                              const hasContent = Boolean(progressContent.trim() || pendingAttachments.length > 0);
                              return (
                                <button
                                  type="button"
                                  onClick={handleSendProgress}
                                  disabled={!hasContent || isSending}
                                  className={cn(
                                    "size-9 rounded-full flex items-center justify-center transition-all select-none",
                                    hasContent
                                      ? "bg-[#2481cc] hover:bg-[#1e70b3] text-white shadow-xs cursor-pointer active:scale-95"
                                      : "bg-black/5 dark:bg-white/10 text-muted-foreground/35 cursor-default pointer-events-none"
                                  )}
                                  title={isRtl ? "ارسال پیام" : "Send message"}
                                >
                                  {isSending ? (
                                    <Loader2 className="size-4 animate-spin text-white" />
                                  ) : (
                                    <motion.div
                                      key={hasContent ? "active" : "empty"}
                                      initial={hasContent ? { scale: 0.4 } : false}
                                      animate={
                                        hasContent
                                          ? { scale: [0.4, 1.35, 0.9, 1] }
                                          : { scale: 1 }
                                      }
                                      transition={{ duration: 0.35, ease: "easeOut" }}
                                      className="flex items-center justify-center"
                                    >
                                      <PaperPlaneTilt
                                        weight="fill"
                                        className={cn(
                                          "size-4.5 -translate-y-[0.5px]",
                                          hasContent
                                            ? "text-white"
                                            : "text-muted-foreground/45"
                                        )}
                                      />
                                    </motion.div>
                                  )}
                                </button>
                              );
                            })()}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}
            </div>
          </div>
        </div>

      {/* Image Preview Modal */}
      <Dialog open={!!previewImage} onOpenChange={(open) => !open && setPreviewImage(null)}>
        <DialogContent className="max-w-3xl p-4 overflow-hidden rounded-3xl">
          <DialogHeader className="mb-2">
            <DialogTitle className="text-sm font-semibold truncate flex items-center justify-between gap-4">
              <span>{previewImage?.name}</span>
              {previewImage && (
                <Button
                  size="sm"
                  variant="outline"
                  className="h-8 gap-1.5 rounded-xl text-xs"
                  onClick={() => downloadAttachment(previewImage)}
                >
                  <Download className="size-3.5" />
                  <span>{isRtl ? "دانلود" : "Download"}</span>
                </Button>
              )}
            </DialogTitle>
          </DialogHeader>
          {previewImage?.url && (
            <div className="max-h-[75vh] flex items-center justify-center bg-muted/30 rounded-2xl overflow-hidden p-2">
              <img
                src={previewImage.url}
                alt={previewImage.name}
                className="max-h-[70vh] w-auto max-w-full object-contain rounded-xl shadow-md"
              />
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Telegram-style Context Menu for Messages */}
      {contextMenu && (
        <div
          style={{ top: contextMenu.y, left: contextMenu.x }}
          className="fixed z-[100] w-48 p-1.5 rounded-2xl bg-white/95 dark:bg-zinc-900/95 backdrop-blur-xl border border-black/10 dark:border-white/10 shadow-2xl space-y-0.5 animate-in fade-in-50 zoom-in-95 duration-100 select-none"
          dir={isRtl ? "rtl" : "ltr"}
          onClick={(e) => e.stopPropagation()}
        >
          {/* Reply */}
          <button
            type="button"
            onClick={() => {
              setReplyingTo({
                id: contextMenu.message.id,
                author_name: contextMenu.message.author_name,
                content: contextMenu.message.content.substring(0, 90),
              });
              setContextMenu(null);
            }}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-black/5 dark:hover:bg-white/10 text-foreground transition-colors text-xs font-medium cursor-pointer"
          >
            <CornerUpLeft className="size-4 text-muted-foreground" />
            <span className="whitespace-nowrap">{isRtl ? "پاسخ به پیام" : "Reply"}</span>
          </button>

          {/* Copy Text */}
          {contextMenu.message.content && (
            <button
              type="button"
              onClick={() => {
                navigator.clipboard.writeText(contextMenu.message.content);
                setContextMenu(null);
              }}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-black/5 dark:hover:bg-white/10 text-foreground transition-colors text-xs font-medium cursor-pointer"
            >
              <Copy className="size-4 text-muted-foreground" />
              <span className="whitespace-nowrap">{isRtl ? "کپی متن" : "Copy text"}</span>
            </button>
          )}

          {/* SELECT option */}
          <button
            type="button"
            onClick={() => {
              const msgId = contextMenu.message.id;
              setContextMenu(null);
              handleStartSelection(msgId);
            }}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-black/5 dark:hover:bg-white/10 text-foreground transition-colors text-xs font-medium cursor-pointer"
          >
            <CheckSquare className="size-4 text-muted-foreground" />
            <span className="whitespace-nowrap font-medium">SELECT</span>
          </button>

          {/* Delete for everyone (DELETE strictly single line) */}
          <button
            type="button"
            onClick={() => {
              const msgToDelete = contextMenu.message;
              setContextMenu(null);
              setDeletingMessages([msgToDelete]);
            }}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-red-500/10 text-red-600 dark:text-red-400 transition-colors text-xs font-semibold cursor-pointer"
          >
            <Trash2 className="size-4 text-red-500" />
            <span className="whitespace-nowrap font-bold">DELETE</span>
          </button>
        </div>
      )}

      {/* Delete Confirmation Modal for Everyone */}
      <Dialog
        open={!!deletingMessages && deletingMessages.length > 0}
        onOpenChange={(open) => !open && !isDeletingMessage && setDeletingMessages(null)}
      >
        <DialogContent className="max-w-md p-5 rounded-3xl" dir={isRtl ? "rtl" : "ltr"}>
          <DialogHeader className="mb-2">
            <DialogTitle className="text-base font-bold flex items-center gap-2 text-red-600 dark:text-red-400">
              <Trash2 className="size-5" />
              <span>
                {isRtl
                  ? (deletingMessages && deletingMessages.length > 1
                      ? `حذف ${deletingMessages.length} پیام برای همه`
                      : "حذف پیام برای همه")
                  : (deletingMessages && deletingMessages.length > 1
                      ? `Delete ${deletingMessages.length} Messages for Everyone`
                      : "Delete Message for Everyone")}
              </span>
            </DialogTitle>
          </DialogHeader>

          <div className="py-2 text-sm text-foreground/80 leading-relaxed space-y-2">
            <p>
              {isRtl
                ? (deletingMessages && deletingMessages.length > 1
                    ? `آیا از حذف این ${deletingMessages.length} پیام مطمئن هستید؟ این پیام‌ها برای تمامی کاربران تسک برای همیشه حذف خواهند شد.`
                    : "آیا از حذف این پیام مطمئن هستید؟ این پیام برای تمامی کاربران تسک برای همیشه حذف خواهد شد.")
                : (deletingMessages && deletingMessages.length > 1
                    ? `Are you sure you want to delete these ${deletingMessages.length} messages? They will be permanently removed for everyone in this task.`
                    : "Are you sure you want to delete this message? It will be removed for everyone in this task.")}
            </p>

            {deletingMessages && deletingMessages.length === 1 && (
              <div className="mt-3 p-3 rounded-2xl bg-black/5 dark:bg-white/5 border border-black/5 dark:border-white/5 text-xs text-muted-foreground">
                <span className="font-semibold text-foreground block mb-0.5">
                  {formatPersonName(deletingMessages[0].author_name, locale)}:
                </span>
                <p className="line-clamp-2">
                  {formatSystemEventContent(deletingMessages[0].content, isRtl, deletingMessages[0].author_name) || (isRtl ? "فایل پیوست" : "Attachment")}
                </p>
              </div>
            )}
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-black/5 dark:border-white/5">
            <Button
              type="button"
              variant="ghost"
              disabled={isDeletingMessage}
              onClick={() => setDeletingMessages(null)}
              className="rounded-xl px-4 cursor-pointer"
            >
              {isRtl ? "انصراف" : "Cancel"}
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={isDeletingMessage}
              onClick={handleConfirmDeleteMessages}
              className="rounded-xl px-5 gap-1.5 cursor-pointer bg-red-600 hover:bg-red-700 text-white font-bold"
            >
              {isDeletingMessage ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  <span>{isRtl ? "در حال حذف..." : "Deleting..."}</span>
                </>
              ) : (
                <>
                  <Trash2 className="size-4" />
                  <span>DELETE</span>
                </>
              )}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// Determine whether a task progress content is purely emojis (1-4 emojis)
export function getEmojiMessageInfo(content?: string): { isPureEmoji: boolean; count: number } {
  if (!content) return { isPureEmoji: false, count: 0 };
  const trimmed = content.trim();
  if (!trimmed) return { isPureEmoji: false, count: 0 };

  try {
    const segmenter = new Intl.Segmenter("en", { granularity: "grapheme" });
    const segments = Array.from(segmenter.segment(trimmed))
      .map((s) => s.segment)
      .filter((s) => s.trim().length > 0);

    const emojiRegex =
      /^(\p{Extended_Pictographic}|\p{Emoji_Presentation}|\p{Emoji_Modifier_Base}|\p{Emoji_Modifier}|\u200d|\ufe0f|\ufe0e)+$/u;
    const allEmojis = segments.length > 0 && segments.every((seg) => emojiRegex.test(seg));

    if (allEmojis && segments.length <= 4) {
      return { isPureEmoji: true, count: segments.length };
    }
  } catch {
    const emojiRegex =
      /^(\p{Extended_Pictographic}|\p{Emoji_Presentation}|\p{Emoji_Modifier_Base}|\p{Emoji_Modifier}|\u200d|\ufe0f|\ufe0e|\s)+$/u;
    if (emojiRegex.test(trimmed)) {
      const codePoints = Array.from(trimmed).filter((c) => c.trim().length > 0);
      if (codePoints.length <= 6) {
        return { isPureEmoji: true, count: codePoints.length };
      }
    }
  }

  return { isPureEmoji: false, count: 0 };
}

// Determine whether a task progress entry is a system status event
export function isSystemEventMessage(progress: NewTaskProgress): boolean {
  if (progress.attachments && progress.attachments.length > 0) return false;
  if (progress.is_system_event) return true;
  const c = (progress.content || "").trim();
  if (!c) return false;
  return (
    c.includes("آغاز به کار تسک") ||
    c.includes("ارسال جهت بازبینی") ||
    c.includes("ارسال جهت باز بینی") ||
    c.includes("Submitted for review") ||
    c.includes("submitted for review") ||
    c.includes("Task Started") ||
    c.includes("تایید و مختومه") ||
    c.includes("Task Approved") ||
    c.includes("approved and closed") ||
    c.includes("درخواست اصلاحات") ||
    c.includes("Revision Requested") ||
    c.includes("Changes Requested") ||
    c.includes("وضعیت «در حال انجام» قرار گرفت") ||
    c.includes("به مدیر سیستم ارجاع شد") ||
    c.startsWith("🚀 آغاز به کار تسک") ||
    c.startsWith("🚀 Task Started") ||
    c.startsWith("📋 ارسال جهت بازبینی") ||
    c.startsWith("📋 ارسال جهت باز بینی") ||
    c.startsWith("📋 Submitted for review")
  );
}

// Telegram Service Message Pill (Centered capsule matching date badge)
function SystemEventPill({
  progress,
  isRtl,
  onContextMenu,
  isSelected,
  isSelectionMode,
  onToggleSelect,
}: {
  progress: NewTaskProgress;
  isRtl: boolean;
  onContextMenu?: (e: React.MouseEvent, msg: NewTaskProgress) => void;
  isSelected?: boolean;
  isSelectionMode?: boolean;
  onToggleSelect?: () => void;
}) {
  const timeStr = formatMessageTime(progress.created_at, isRtl);

  return (
    <div
      onContextMenu={(e) => onContextMenu?.(e, progress)}
      onClick={() => {
        if (isSelectionMode && onToggleSelect) {
          onToggleSelect();
        }
      }}
      className={cn(
        "relative flex items-center justify-center my-1 py-1.5 select-none transition-colors duration-150 cursor-context-menu gap-2.5 -mx-3.5 sm:-mx-4 px-3.5 sm:px-4 rounded-none",
        isSelectionMode && "cursor-pointer",
        isSelected && "bg-primary/20"
      )}
      dir={isRtl ? "rtl" : "ltr"}
    >
      {isSelectionMode && (
        <div className="shrink-0">
          {isSelected ? (
            <div className="size-5 rounded-full bg-primary text-primary-foreground flex items-center justify-center shadow-xs">
              <Check className="size-3.5 stroke-[3]" />
            </div>
          ) : (
            <div className="size-5 rounded-full border-2 border-slate-400/80 dark:border-white/50 bg-black/10" />
          )}
        </div>
      )}
      <span className="inline-flex items-center justify-center gap-2 px-4 py-1 rounded-full text-[11.5px] leading-relaxed font-medium bg-black/35 dark:bg-black/55 text-white backdrop-blur-xs shadow-xs text-center max-w-[92%] sm:max-w-[80%]">
        <span>{formatSystemEventContent(progress.content, isRtl, progress.author_name)}</span>
        {timeStr && (
          <span className="opacity-75 text-[10px] font-mono fa-num shrink-0 ms-1" dir="ltr">
            {timeStr}
          </span>
        )}
      </span>
    </div>
  );
}

// Telegram Document & Media Attachment Card (matches authentic Telegram UI)
function TelegramDocumentCard({
  att,
  onPreviewImage,
  isRtl,
  isSingleImageOnly,
  timeStr,
  isMe,
}: {
  att: TaskAttachmentItem;
  onPreviewImage: (att: TaskAttachmentItem) => void;
  isRtl: boolean;
  isSingleImageOnly?: boolean;
  timeStr?: string;
  isMe?: boolean;
}) {
  const isImg = isImageAttachment(att);

  if (isImg && att.url) {
    return (
      <div className="relative my-0.5 rounded-2xl overflow-hidden max-w-sm sm:max-w-md border border-black/10 dark:border-white/10 group/img select-none shadow-xs">
        <img
          src={att.url}
          alt={att.name}
          onClick={() => onPreviewImage(att)}
          className="max-h-80 w-auto object-cover rounded-2xl cursor-pointer hover:scale-[1.01] transition-transform block"
        />
        {/* Floating Download Button on Hover */}
        <div className="absolute top-2 end-2 opacity-0 group-hover/img:opacity-100 transition-opacity">
          <Button
            type="button"
            size="sm"
            variant="secondary"
            onClick={(e) => {
              e.stopPropagation();
              downloadAttachment(att);
            }}
            className="h-7 px-2 rounded-lg text-xs gap-1 bg-black/60 hover:bg-black/80 text-white border-0 shadow-sm cursor-pointer"
          >
            <Download className="size-3" />
            <span>{isRtl ? "دانلود" : "Download"}</span>
          </Button>
        </div>

        {/* Telegram-style floating time pill on pure image message */}
        {isSingleImageOnly && timeStr && (
          <div
            className="absolute bottom-2 end-2 bg-black/55 backdrop-blur-xs text-white text-[10px] font-mono px-2 py-0.5 rounded-full flex items-center gap-1 fa-num shadow-xs pointer-events-none select-none"
            dir="ltr"
          >
            <span>{timeStr}</span>
            {isMe && <CheckCheck className="size-3.5 text-emerald-400" />}
          </div>
        )}
      </div>
    );
  }

  const ext = (att.name?.split(".").pop() || att.type || "file").toLowerCase();

  return (
    <div
      onClick={() => downloadAttachment(att)}
      className="flex items-center gap-3 py-2 px-1 my-0.5 cursor-pointer group/doc select-none max-w-sm transition-all hover:opacity-95"
      dir={isRtl ? "rtl" : "ltr"}
      title={isRtl ? `دانلود فایل ${att.name}` : `Download ${att.name}`}
    >
      {/* Document Badge with folded top-right corner */}
      <div className="size-11 rounded-xl bg-primary text-primary-foreground flex flex-col items-center justify-center relative overflow-hidden shrink-0 shadow-2xs group-hover/doc:scale-105 transition-transform">
        <div className="absolute top-0 end-0 w-3.5 h-3.5 bg-white/35 rounded-bl-[4px]" />
        <span className="font-bold text-[10px] lowercase tracking-tight leading-none mt-1">
          {ext.slice(0, 4)}
        </span>
        <Download className="size-3.5 opacity-0 group-hover/doc:opacity-100 transition-opacity absolute inset-0 m-auto text-primary-foreground" />
      </div>

      <div className="min-w-0 flex-1">
        <p className="font-semibold text-[13px] sm:text-sm text-foreground group-hover/doc:text-primary transition-colors truncate leading-snug">
          {att.name}
        </p>
        {att.size && (
          <span className="text-[11px] text-slate-400 dark:text-slate-400 font-mono fa-num leading-tight mt-0.5 block">
            {att.size}
          </span>
        )}
      </div>
    </div>
  );
}

function ProgressItem({
  progress,
  isRtl,
  currentUser,
  currentUserId,
  isAdmin,
  onReply,
  onPreviewImage,
  onContextMenu,
  isSelected,
  isSelectionMode,
  onToggleSelect,
}: {
  progress: NewTaskProgress;
  isRtl: boolean;
  currentUser?: User;
  currentUserId: string;
  isAdmin: boolean;
  onReply: (progress: NewTaskProgress) => void;
  onPreviewImage: (att: TaskAttachmentItem) => void;
  onContextMenu?: (e: React.MouseEvent, msg: NewTaskProgress) => void;
  isSelected?: boolean;
  isSelectionMode?: boolean;
  onToggleSelect?: () => void;
}) {
  const locale = useLocale();

  // Determine if the message was sent by the currently logged-in user.
  // Checks user ID, email, name variants, and canonical Saeed superadmin aliases.
  const myId = String(currentUser?.id || currentUserId || "").trim().toLowerCase();
  const authorId = String(progress.author_id || "").trim().toLowerCase();
  const isSameId = Boolean(myId && authorId && myId === authorId);

  const myEmail = String(currentUser?.email || "").trim().toLowerCase();
  const isSameEmail = Boolean(myEmail && authorId && authorId === myEmail);

  const isSaeedAuthor =
    authorId === "u-saeed" ||
    String(progress.author_name || "").toLowerCase().includes("jalili") ||
    String(progress.author_name || "").includes("جلیلی");

  const isCurrentSaeed =
    myId === "u-saeed" ||
    myEmail.includes("jalili") ||
    String(currentUser?.name || "").toLowerCase().includes("jalili") ||
    String(currentUser?.fullName || "").toLowerCase().includes("jalili") ||
    String(currentUser?.fullNameFa || "").includes("جلیلی");

  const isSameSaeed = Boolean(isSaeedAuthor && isCurrentSaeed);

  const authorNameClean = String(progress.author_name || "").trim().toLowerCase();
  const myFullNameClean = String(currentUser?.fullName || "").trim().toLowerCase();
  const myFullNameFaClean = String(currentUser?.fullNameFa || "").trim().toLowerCase();
  const myNameClean = String(currentUser?.name || "").trim().toLowerCase();

  const isSameName = Boolean(
    authorNameClean &&
    (
      (myFullNameClean && authorNameClean === myFullNameClean) ||
      (myFullNameFaClean && authorNameClean === myFullNameFaClean) ||
      (myNameClean && authorNameClean === myNameClean)
    )
  );

  const isMe = isSameId || isSameEmail || isSameSaeed || isSameName;
  const isAdminNote = progress.is_admin_note;
  const timeStr = formatMessageTime(progress.created_at, isRtl);
  const senderColor = getSenderColor(progress.author_name);

  const isGenericAttachmentLabel =
    progress.content?.trim() === "تصویر پیوست" ||
    progress.content?.trim() === "فایل پیوست" ||
    progress.content?.trim() === "Attached photo" ||
    progress.content?.trim() === "Attached file";

  const hasCaption =
    Boolean(progress.content?.trim()) &&
    !(progress.attachments && progress.attachments.length > 0 && isGenericAttachmentLabel);

  const isSingleImageOnly = Boolean(
    progress.attachments &&
      progress.attachments.length === 1 &&
      isImageAttachment(progress.attachments[0]) &&
      !hasCaption
  );

  const emojiInfo = getEmojiMessageInfo(progress.content);
  const isPureEmojiMessage =
    emojiInfo.isPureEmoji &&
    (!progress.attachments || progress.attachments.length === 0);

  return (
    <motion.div
      initial={{ opacity: 0, y: 3 }}
      animate={{ opacity: 1, y: 0 }}
      onContextMenu={(e) => onContextMenu?.(e, progress)}
      onClick={() => {
        if (isSelectionMode && onToggleSelect) {
          onToggleSelect();
        }
      }}
      className={cn(
        "relative flex my-0.5 py-1.5 group items-end gap-2.5 sm:gap-3 transition-colors duration-150 -mx-3.5 sm:-mx-4 px-3.5 sm:px-4 rounded-none",
        isMe ? "justify-end" : "justify-start",
        isSelectionMode && "cursor-pointer select-none",
        isSelected && "bg-primary/20"
      )}
    >
      {/* Telegram Selection Check Indicator */}
      {isSelectionMode && (
        <div
          onClick={(e) => {
            e.stopPropagation();
            onToggleSelect?.();
          }}
          className={cn(
            "self-center shrink-0 cursor-pointer p-1 transition-transform hover:scale-110",
            isMe ? "order-first" : "order-last"
          )}
        >
          {isSelected ? (
            <div className="size-5 rounded-full bg-primary text-primary-foreground flex items-center justify-center shadow-xs animate-in zoom-in-75 duration-100">
              <Check className="size-3.5 stroke-[3]" />
            </div>
          ) : (
            <div className="size-5 rounded-full border-2 border-slate-400/80 dark:border-white/50 bg-black/10 dark:bg-black/20 hover:border-primary transition-colors" />
          )}
        </div>
      )}
      {/* Incoming Message Avatar (bottom-left) */}
      {!isMe && (
        <div
          style={{ backgroundColor: senderColor }}
          className="size-9 rounded-full overflow-hidden shrink-0 shadow-xs border border-white/60 dark:border-black/30 flex items-center justify-center font-bold text-xs text-white select-none"
          title={formatPersonName(progress.author_name, locale)}
        >
          {formatPersonName(progress.author_name, locale).charAt(0).toUpperCase()}
        </div>
      )}

      {/* Quick reply button for outgoing messages */}
      {isMe && (
        <button
          type="button"
          onClick={() => onReply(progress)}
          className="opacity-0 group-hover:opacity-100 transition-opacity p-1.5 rounded-full hover:bg-black/10 dark:hover:bg-white/10 text-white/80 self-center cursor-pointer shrink-0"
          title={isRtl ? "پاسخ" : "Reply"}
        >
          <CornerUpLeft className="size-3.5" />
        </button>
      )}

      {/* Message Bubble / Jumboji */}
      <div
        className={cn(
          "relative max-w-[85%] sm:max-w-[75%] select-text transition-all",
          isPureEmojiMessage
            ? "bg-transparent border-0 shadow-none px-1 py-0"
            : cn(
                "px-3.5 py-2 border-0 outline-none ring-0",
                isMe
                  ? "rounded-[18px] rounded-br-none bg-emerald-100 text-slate-900 filter drop-shadow-[0_1px_1.5px_rgba(0,0,0,0.08)] dark:bg-emerald-950/70 dark:text-slate-100 dark:drop-shadow-[0_1px_2px_rgba(0,0,0,0.3)]"
                  : "rounded-[18px] rounded-bl-none bg-card text-foreground filter drop-shadow-[0_1px_1.5px_rgba(0,0,0,0.08)] dark:drop-shadow-[0_1px_2px_rgba(0,0,0,0.3)]"
              )
        )}
      >
        {/* Seamless Unified Speech Bubble Tail */}
        {!isPureEmojiMessage && (
          isMe ? (
            <svg
              className="absolute bottom-0 -end-[8px] w-[9px] h-[16px] text-emerald-100 dark:text-emerald-950/70 fill-current pointer-events-none"
              viewBox="0 0 9 16"
              preserveAspectRatio="none"
            >
              <path d="M-1 0 C-1 7, 3 13, 8 16 L-1 16 Z" />
            </svg>
          ) : (
            <svg
              className="absolute bottom-0 -start-[8px] w-[9px] h-[16px] text-card fill-current pointer-events-none"
              viewBox="0 0 9 16"
              preserveAspectRatio="none"
            >
              <path d="M10 0 C10 7, 6 13, 1 16 L10 16 Z" />
            </svg>
          )
        )}
        {/* Header for incoming messages: Name */}
        {!isMe && (
          <div className="flex items-center gap-2 mb-1" dir={isRtl ? "rtl" : "ltr"}>
            <span
              style={{ color: senderColor }}
              className="font-bold text-xs truncate leading-tight select-none"
            >
              {formatPersonName(progress.author_name, locale)}
            </span>
          </div>
        )}

        {/* Reply Quote Block (like Telegram screenshot) */}
        {progress.reply_to && (
          <div
            className={cn(
              "border-s-[3px] border-primary rounded-e-lg px-2.5 py-1 text-xs mb-1.5 leading-snug select-none",
              isPureEmojiMessage
                ? "bg-black/35 text-white backdrop-blur-xs"
                : "bg-primary/10 dark:bg-white/10"
            )}
          >
            <span
              className={cn(
                "font-bold block text-[11px]",
                isPureEmojiMessage ? "text-[#67b5ff]" : "text-[#2481cc] dark:text-[#67b5ff]"
              )}
            >
              {formatPersonName(progress.reply_to.author_name, locale)}
            </span>
            <span
              className={cn(
                "truncate block text-[11px]",
                isPureEmojiMessage ? "text-slate-200" : "text-slate-600 dark:text-slate-300"
              )}
            >
              {formatSystemEventContent(progress.reply_to.content, isRtl, progress.reply_to.author_name)}
            </span>
          </div>
        )}

        {/* Attachments / Files (Telegram Document Cards & Images) - PLACED AT THE TOP */}
        {progress.attachments && progress.attachments.length > 0 && (
          <div className="space-y-1.5 mb-1 pt-0.5">
            {progress.attachments.map((att, idx) => (
              <TelegramDocumentCard
                key={att.id || idx}
                att={att}
                onPreviewImage={onPreviewImage}
                isRtl={isRtl}
                isSingleImageOnly={isSingleImageOnly}
                timeStr={timeStr}
                isMe={isMe}
              />
            ))}
          </div>
        )}

        {/* Caption / Content below media OR Jumboji */}
        {isPureEmojiMessage ? (
          <div className="flex items-end gap-2 my-1 select-text" dir="ltr">
            <span
              className={cn(
                "inline-block font-sans select-text leading-none tracking-tight",
                emojiInfo.count === 1
                  ? "text-6xl sm:text-7xl py-1"
                  : emojiInfo.count <= 3
                  ? "text-4xl sm:text-5xl py-0.5"
                  : "text-3xl sm:text-4xl py-0.5"
              )}
            >
              {progress.content?.trim()}
            </span>

            {/* Telegram Floating Time & Status Pill for Jumboji */}
            <div
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono bg-black/45 dark:bg-black/60 text-white backdrop-blur-xs shadow-xs select-none mb-1 shrink-0"
              dir="ltr"
            >
              <span className="fa-num">{timeStr}</span>
              {isMe && <CheckCheck className="size-3 text-emerald-400" />}
            </div>
          </div>
        ) : (
          hasCaption && (
            <div
              className="text-[13.5px] leading-relaxed whitespace-pre-wrap break-words dir-auto mt-1"
              dir={isRtl ? "rtl" : "auto"}
            >
              {isSystemEventMessage(progress)
                ? formatSystemEventContent(progress.content, isRtl, progress.author_name)
                : progress.content}
            </div>
          )
        )}

        {/* Message Footer: Time + Read Status (tucked seamlessly at bottom right) */}
        {!isSingleImageOnly && !isPureEmojiMessage && (
          <div
            className={cn(
              "flex items-center justify-end gap-1 mt-1 text-[10px] font-mono select-none float-end ms-2 -mb-0.5",
              isMe ? "text-emerald-600 dark:text-emerald-400" : "text-muted-foreground"
            )}
            dir="ltr"
          >
            <span className="fa-num">{timeStr}</span>
            {isMe && <CheckCheck className="size-3.5 text-emerald-500" />}
          </div>
        )}
      </div>

      {/* Quick reply button for incoming messages */}
      {!isMe && (
        <button
          type="button"
          onClick={() => onReply(progress)}
          className="opacity-0 group-hover:opacity-100 transition-opacity p-1.5 rounded-full hover:bg-black/10 dark:hover:bg-white/10 text-white/80 self-center cursor-pointer shrink-0"
          title={isRtl ? "پاسخ" : "Reply"}
        >
          <CornerUpLeft className="size-3.5" />
        </button>
      )}
    </motion.div>
  );
}
