"use client";

import {
  // Navigation
  House,
  SquaresFour,
  List,
  DotsThree,
  ArrowLeft,
  ArrowRight,
  CaretDown,
  CaretUp,
  CaretLeft,
  CaretRight,
  // Administration & Settings
  Gear,
  GearSix,
  SlidersHorizontal,
  // Users & Human Resources
  User,
  Users,
  AddressBook,
  // Engineering & Projects
  Cpu,
  TreeStructure,
  Kanban,
  Code,
  // Documents & Forms
  Files,
  FileText,
  FilePdf,
  FileMagnifyingGlass,
  BookOpenText,
  // Inventory & Machinery
  Package,
  Warehouse,
  Factory,
  Database,
  // Finance, Reports & Analytics
  ChartBar,
  ChartLine,
  Gauge,
  // Communication & Actions
  Bell,
  Envelope,
  ChatCircleDots,
  MagnifyingGlass,
  Funnel,
  UploadSimple,
  DownloadSimple,
  Trash,
  PencilSimple,
  Plus,
  X,
  Check,
  ArrowsClockwise,
  Printer,
  // Security & Status
  Lock,
  ShieldCheck,
  SignOut,
  Warning,
  XCircle,
  CalendarBlank,
  Clock,
} from "@phosphor-icons/react";
import { CUSTOM_ICON_REGISTRY } from "./custom-icons";

export const ICON_REGISTRY = {
  // Navigation
  Home: House,
  Dashboard: SquaresFour,
  Menu: List,
  More: DotsThree,
  ArrowLeft,
  ArrowRight,
  ChevronDown: CaretDown,
  ChevronUp: CaretUp,
  ChevronLeft: CaretLeft,
  ChevronRight: CaretRight,

  // Administration & Settings
  Settings: Gear,
  Engineering: GearSix,
  Sliders: SlidersHorizontal,

  // Users & HR
  User,
  Users,
  Directory: AddressBook,

  // Engineering & Projects
  Cpu,
  Flow: TreeStructure,
  Projects: Kanban,
  Code,

  // Documents & Forms
  Documents: Files,
  Document: FileText,
  PDF: FilePdf,
  DocumentSearch: FileMagnifyingGlass,
  Dictionary: BookOpenText,

  // Inventory & Machinery
  Inventory: Package,
  Warehouse,
  Machinery: Factory,
  Database,

  // Finance, Reports & Analytics
  Reports: ChartBar,
  Analytics: ChartLine,
  Gauge,

  // Communication & Actions
  Notifications: Bell,
  Email: Envelope,
  Chat: ChatCircleDots,
  Search: MagnifyingGlass,
  Filter: Funnel,
  Upload: UploadSimple,
  Download: DownloadSimple,
  Delete: Trash,
  Edit: PencilSimple,
  Add: Plus,
  Close: X,
  Check,
  Refresh: ArrowsClockwise,
  Print: Printer,

  // Security & Status
  Lock,
  Security: ShieldCheck,
  Logout: SignOut,
  Warning,
  Error: XCircle,
  Calendar: CalendarBlank,
  Clock,

  ...CUSTOM_ICON_REGISTRY,
} as const;

export type IconName = keyof typeof ICON_REGISTRY;
