// src/config/organization.ts
// ─────────────────────────────────────────────────────────────────────────────
// کاتالوگ جامع، واحد و دوزبانه چارت سازمانی (دپارتمان‌ها و نقش‌های شغلی)
// Single Source of Truth for Organizational Chart, Departments & Roles
// ─────────────────────────────────────────────────────────────────────────────

import { ComboboxOption } from "@/components/ui/combobox";

export type OrgRoleLevel =
  | "executive"     // مدیران ارشد و هیئت مدیره
  | "management"    // مدیران دپارتمان‌ها
  | "supervisor"    // سرپرستان و روسای واحدها
  | "specialist"    // کارشناسان و مهندسان
  | "technician"    // تکنسین‌ها و اپراتورهای ارشد
  | "operator"      // اپراتورها و استادکاران
  | "general";      // نیروهای پشتیبانی و کارگران

export interface OrganizationRoleDefinition {
  id: string;
  code?: string;
  departmentId: string;
  titleFa: string;
  titleEn: string;
  level: OrgRoleLevel;
  isManagerial?: boolean;
  parentRoleId?: string;
}

export interface OrganizationDepartmentDefinition {
  id: string;
  code: string;
  nameFa: string;
  nameEn: string;
  badgeClass: string;
  roles: OrganizationRoleDefinition[];
}

// ─── ۱. دپارتمان‌های رسمی سازمان ──────────────────────────────────────────────

export const ORGANIZATION_DEPARTMENTS: OrganizationDepartmentDefinition[] = [
  {
    id: "shareholders",
    code: "SHD",
    nameFa: "سهامداران",
    nameEn: "Shareholders",
    badgeClass: "bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/25",
    roles: [
      { id: "major_shareholder", departmentId: "shareholders", titleFa: "سهامدار عمده", titleEn: "Major Shareholder", level: "executive", isManagerial: true },
      { id: "shareholder", departmentId: "shareholders", titleFa: "سهامدار", titleEn: "Shareholder", level: "executive", isManagerial: true, parentRoleId: "major_shareholder" },
    ],
  },
  {
    id: "executive_board",
    code: "BOD",
    nameFa: "هیئت مدیره",
    nameEn: "Board of Directors",
    badgeClass: "bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/25",
    roles: [
      { id: "chairman", departmentId: "executive_board", titleFa: "رئیس هیئت مدیره", titleEn: "Chairman of the Board", level: "executive", isManagerial: true },
      { id: "vice_chairman", departmentId: "executive_board", titleFa: "نایب رئیس هیئت مدیره", titleEn: "Vice Chairman", level: "executive", isManagerial: true, parentRoleId: "chairman" },
      { id: "board_member", departmentId: "executive_board", titleFa: "عضو هیئت مدیره", titleEn: "Board Member", level: "executive", isManagerial: true, parentRoleId: "chairman" },
    ],
  },
  {
    id: "ceo_office",
    code: "CEO",
    nameFa: "دفتر مدیر عامل",
    nameEn: "CEO Office",
    badgeClass: "bg-slate-500/10 text-slate-700 dark:text-slate-300 border-slate-500/25",
    roles: [
      { id: "ceo", departmentId: "ceo_office", titleFa: "مدیر عامل", titleEn: "Chief Executive Officer (CEO)", level: "executive", isManagerial: true },
      { id: "ceo_office_head", departmentId: "ceo_office", titleFa: "رئیس دفتر مدیر عامل", titleEn: "Head of CEO Office", level: "specialist", parentRoleId: "ceo" },
      { id: "ceo_assistant", departmentId: "ceo_office", titleFa: "دستیار مدیرعامل", titleEn: "CEO Assistant", level: "specialist", parentRoleId: "ceo_office_head" },
    ],
  },
  {
    id: "deputies",
    code: "DEP",
    nameFa: "معاونت‌ها",
    nameEn: "Executive Deputies",
    badgeClass: "bg-sky-500/10 text-sky-700 dark:text-sky-300 border-sky-500/25",
    roles: [
      { id: "executive_deputy", departmentId: "deputies", titleFa: "معاونت اجرایی", titleEn: "Executive Deputy (COO)", level: "executive", isManagerial: true, parentRoleId: "ceo" },
      { id: "vp_engineering", departmentId: "deputies", titleFa: "معاونت مهندسی و پژوهش", titleEn: "VP of Engineering & Research", level: "executive", isManagerial: true, parentRoleId: "ceo" },
      { id: "vp_projects", departmentId: "deputies", titleFa: "معاونت اجرایی پروژه‌ها", titleEn: "Executive VP of Projects", level: "executive", isManagerial: true, parentRoleId: "ceo" },
    ],
  },
  {
    id: "consultants_dept",
    code: "CON",
    nameFa: "مشاوران",
    nameEn: "Consultants",
    badgeClass: "bg-violet-500/10 text-violet-700 dark:text-violet-300 border-violet-500/25",
    roles: [
      { id: "consultants", departmentId: "consultants_dept", titleFa: "مشاوران", titleEn: "Consultants", level: "management", isManagerial: true, parentRoleId: "ceo" },
    ],
  },
  {
    id: "auditing_dept",
    code: "AUD",
    nameFa: "موسسه حسابرسی",
    nameEn: "Auditing Firm",
    badgeClass: "bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border-indigo-500/25",
    roles: [
      { id: "auditing_firm", departmentId: "auditing_dept", titleFa: "موسسه حسابرسی", titleEn: "Auditing Firm", level: "management", isManagerial: true, parentRoleId: "ceo" },
    ],
  },
  {
    id: "engineering",
    code: "ENG",
    nameFa: "مهندسی و طراحی",
    nameEn: "Engineering & Design",
    badgeClass: "bg-blue-500/10 text-blue-700 dark:text-blue-300 border-blue-500/25",
    roles: [
      { id: "eng_manager", departmentId: "engineering", titleFa: "مدیر مهندسی", titleEn: "Engineering Manager", level: "management", isManagerial: true },
      { id: "eng_assistant", departmentId: "engineering", titleFa: "دستیار مدیر مهندسی", titleEn: "Engineering Manager Assistant", level: "specialist", parentRoleId: "eng_manager" },
      { id: "eng_mech_manager", departmentId: "engineering", titleFa: "مدیر مهندسی مکانیک", titleEn: "Mechanical Engineering Manager", level: "management", isManagerial: true, parentRoleId: "eng_manager" },
      { id: "eng_proc_manager", departmentId: "engineering", titleFa: "مدیر مهندسی فرآیند", titleEn: "Process Engineering Manager", level: "management", isManagerial: true, parentRoleId: "eng_manager" },
      { id: "sr_mech_engineer", departmentId: "engineering", titleFa: "کارشناس ارشد مهندسی مکانیک", titleEn: "Senior Mechanical Engineer", level: "specialist", parentRoleId: "eng_mech_manager" },
      { id: "mech_engineer", departmentId: "engineering", titleFa: "کارشناس مهندسی مکانیک", titleEn: "Mechanical Engineer", level: "specialist", parentRoleId: "eng_mech_manager" },
      { id: "cad_designer", departmentId: "engineering", titleFa: "طراح و نقشه‌کش صنعتی", titleEn: "Industrial Design & CAD Specialist", level: "specialist", parentRoleId: "eng_mech_manager" },
      { id: "graphic_designer", departmentId: "engineering", titleFa: "طراح و گرافیست", titleEn: "Graphic Designer", level: "specialist", parentRoleId: "eng_manager" },
      { id: "eng_specialist", departmentId: "engineering", titleFa: "کارشناس مهندسی", titleEn: "Engineering Specialist", level: "specialist", parentRoleId: "eng_manager" },

      // Unit 1: Package (پکیج)
      { id: "eng_package", departmentId: "engineering", titleFa: "مدیر واحد پکیج", titleEn: "Package Unit Manager", level: "management", isManagerial: true, parentRoleId: "eng_mech_manager" },
      { id: "pkg_mech_head", departmentId: "engineering", titleFa: "سرپرست مکانیک پکیج", titleEn: "Mech. Dep. Head (Package)", level: "supervisor", isManagerial: true, parentRoleId: "eng_package" },
      { id: "pkg_mech_assistant", departmentId: "engineering", titleFa: "دستیار سرپرست مکانیک پکیج", titleEn: "Assistant (Package Mech)", level: "specialist", parentRoleId: "pkg_mech_head" },
      { id: "pkg_mech_expert", departmentId: "engineering", titleFa: "کارشناس مکانیک پکیج", titleEn: "Mech. Expert (Package)", level: "specialist", parentRoleId: "pkg_mech_head" },
      { id: "pkg_proc_head", departmentId: "engineering", titleFa: "سرپرست فرآیند پکیج", titleEn: "Process Dep. Head (Package)", level: "supervisor", isManagerial: true, parentRoleId: "eng_package" },
      { id: "pkg_proc_expert", departmentId: "engineering", titleFa: "کارشناس فرآیند پکیج", titleEn: "Process Expert (Package)", level: "specialist", parentRoleId: "pkg_proc_head" },
      { id: "pkg_rotary_sup", departmentId: "engineering", titleFa: "سرپرست تجهیزات دوار (Rotary)", titleEn: "Rotary Supervisor", level: "supervisor", isManagerial: true, parentRoleId: "eng_package" },
      { id: "pkg_instrument_sup", departmentId: "engineering", titleFa: "سرپرست ابزار دقیق (Instrument)", titleEn: "Instrument Supervisor", level: "supervisor", isManagerial: true, parentRoleId: "eng_package" },
      { id: "pkg_piping_sup", departmentId: "engineering", titleFa: "سرپرست پایپینگ (Piping / Stress)", titleEn: "Piping (Stress) Supervisor", level: "supervisor", isManagerial: true, parentRoleId: "eng_package" },
      { id: "pkg_electrical_sup", departmentId: "engineering", titleFa: "سرپرست برق (Electrical)", titleEn: "Electrical Supervisor", level: "supervisor", isManagerial: true, parentRoleId: "eng_package" },
      { id: "pkg_civil_sup", departmentId: "engineering", titleFa: "سرپرست سیویل (Civil)", titleEn: "Civil Supervisor", level: "supervisor", isManagerial: true, parentRoleId: "eng_package" },
      { id: "pkg_structural_sup", departmentId: "engineering", titleFa: "سرپرست سازه (Structural)", titleEn: "Structural Supervisor", level: "supervisor", isManagerial: true, parentRoleId: "eng_package" },
      { id: "pkg_plc_sup", departmentId: "engineering", titleFa: "سرپرست PLC و اتوماسیون", titleEn: "PLC Supervisor", level: "supervisor", isManagerial: true, parentRoleId: "eng_package" },

      // Unit 2: Mass Transfer / Separation (انتقال جرم و جداسازی)
      { id: "eng_mass_transfer", departmentId: "engineering", titleFa: "مدیر واحد انتقال جرم و جداسازی", titleEn: "Mass Transfer / Separation Unit Manager", level: "management", isManagerial: true, parentRoleId: "eng_mech_manager" },
      { id: "mt_mech_head", departmentId: "engineering", titleFa: "سرپرست مکانیک انتقال جرم", titleEn: "Mech. Dep. Head (Mass Transfer)", level: "supervisor", isManagerial: true, parentRoleId: "eng_mass_transfer" },
      { id: "mt_mech_assistant", departmentId: "engineering", titleFa: "دستیار سرپرست مکانیک انتقال جرم", titleEn: "Assistant (Mass Transfer Mech)", level: "specialist", parentRoleId: "mt_mech_head" },
      { id: "mt_mech_expert", departmentId: "engineering", titleFa: "کارشناس مکانیک انتقال جرم", titleEn: "Mech. Expert (Mass Transfer)", level: "specialist", parentRoleId: "mt_mech_head" },
      { id: "mt_proc_head", departmentId: "engineering", titleFa: "سرپرست فرآیند انتقال جرم", titleEn: "Process Dep. Head (Mass Transfer)", level: "supervisor", isManagerial: true, parentRoleId: "eng_mass_transfer" },
      { id: "mt_proc_expert", departmentId: "engineering", titleFa: "کارشناس فرآیند انتقال جرم", titleEn: "Process Expert (Mass Transfer)", level: "specialist", parentRoleId: "mt_proc_head" },

      // Unit 3: Reactor Int. / Filtration (تجهیزات داخلی راکتور / فیلتراسیون)
      { id: "eng_reactor_filtration", departmentId: "engineering", titleFa: "مدیر واحد تجهیزات داخلی راکتور و فیلتراسیون", titleEn: "Reactor Int. / Filtration Unit Manager", level: "management", isManagerial: true, parentRoleId: "eng_mech_manager" },
      { id: "rf_mech_head", departmentId: "engineering", titleFa: "سرپرست مکانیک راکتور و فیلتراسیون", titleEn: "Mech. Dep. Head (Reactor/Filtration)", level: "supervisor", isManagerial: true, parentRoleId: "eng_reactor_filtration" },
      { id: "rf_mech_assistant", departmentId: "engineering", titleFa: "دستیار سرپرست مکانیک راکتور و فیلتراسیون", titleEn: "Assistant (Reactor/Filtration Mech)", level: "specialist", parentRoleId: "rf_mech_head" },
      { id: "rf_mech_expert", departmentId: "engineering", titleFa: "کارشناس مکانیک راکتور و فیلتراسیون", titleEn: "Mech. Expert (Reactor/Filtration)", level: "specialist", parentRoleId: "rf_mech_head" },
      { id: "rf_proc_head", departmentId: "engineering", titleFa: "سرپرست فرآیند راکتور و فیلتراسیون", titleEn: "Process Dep. Head (Reactor/Filtration)", level: "supervisor", isManagerial: true, parentRoleId: "eng_reactor_filtration" },
      { id: "rf_proc_expert", departmentId: "engineering", titleFa: "کارشناس فرآیند راکتور و فیلتراسیون", titleEn: "Process Expert (Reactor/Filtration)", level: "specialist", parentRoleId: "rf_proc_head" },
    ],
  },
  {
    id: "project_control",
    code: "PCO",
    nameFa: "برنامه‌ریزی و کنترل پروژه",
    nameEn: "Project Planning & Control",
    badgeClass: "bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border-indigo-500/25",
    roles: [
      { id: "project_manager", departmentId: "project_control", titleFa: "مدیر پروژه", titleEn: "Project Manager", level: "management", isManagerial: true },
      { id: "pco_supervisor", departmentId: "project_control", titleFa: "سرپرست برنامه‌ریزی و کنترل پروژه", titleEn: "Project Planning & Control Supervisor", level: "supervisor", isManagerial: true },
      { id: "pco_specialist", departmentId: "project_control", titleFa: "کارشناس برنامه‌ریزی و کنترل پروژه", titleEn: "Project Planning & Control Specialist", level: "specialist" },
      { id: "planning_specialist", departmentId: "project_control", titleFa: "کارشناس برنامه‌ریزی", titleEn: "Planning Specialist", level: "specialist" },
    ],
  },
  {
    id: "market_development",
    code: "MKT",
    nameFa: "توسعه بازار و فروش",
    nameEn: "Market Development & Sales",
    badgeClass: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/25",
    roles: [
      { id: "mkt_manager", departmentId: "market_development", titleFa: "مدیر توسعه بازار و فروش", titleEn: "Market Development & Sales Manager", level: "management", isManagerial: true },
      { id: "mkt_secretary", departmentId: "market_development", titleFa: "منشی مدیر توسعه بازار", titleEn: "Market Development Manager Secretary", level: "specialist", parentRoleId: "mkt_manager" },
      { id: "mkt_sup_sep", departmentId: "market_development", titleFa: "سرپرست توسعه بازار - بخش جداکننده‌ها", titleEn: "Market Dev Supervisor - Separators", level: "supervisor", isManagerial: true },
      { id: "mkt_sup_reactor", departmentId: "market_development", titleFa: "سرپرست توسعه بازار - بخش راکتور", titleEn: "Market Dev Supervisor - Reactors", level: "supervisor", isManagerial: true },
      { id: "mkt_sup_filter", departmentId: "market_development", titleFa: "سرپرست توسعه بازار - بخش فیلتر", titleEn: "Market Dev Supervisor - Filters", level: "supervisor", isManagerial: true },
      { id: "mkt_specialist", departmentId: "market_development", titleFa: "کارشناس توسعه بازار", titleEn: "Market Development Specialist", level: "specialist" },
      { id: "sales_specialist", departmentId: "market_development", titleFa: "کارشناس فروش", titleEn: "Sales Specialist", level: "specialist" },
      { id: "adv_specialist", departmentId: "market_development", titleFa: "کارشناس تبلیغات و مارکتینگ", titleEn: "Marketing & Advertising Specialist", level: "specialist" },
    ],
  },
  {
    id: "factory_manufacturing",
    code: "FACT",
    nameFa: "تولید و عملیات کارخانه",
    nameEn: "Factory & Manufacturing",
    badgeClass: "bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/25",
    roles: [
      { id: "factory_manager", departmentId: "factory_manufacturing", titleFa: "مدیر کارخانه", titleEn: "Factory Manager", level: "management", isManagerial: true },
      { id: "factory_rnd_sup", departmentId: "factory_manufacturing", titleFa: "سرپرست تحقیق و توسعه کارخانه", titleEn: "Factory R&D Supervisor", level: "supervisor", isManagerial: true, parentRoleId: "factory_manager" },
      { id: "factory_rnd_spec", departmentId: "factory_manufacturing", titleFa: "کارشناس تحقیق و توسعه کارخانه", titleEn: "Factory R&D Specialist", level: "specialist", parentRoleId: "factory_rnd_sup" },
      { id: "factory_rnd_tech", departmentId: "factory_manufacturing", titleFa: "تکنسین تحقیق و توسعه کارخانه", titleEn: "Factory R&D Technician", level: "technician", parentRoleId: "factory_rnd_sup" },
      { id: "workshop_sup", departmentId: "factory_manufacturing", titleFa: "سرپرست کارگاه", titleEn: "Workshop Supervisor", level: "supervisor", isManagerial: true, parentRoleId: "factory_manager" },
      { id: "prod_sup", departmentId: "factory_manufacturing", titleFa: "سرپرست تولید", titleEn: "Production Supervisor", level: "supervisor", isManagerial: true, parentRoleId: "factory_manager" },
      { id: "welding_foreman", departmentId: "factory_manufacturing", titleFa: "فورمن جوش", titleEn: "Welding Foreman", level: "supervisor", isManagerial: true, parentRoleId: "factory_manager" },
      { id: "welder_saw", departmentId: "factory_manufacturing", titleFa: "جوشکار زیر پودری", titleEn: "Submerged Arc Welder (SAW)", level: "operator", parentRoleId: "welding_foreman" },
      { id: "welder_elec", departmentId: "factory_manufacturing", titleFa: "جوشکار برق و آرگون", titleEn: "Electric & TIG Welder", level: "operator", parentRoleId: "welding_foreman" },
      { id: "welder_g1", departmentId: "factory_manufacturing", titleFa: "جوشکار درجه ۱", titleEn: "Welder Grade 1", level: "operator", parentRoleId: "welding_foreman" },
      { id: "welder_g2", departmentId: "factory_manufacturing", titleFa: "جوشکار درجه ۲", titleEn: "Welder Grade 2", level: "operator", parentRoleId: "welding_foreman" },
      { id: "welder_asst", departmentId: "factory_manufacturing", titleFa: "کمک جوشکار", titleEn: "Assistant Welder", level: "operator", parentRoleId: "welding_foreman" },
      { id: "machining_sup", departmentId: "factory_manufacturing", titleFa: "سرپرست ماشین‌کاری و CNC", titleEn: "Machining & CNC Supervisor", level: "supervisor", isManagerial: true, parentRoleId: "factory_manager" },
      { id: "cnc_operator", departmentId: "factory_manufacturing", titleFa: "اپراتور دستگاه CNC", titleEn: "CNC Machine Operator", level: "operator", parentRoleId: "machining_sup" },
      { id: "cnc_asst", departmentId: "factory_manufacturing", titleFa: "کمک اپراتور CNC", titleEn: "Assistant CNC Operator", level: "operator", parentRoleId: "machining_sup" },
      { id: "lathe_machinist", departmentId: "factory_manufacturing", titleFa: "تراشکار", titleEn: "Lathe Machinist", level: "operator", parentRoleId: "machining_sup" },
      { id: "milling_machinist", departmentId: "factory_manufacturing", titleFa: "فرزکار", titleEn: "Milling Machinist", level: "operator", parentRoleId: "machining_sup" },
      { id: "drill_operator", departmentId: "factory_manufacturing", titleFa: "اپراتور دستگاه دریل", titleEn: "Drill Machine Operator", level: "operator", parentRoleId: "machining_sup" },
      { id: "press_operator", departmentId: "factory_manufacturing", titleFa: "اپراتور پرس و برشکاری", titleEn: "Press & Cutting Operator", level: "operator", parentRoleId: "machining_sup" },
      { id: "cutter_operator", departmentId: "factory_manufacturing", titleFa: "برشکار", titleEn: "Flame Cutter", level: "operator", parentRoleId: "machining_sup" },
      { id: "grinder", departmentId: "factory_manufacturing", titleFa: "سنگ‌زن و پلیسه‌گیر", titleEn: "Grinder & Deburrer", level: "operator", parentRoleId: "machining_sup" },
      { id: "polisher", departmentId: "factory_manufacturing", titleFa: "پولیش‌کار", titleEn: "Polisher", level: "operator", parentRoleId: "machining_sup" },
      { id: "acid_wash_operator", departmentId: "factory_manufacturing", titleFa: "اپراتور اسیدواش", titleEn: "Acid Wash Operator", level: "operator", parentRoleId: "prod_sup" },
      { id: "laser_operator", departmentId: "factory_manufacturing", titleFa: "اپراتور لیزر حکاکی", titleEn: "Laser Engraving Operator", level: "operator", parentRoleId: "prod_sup" },
      { id: "assembly_sup", departmentId: "factory_manufacturing", titleFa: "سرپرست مونتاژ", titleEn: "Assembly Supervisor", level: "supervisor", isManagerial: true, parentRoleId: "factory_manager" },
      { id: "assembler_g1", departmentId: "factory_manufacturing", titleFa: "مونتاژکار درجه ۱", titleEn: "Assembler Grade 1", level: "operator", parentRoleId: "assembly_sup" },
      { id: "assembler_g2", departmentId: "factory_manufacturing", titleFa: "مونتاژکار درجه ۲", titleEn: "Assembler Grade 2", level: "operator", parentRoleId: "assembly_sup" },
      { id: "assembler_g3", departmentId: "factory_manufacturing", titleFa: "مونتاژکار درجه ۳", titleEn: "Assembler Grade 3", level: "operator", parentRoleId: "assembly_sup" },
      { id: "assembler_asst", departmentId: "factory_manufacturing", titleFa: "کمک مونتاژکار", titleEn: "Assistant Assembler", level: "operator", parentRoleId: "assembly_sup" },
      { id: "plant_electrician", departmentId: "factory_manufacturing", titleFa: "برق‌کار صنعتی کارخانه", titleEn: "Industrial Factory Electrician", level: "technician", parentRoleId: "workshop_sup" },
      { id: "facilities_tech", departmentId: "factory_manufacturing", titleFa: "مسئول تأسیسات و تعمیرات", titleEn: "Facilities & Maintenance Technician", level: "technician", parentRoleId: "workshop_sup" },
      { id: "carpentry_sup", departmentId: "factory_manufacturing", titleFa: "سرپرست نجاری و بسته‌بندی", titleEn: "Carpentry & Packaging Supervisor", level: "supervisor", isManagerial: true, parentRoleId: "factory_manager" },
      { id: "carpenter", departmentId: "factory_manufacturing", titleFa: "نجار صنعتی", titleEn: "Industrial Carpenter", level: "operator", parentRoleId: "carpentry_sup" },
      { id: "carpenter_asst", departmentId: "factory_manufacturing", titleFa: "کمک نجار", titleEn: "Assistant Carpenter", level: "operator", parentRoleId: "carpentry_sup" },
      { id: "factory_tech_worker", departmentId: "factory_manufacturing", titleFa: "کارگر فنی کارخانه", titleEn: "Factory Technical Worker", level: "operator", parentRoleId: "prod_sup" },
      { id: "factory_general_worker", departmentId: "factory_manufacturing", titleFa: "کارگر ساده کارخانه", titleEn: "Factory General Worker", level: "general", parentRoleId: "prod_sup" },
    ],
  },
  {
    id: "factory_detail",
    code: "DTL",
    nameFa: "مهندسی کارخانه",
    nameEn: "Factory Detail Engineering",
    badgeClass: "bg-teal-500/10 text-teal-700 dark:text-teal-300 border-teal-500/25",
    roles: [
      { id: "tech_office_sup", departmentId: "factory_detail", titleFa: "سرپرست دفتر فنی", titleEn: "Technical Office Supervisor", level: "supervisor", isManagerial: true, parentRoleId: "factory_manager" },
      { id: "tech_office_specialist", departmentId: "factory_detail", titleFa: "کارشناس دفتر فنی", titleEn: "Technical Office Specialist", level: "specialist" },
      { id: "shop_drawing_specialist", departmentId: "factory_detail", titleFa: "کارشناس شاپ دراوینگ و دیتیل", titleEn: "Shop Drawing Specialist", level: "specialist" },
    ],
  },
  {
    id: "factory_qc",
    code: "QC",
    nameFa: "کنترل کیفیت کارخانه",
    nameEn: "Factory Quality Control",
    badgeClass: "bg-purple-500/10 text-purple-700 dark:text-purple-300 border-purple-500/25",
    roles: [
      { id: "qc_manager", departmentId: "factory_qc", titleFa: "مدیر کنترل کیفیت", titleEn: "Quality Control Manager", level: "management", isManagerial: true },
      { id: "qc_sup", departmentId: "factory_qc", titleFa: "سرپرست کنترل کیفیت", titleEn: "Quality Control Supervisor", level: "supervisor", isManagerial: true },
      { id: "qc_inspector", departmentId: "factory_qc", titleFa: "کارشناس کنترل کیفیت (QC)", titleEn: "Quality Control Inspector", level: "specialist" },
      { id: "prod_control_specialist", departmentId: "factory_qc", titleFa: "کارشناس کنترل تولید", titleEn: "Production Control Specialist", level: "specialist" },
    ],
  },
  {
    id: "procurement",
    code: "PROCUR",
    nameFa: "تدارکات، ساخت و خرید",
    nameEn: "Procurement & Supply Chain",
    badgeClass: "bg-orange-500/10 text-orange-700 dark:text-orange-300 border-orange-500/25",
    roles: [
      { id: "proc_manager", departmentId: "procurement", titleFa: "مدیر تدارکات و بازرگانی", titleEn: "Procurement & Commercial Manager", level: "management", isManagerial: true },
      { id: "proc_sup", departmentId: "procurement", titleFa: "مسئول تدارکات و ساخت", titleEn: "Procurement & Manufacturing Lead", level: "supervisor", isManagerial: true },
      { id: "foreign_proc_specialist", departmentId: "procurement", titleFa: "کارشناس خرید خارجی", titleEn: "Foreign Procurement Specialist", level: "specialist" },
      { id: "domestic_comm_specialist", departmentId: "procurement", titleFa: "کارشناس بازرگانی داخلی", titleEn: "Domestic Commercial Specialist", level: "specialist" },
      { id: "purchasing_specialist", departmentId: "procurement", titleFa: "کارشناس خرید و تدارکات", titleEn: "Purchasing & Procurement Specialist", level: "specialist" },
      { id: "commercial_clerk", departmentId: "procurement", titleFa: "کارمند بازرگانی", titleEn: "Commercial Clerk", level: "specialist" },
    ],
  },
  {
    id: "it_systems",
    code: "IT",
    nameFa: "فناوری اطلاعات (انفورماتیک)",
    nameEn: "Information Technology (IT)",
    badgeClass: "bg-violet-500/10 text-violet-700 dark:text-violet-300 border-violet-500/25",
    roles: [
      { id: "it_manager", departmentId: "it_systems", titleFa: "مدیر فناوری اطلاعات", titleEn: "Information Technology Manager", level: "management", isManagerial: true },
      { id: "it_sup", departmentId: "it_systems", titleFa: "سرپرست فناوری اطلاعات", titleEn: "IT Infrastructure Supervisor", level: "supervisor", isManagerial: true },
      { id: "network_specialist", departmentId: "it_systems", titleFa: "کارشناس فناوری اطلاعات و شبکه", titleEn: "Network & IT Specialist", level: "specialist" },
      { id: "software_specialist", departmentId: "it_systems", titleFa: "کارشناس نرم‌افزار و سامانه", titleEn: "Software & Systems Specialist", level: "specialist" },
      { id: "it_clerk", departmentId: "it_systems", titleFa: "کارمند فناوری اطلاعات", titleEn: "IT Support Clerk", level: "technician" },
    ],
  },
  {
    id: "hseq",
    code: "HSEQ",
    nameFa: "ایمنی، بهداشت و محیط زیست",
    nameEn: "HSEQ & Safety",
    badgeClass: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/25",
    roles: [
      { id: "hseq_manager", departmentId: "hseq", titleFa: "مدیر ایمنی، بهداشت و محیط زیست", titleEn: "HSEQ Manager", level: "management", isManagerial: true },
      { id: "hse_sup", departmentId: "hseq", titleFa: "سرپرست ایمنی و بهداشت", titleEn: "Safety & Health Supervisor", level: "supervisor", isManagerial: true },
      { id: "hse_specialist", departmentId: "hseq", titleFa: "کارشناس ایمنی و بهداشت (HSE)", titleEn: "HSE Officer / Specialist", level: "specialist" },
      { id: "qa_sup", departmentId: "hseq", titleFa: "سرپرست تضمین کیفیت", titleEn: "Quality Assurance (QA) Supervisor", level: "supervisor", isManagerial: true },
    ],
  },
  {
    id: "finance",
    code: "FIN",
    nameFa: "مالی و حسابداری",
    nameEn: "Finance & Accounting",
    badgeClass: "bg-yellow-500/10 text-yellow-700 dark:text-yellow-300 border-yellow-500/25",
    roles: [
      { id: "cfo", departmentId: "finance", titleFa: "مدیر مالی", titleEn: "Chief Financial Officer (CFO)", level: "management", isManagerial: true },
      { id: "finance_sup", departmentId: "finance", titleFa: "سرپرست اداری و مالی", titleEn: "Finance & Admin Supervisor", level: "supervisor", isManagerial: true },
      { id: "banking_sup", departmentId: "finance", titleFa: "سرپرست امور بانکی", titleEn: "Banking & Treasury Supervisor", level: "supervisor", isManagerial: true },
      { id: "sr_accountant", departmentId: "finance", titleFa: "کارشناس ارشد مالی", titleEn: "Senior Accountant", level: "specialist" },
      { id: "accountant", departmentId: "finance", titleFa: "حسابدار", titleEn: "Accountant", level: "specialist" },
      { id: "accounting_finance_specialist", departmentId: "finance", titleFa: "کارشناس حسابداری و مالی", titleEn: "Accounting & Finance Specialist", level: "specialist" },
      { id: "receivables_clerk", departmentId: "finance", titleFa: "کارشناس پیگیری وصول مطالبات", titleEn: "Accounts Receivable Specialist", level: "specialist" },
    ],
  },
  {
    id: "admin_hr",
    code: "HR",
    nameFa: "اداری و منابع انسانی",
    nameEn: "Administration & HR",
    badgeClass: "bg-sky-500/10 text-sky-700 dark:text-sky-300 border-sky-500/25",
    roles: [
      { id: "hr_manager", departmentId: "admin_hr", titleFa: "مدیر امور اداری", titleEn: "HR & Administrative Manager", level: "management", isManagerial: true },
      { id: "admin_sup", departmentId: "admin_hr", titleFa: "سرپرست امور اداری", titleEn: "Administrative Affairs Supervisor", level: "supervisor", isManagerial: true, parentRoleId: "hr_manager" },
      { id: "finance_admin_sup", departmentId: "admin_hr", titleFa: "سرپرست امور مالی و اداری", titleEn: "Finance & Admin Supervisor", level: "supervisor", isManagerial: true, parentRoleId: "hr_manager" },
      { id: "hr_accounting_specialist", departmentId: "admin_hr", titleFa: "کارشناس حسابداری و مالی", titleEn: "Accounting & Finance Specialist", level: "specialist", parentRoleId: "finance_admin_sup" },
      { id: "office_head", departmentId: "admin_hr", titleFa: "مسئول دفتر و دبیرخانه", titleEn: "Office & Secretariat Coordinator", level: "specialist", parentRoleId: "admin_sup" },
      { id: "admin_clerk", departmentId: "admin_hr", titleFa: "کارمند اداری", titleEn: "Administrative Clerk", level: "specialist", parentRoleId: "admin_sup" },
      { id: "head_chef", departmentId: "admin_hr", titleFa: "سر آشپز", titleEn: "Head Chef", level: "operator", parentRoleId: "admin_sup" },
      { id: "asst_cook", departmentId: "admin_hr", titleFa: "کمک آشپز", titleEn: "Assistant Cook", level: "general", parentRoleId: "head_chef" },
      { id: "hospitality", departmentId: "admin_hr", titleFa: "نیروی خدمات و تشریفات", titleEn: "Hospitality & Services Staff", level: "general", parentRoleId: "admin_sup" },
      { id: "courier", departmentId: "admin_hr", titleFa: "تحصیلدار و پیک سازمانی", titleEn: "Corporate Courier", level: "general", parentRoleId: "admin_sup" },
      { id: "driver", departmentId: "admin_hr", titleFa: "راننده سازمان", titleEn: "Company Driver", level: "general", parentRoleId: "admin_sup" },
      { id: "security_guard", departmentId: "admin_hr", titleFa: "نگهبان", titleEn: "Security Guard", level: "general", parentRoleId: "admin_sup" },
      { id: "night_guard", departmentId: "admin_hr", titleFa: "نگهبان شب", titleEn: "Night Security Guard", level: "general", parentRoleId: "admin_sup" },
      { id: "gardener", departmentId: "admin_hr", titleFa: "باغبان و متصدی فضای سبز", titleEn: "Landscaping & Gardening Staff", level: "general", parentRoleId: "admin_sup" },
    ],
  },
  {
    id: "warehouse_logistics",
    code: "WH",
    nameFa: "انبار و لجستیک",
    nameEn: "Warehouse & Logistics",
    badgeClass: "bg-stone-500/10 text-stone-700 dark:text-stone-300 border-stone-500/25",
    roles: [
      { id: "warehouse_sup", departmentId: "warehouse_logistics", titleFa: "سرپرست انبار", titleEn: "Warehouse Supervisor", level: "supervisor", isManagerial: true, parentRoleId: "factory_manager" },
      { id: "warehouse_keeper", departmentId: "warehouse_logistics", titleFa: "انباردار", titleEn: "Warehouse Keeper", level: "specialist" },
      { id: "warehouse_asst", departmentId: "warehouse_logistics", titleFa: "کمک انباردار", titleEn: "Assistant Warehouse Keeper", level: "operator" },
      { id: "warehouse_clerk", departmentId: "warehouse_logistics", titleFa: "کارمند انبار", titleEn: "Warehouse Clerk", level: "specialist" },
      { id: "forklift_driver", departmentId: "warehouse_logistics", titleFa: "راننده لیفتراک", titleEn: "Forklift Driver", level: "operator" },
      { id: "logistics_driver", departmentId: "warehouse_logistics", titleFa: "راننده نیسان و ترابری", titleEn: "Logistics & Transport Driver", level: "operator" },
      { id: "warehouse_worker", departmentId: "warehouse_logistics", titleFa: "کارگر انبار", titleEn: "Warehouse Worker", level: "general" },
    ],
  },
  {
    id: "rnd",
    code: "RND",
    nameFa: "تحقیق و توسعه دفتر",
    nameEn: "Head Office R&D",
    badgeClass: "bg-pink-500/10 text-pink-700 dark:text-pink-300 border-pink-500/25",
    roles: [
      { id: "rnd_manager", departmentId: "rnd", titleFa: "مدیر تحقیق و توسعه", titleEn: "R&D Manager", level: "management", isManagerial: true, parentRoleId: "factory_manager" },
      { id: "rnd_specialist", departmentId: "rnd", titleFa: "کارشناس تحقیق و توسعه", titleEn: "R&D Specialist", level: "specialist" },
      { id: "lab_analyst", departmentId: "rnd", titleFa: "کارشناس آزمایشگاه و آنالیز مواد", titleEn: "Laboratory & Materials Analyst", level: "specialist" },
      { id: "formulation_specialist", departmentId: "rnd", titleFa: "کارشناس فرمولاسیون و فرآوری", titleEn: "Formulation & Processing Specialist", level: "specialist" },
    ],
  },
  {
    id: "iss",
    code: "ISS",
    nameFa: "واحد سیستم‌ها و راهکارهای اطلاعاتی",
    nameEn: "Information Systems & Solutions",
    badgeClass: "bg-cyan-500/10 text-cyan-700 dark:text-cyan-300 border-cyan-500/25",
    roles: [
      { id: "iss_manager", departmentId: "iss", titleFa: "مدیر واحد سیستم‌ها و راهکارهای اطلاعاتی", titleEn: "Information Systems & Solutions Manager", level: "management", isManagerial: true, parentRoleId: "ceo" },
      { id: "iss_specialist", departmentId: "iss", titleFa: "کارشناس سیستم‌ها و راهکارهای اطلاعاتی", titleEn: "Information Systems & Solutions Specialist", level: "specialist", parentRoleId: "iss_manager" },
    ],
  },
];

// ─── ۲. آرایه مسطح کلیه نقش‌های سازمانی و رجیستری زنده ─────────────────────────

export const ORGANIZATION_ROLES: OrganizationRoleDefinition[] = ORGANIZATION_DEPARTMENTS.flatMap(
  (dept) => dept.roles
);

// In-memory live active departments registry (Single Source of Truth)
let _activeDepartments: OrganizationDepartmentDefinition[] = ORGANIZATION_DEPARTMENTS;

export function setLiveOrganizationDepartments(depts: OrganizationDepartmentDefinition[]): void {
  if (Array.isArray(depts) && depts.length > 0) {
    _activeDepartments = depts;
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("esp_organization_updated", { detail: depts }));
    }
  }
}

export function getLiveOrganizationDepartments(): OrganizationDepartmentDefinition[] {
  return _activeDepartments;
}

export function getLiveOrganizationRoles(): OrganizationRoleDefinition[] {
  return _activeDepartments.flatMap((dept) => dept.roles);
}

// ─── ۳. توابع کمکی تبدیل به گزینه‌های Combobox ──────────────────────────────────

/**
 * دریافت لیست کلیه دپارتمان‌ها به صورت گزینه‌های شیک برای Combobox
 */
export function getOrganizationDepartmentOptions(
  isRtl: boolean = true,
  customDepartments?: OrganizationDepartmentDefinition[]
): ComboboxOption[] {
  const depts = (customDepartments && customDepartments.length > 0) ? customDepartments : _activeDepartments;
  return depts.map((dept) => ({
    value: dept.nameFa,
    label: isRtl ? dept.nameFa : dept.nameEn,
    hint: dept.code,
    hintClassName: "font-mono text-[10px] uppercase font-bold",
  }));
}

/**
 * دریافت لیست نقش‌های شغلی فیلتر شده بر اساس دپارتمان برای Combobox (به صورت آبشاری)
 */
export function getOrganizationRoleOptions(
  departmentNameOrId?: string,
  isRtl: boolean = true,
  customDepartments?: OrganizationDepartmentDefinition[]
): ComboboxOption[] {
  const depts = (customDepartments && customDepartments.length > 0) ? customDepartments : _activeDepartments;
  let roles = depts.flatMap((d) => d.roles);

  if (departmentNameOrId && departmentNameOrId.trim()) {
    const norm = departmentNameOrId.trim().toLowerCase();
    const matchedDept = depts.find(
      (d) =>
        d.id.toLowerCase() === norm ||
        d.nameFa.toLowerCase() === norm ||
        d.nameEn.toLowerCase() === norm ||
        d.code.toLowerCase() === norm
    );
    if (matchedDept) {
      roles = matchedDept.roles;
    }
  }

  return roles.map((role) => ({
    value: role.titleFa,
    label: isRtl ? role.titleFa : role.titleEn,
    hint: isRtl
      ? depts.find((d) => d.id === role.departmentId)?.nameFa
      : depts.find((d) => d.id === role.departmentId)?.nameEn,
    hintClassName: "text-[10px] opacity-70",
  }));
}

/**
 * بازیابی شیء مشخصات دپارتمان بر اساس هر رشته خام (نام فارسی، انگلیسی یا کد)
 */
export function resolveOrganizationDepartment(
  raw?: string,
  customDepartments?: OrganizationDepartmentDefinition[]
): OrganizationDepartmentDefinition {
  const depts = (customDepartments && customDepartments.length > 0) ? customDepartments : _activeDepartments;
  if (!raw || !raw.trim()) {
    return depts[1] || depts[0] || ORGANIZATION_DEPARTMENTS[1];
  }
  const clean = raw.trim().toLowerCase();
  const found = depts.find(
    (d) =>
      d.id.toLowerCase() === clean ||
      d.nameFa.toLowerCase() === clean ||
      d.nameEn.toLowerCase() === clean ||
      d.code.toLowerCase() === clean ||
      clean.includes(d.nameFa.toLowerCase()) ||
      clean.includes(d.id.toLowerCase())
  );
  if (found) return found;
  if (clean.includes("سهامدار") || clean.includes("shareholder")) {
    const shd = depts.find((d) => d.id === "shareholders");
    if (shd) return shd;
  }
  if (clean.includes("دفتر مدیر") || clean.includes("مدیر عامل") || clean.includes("مدیرعامل") || clean.includes("ceo")) {
    const ceo = depts.find((d) => d.id === "ceo_office");
    if (ceo) return ceo;
  }
  if (clean.includes("هیئت مدیره") || clean.includes("board")) {
    const bod = depts.find((d) => d.id === "executive_board");
    if (bod) return bod;
  }
  if (clean.includes("فرآیند") || clean.includes("پروسس") || clean.includes("process")) {
    const eng = depts.find((d) => d.id === "engineering");
    if (eng) return eng;
  }
  return depts[1] || depts[0] || ORGANIZATION_DEPARTMENTS[1];
}

interface OrgLookupIndex {
  allRoles: OrganizationRoleDefinition[];
  codeByRoleId: Map<string, string>;
  byIdOrCodeLower: Map<string, OrganizationRoleDefinition>;
  byTitleLower: Map<string, OrganizationRoleDefinition>;
  byIdExact: Map<string, OrganizationRoleDefinition>;
  deptById: Map<string, OrganizationDepartmentDefinition>;
}

const _orgLookupCache = new WeakMap<OrganizationDepartmentDefinition[], OrgLookupIndex>();

function getOrgLookupIndex(depts: OrganizationDepartmentDefinition[]): OrgLookupIndex {
  const cached = _orgLookupCache.get(depts);
  if (cached) return cached;

  const allRoles: OrganizationRoleDefinition[] = [];
  const codeByRoleId = new Map<string, string>();
  const byIdOrCodeLower = new Map<string, OrganizationRoleDefinition>();
  const byTitleLower = new Map<string, OrganizationRoleDefinition>();
  const byIdExact = new Map<string, OrganizationRoleDefinition>();
  const deptById = new Map<string, OrganizationDepartmentDefinition>();

  for (const dept of depts) {
    deptById.set(dept.id, dept);
    const roles = dept.roles || [];
    const prefix = (dept.code || dept.id.slice(0, 3)).toUpperCase();
    for (let i = 0; i < roles.length; i++) {
      const r = roles[i];
      allRoles.push(r);
      const code = r.code || `${prefix}-${String(i + 1).padStart(2, "0")}`;
      codeByRoleId.set(r.id, code);
      byIdExact.set(r.id, r);
      byIdOrCodeLower.set(r.id.toLowerCase(), r);
      byIdOrCodeLower.set(code.toLowerCase(), r);
      if (r.titleFa) byTitleLower.set(r.titleFa.toLowerCase(), r);
      if (r.titleEn) byTitleLower.set(r.titleEn.toLowerCase(), r);
    }
  }

  const index: OrgLookupIndex = {
    allRoles,
    codeByRoleId,
    byIdOrCodeLower,
    byTitleLower,
    byIdExact,
    deptById,
  };
  _orgLookupCache.set(depts, index);
  return index;
}

/**
 * تولید یا بازیابی کد یکتای سمت سازمانی (مثلاً ENG-01)
 */
export function getOrganizationRoleCode(
  roleOrId: OrganizationRoleDefinition | string,
  customDepartments?: OrganizationDepartmentDefinition[]
): string {
  if (typeof roleOrId !== "string" && roleOrId.code) {
    return roleOrId.code;
  }
  const depts = (customDepartments && customDepartments.length > 0) ? customDepartments : _activeDepartments;
  const roleId = typeof roleOrId === "string" ? roleOrId : roleOrId.id;
  return getOrgLookupIndex(depts).codeByRoleId.get(roleId) || roleId.toUpperCase();
}

/**
 * بازیابی قطعی سمت سازمانی فقط بر اساس شناسه یکتا (id) یا کد یکتا (code)
 */
export function getOrganizationRoleByIdOrCode(
  idOrCode?: string | null,
  customDepartments?: OrganizationDepartmentDefinition[]
): OrganizationRoleDefinition | undefined {
  if (!idOrCode || !idOrCode.trim()) return undefined;
  const clean = idOrCode.trim().toLowerCase();
  const depts = (customDepartments && customDepartments.length > 0) ? customDepartments : _activeDepartments;
  return getOrgLookupIndex(depts).byIdOrCodeLower.get(clean);
}

/**
 * بازیابی شیء مشخصات نقش شغلی بر اساس رشته خام یا کد یکتا (بدون انتصاب اشتباه به اولین نقش دپارتمان)
 */
export function resolveOrganizationRole(
  rawTitle?: string,
  departmentHint?: string,
  customDepartments?: OrganizationDepartmentDefinition[]
): OrganizationRoleDefinition | undefined {
  if (!rawTitle || !rawTitle.trim()) {
    return undefined;
  }
  const depts = (customDepartments && customDepartments.length > 0) ? customDepartments : _activeDepartments;
  const index = getOrgLookupIndex(depts);
  const clean = rawTitle.trim().toLowerCase();

  // 1. Exact match by unique id, unique code, titleFa, or titleEn (O(1))
  const byIdOrCode = index.byIdOrCodeLower.get(clean);
  if (byIdOrCode) return byIdOrCode;

  const exact = index.byTitleLower.get(clean);
  if (exact) return exact;

  // Common role title aliases
  if (
    clean === "مدیر بازرگانی" ||
    clean === "مدیر تدارکات" ||
    clean === "commercial manager" ||
    clean === "procurement manager"
  ) {
    const procMgr = index.byIdExact.get("proc_manager");
    if (procMgr) return procMgr;
  }

  // 2. Safe partial match within department if departmentHint is provided (only when user title contains the full role title)
  let pool = index.allRoles;
  if (departmentHint) {
    const dept = resolveOrganizationDepartment(departmentHint, depts);
    pool = dept.roles;
  }

  const partial = pool.find(
    (r) => r.titleFa.trim().length >= 4 && clean.includes(r.titleFa.toLowerCase())
  );
  if (partial) return partial;

  // 3. Safe fallback across all roles (only when user title contains the full role title)
  return index.allRoles.find(
    (r) => r.titleFa.trim().length >= 4 && clean.includes(r.titleFa.toLowerCase())
  );
}

/**
 * تشخیص نقش‌های مدیریتی و سرپرستی (مجاز به عنوان مدیر مستقیم)
 */
export function isManagerialRole(role: OrganizationRoleDefinition): boolean {
  return Boolean(
    role.isManagerial ||
      role.level === "executive" ||
      role.level === "management" ||
      role.level === "supervisor"
  );
}

const MULTI_HOLDER_GOVERNANCE_IDS = new Set([
  "major_shareholder",
  "shareholder",
  "board_member",
  "consultants",
  "auditing_firm",
]);

/**
 * تشخیص امکان تصدی هم‌زمان جایگاه توسط چند نفر.
 * تنها سمت‌های غیرمدیریتی (کارشناس، مهندس، تکنسین، اپراتور، کارگر) و کرسی‌های عضویت مجمع/هیئت‌مدیره/مشاوران می‌توانند بیش از یک نفر داشته باشند؛
 * تمام سمت‌های مدیریتی، سرپرستی و اجرایی یکتا صرفاً توسط یک نفر تصدی می‌شوند.
 */
export function isMultiHolderOrgRole(
  role?: OrganizationRoleDefinition,
  rawTitle?: string
): boolean {
  if (role && role.id && role.id !== "custom") {
    if (MULTI_HOLDER_GOVERNANCE_IDS.has(role.id)) return true;
    if (
      role.isManagerial ||
      role.level === "executive" ||
      role.level === "management" ||
      role.level === "supervisor"
    ) {
      return false;
    }
    return true;
  }

  const norm = (rawTitle || "").trim().toLowerCase();
  if (!norm) return true;
  const managerialKeywords = [
    "مدیر",
    "سرپرست",
    "معاون",
    "رئیس",
    "قائم مقام",
    "manager",
    "director",
    "supervisor",
    "head",
    "chief",
    "ceo",
    "coo",
    "chairman",
    "vice president",
  ];
  return !managerialKeywords.some((kw) => norm.includes(kw));
}

const GLOBAL_SINGLETON_ROLE_IDS = new Set([
  "chairman",
  "vice_chairman",
  "ceo",
  "executive_deputy",
  "vp_engineering",
  "vp_projects",
  "ceo_office_head",
]);

/**
 * مقایسه دقیق دو جایگاه سازمانی (بر اساس شناسه یکتا یا تطبیق دپارتمان و عنوان سمت)
 * تا جابه‌جایی سمت‌های مدیریتی مشابه در دپارتمان‌های متفاوت تداخل ایجاد نکند.
 */
export function isSameOrgPosition(
  posA: { department?: string; position?: string; roleId?: string },
  posB: { department?: string; position?: string; roleId?: string },
  customDepartments?: OrganizationDepartmentDefinition[]
): boolean {
  const depts = (customDepartments && customDepartments.length > 0) ? customDepartments : _activeDepartments;
  const roleA = resolveOrganizationRole(posA.roleId || posA.position, posA.department, depts);
  const roleB = resolveOrganizationRole(posB.roleId || posB.position, posB.department, depts);
  const idA = (posA.roleId && posA.roleId !== "custom" ? posA.roleId : roleA?.id) || "";
  const idB = (posB.roleId && posB.roleId !== "custom" ? posB.roleId : roleB?.id) || "";

  if (idA && idB && idA === idB) {
    if (GLOBAL_SINGLETON_ROLE_IDS.has(idA)) return true;
    const deptAId = resolveOrganizationDepartment(posA.department, depts).id;
    const deptBId = resolveOrganizationDepartment(posB.department, depts).id;
    return !posA.department || !posB.department || deptAId === deptBId;
  }

  const titleA = (posA.position || "").trim().toLowerCase();
  const titleB = (posB.position || "").trim().toLowerCase();
  if (!titleA || !titleB || titleA !== titleB) return false;

  const deptAId = resolveOrganizationDepartment(posA.department, depts).id;
  const deptBId = resolveOrganizationDepartment(posB.department, depts).id;
  return !posA.department || !posB.department || deptAId === deptBId;
}

/**
 * یافتن سمت بالادستی در سلسله‌مراتب سازمانی (برای جایگزینی خودکار در صورت نبود مدیر منتصب)
 */
export function getUpstreamRole(
  role: OrganizationRoleDefinition,
  customDepartments?: OrganizationDepartmentDefinition[]
): OrganizationRoleDefinition | undefined {
  const depts =
    customDepartments && customDepartments.length > 0
      ? customDepartments
      : _activeDepartments;
  const allRoles = depts.flatMap((d) => d.roles || []);

  // 1. Explicit parentRoleId in catalog
  if (role.parentRoleId) {
    const explicitParent = allRoles.find(
      (r) => r.id === role.parentRoleId && r.id !== role.id
    );
    if (explicitParent) return explicitParent;
  }

  // 2. Top-level governance / CEO roles have no upstream
  if (
    role.departmentId === "shareholders" ||
    role.departmentId === "executive_board" ||
    role.id === "ceo"
  ) {
    return undefined;
  }

  // 3. Department-level fallback when parentRoleId is omitted
  const dept = depts.find((d) => d.id === role.departmentId);
  if (dept && role.level !== "management" && role.level !== "executive") {
    const deptRoles = dept.roles || [];
    if (role.level !== "supervisor") {
      const supervisors = deptRoles.filter(
        (r) => r.level === "supervisor" && r.id !== role.id
      );
      if (supervisors.length === 1) return supervisors[0];
    }
    const deptManager = deptRoles.find(
      (r) => r.level === "management" && r.id !== role.id
    );
    if (deptManager) return deptManager;
  }

  // 4. Department managers escalate to Executive Deputy (COO), and deputies escalate to CEO
  if (role.departmentId !== "deputies") {
    const coo = allRoles.find((r) => r.id === "executive_deputy");
    if (coo && coo.id !== role.id) return coo;
  }

  const ceo = allRoles.find((r) => r.id === "ceo");
  return ceo && ceo.id !== role.id ? ceo : undefined;
}

/**
 * همگام‌سازی خودکار ساختار دپارتمان‌ها و نقش‌ها با سمت‌های ثبت‌شده در جدول کاربران (Single Source of Truth)
 */
export function mergeDepartmentsWithUserPositions(
  departments: OrganizationDepartmentDefinition[],
  users: Array<{
    department?: string;
    jobTitle?: string;
    jobPosition?: string;
    orgPositionId?: string;
    accountStatus?: string;
    employmentStatus?: string;
    extraPositions?: Array<{ department?: string; position?: string; roleId?: string }>;
  }>
): OrganizationDepartmentDefinition[] {
  if (!Array.isArray(departments) || departments.length === 0) return departments;
  if (!Array.isArray(users) || users.length === 0) return departments;

  const normText = (s?: string) =>
    (s || "")
      .trim()
      .toLowerCase()
      .replace(/[ي]/g, "ی")
      .replace(/[ك]/g, "ک")
      .replace(/[\u200c\s]+/g, " ");

  const SYNONYM_TO_ROLE_ID: Array<{ match: (nt: string, deptId: string) => boolean; targetRoleId: string }> = [
    {
      match: (nt, deptId) =>
        deptId === "shareholders" ||
        nt.includes("مجمع عمومی سهامداران") ||
        nt.includes("مجمع سهامداران") ||
        nt === "سهامدار" ||
        nt === "سهامدار عمده",
      targetRoleId: "major_shareholder",
    },
    {
      match: (nt) => nt.includes("نایب رئیس هیئت"),
      targetRoleId: "vice_chairman",
    },
    {
      match: (nt) => nt.includes("رئیس هیئت"),
      targetRoleId: "chairman",
    },
    {
      match: (nt) => nt.includes("عضو هیئت"),
      targetRoleId: "board_member",
    },
    {
      match: (nt) => nt === "مدیر عامل" || nt === "مدیرعامل" || nt === "ceo",
      targetRoleId: "ceo",
    },
    {
      match: (nt) => nt.includes("مدیر کنترل پروژه"),
      targetRoleId: "project_manager",
    },
    {
      match: (nt) => nt.includes("سرپرست امور مالی و اداری") || nt.includes("سرپرست اداری و مالی"),
      targetRoleId: "finance_sup",
    },
  ];

  const cloned: OrganizationDepartmentDefinition[] = departments.map((d) => ({
    ...d,
    roles: [...(d.roles || [])],
  }));

  for (const u of users) {
    if (u.accountStatus === "inactive" || u.employmentStatus === "قطع همکاری") continue;
    const entries: Array<{ dept: string; title: string; roleId?: string }> = [];
    const primaryTitle = (u.jobTitle || u.jobPosition || "").trim();
    if (primaryTitle) {
      entries.push({
        dept: (u.department || "").trim(),
        title: primaryTitle,
        roleId: u.orgPositionId?.trim() || undefined,
      });
    }
    if (Array.isArray(u.extraPositions)) {
      for (const ep of u.extraPositions) {
        if (ep?.position?.trim()) {
          entries.push({
            dept: (ep.department || u.department || "").trim(),
            title: ep.position.trim(),
            roleId: ep.roleId?.trim() || undefined,
          });
        }
      }
    }

    for (const entry of entries) {
      const nt = normText(entry.title);
      if (!nt) continue;
      const targetDept = entry.dept
        ? resolveOrganizationDepartment(entry.dept, cloned)
        : cloned[0];
      if (!targetDept) continue;

      // Governance cards (Shareholders & Board) consolidate roles into existing statutory seats
      if (targetDept.id === "shareholders" || targetDept.id === "executive_board") {
        continue;
      }

      const aliasHit = SYNONYM_TO_ROLE_ID.find((s) => s.match(nt, targetDept.id));
      if (
        aliasHit &&
        cloned.some((d) => d.roles.some((r) => r.id === aliasHit.targetRoleId))
      ) {
        continue;
      }

      const existing = targetDept.roles.find(
        (r) =>
          (entry.roleId && r.id === entry.roleId) ||
          normText(r.titleFa) === nt ||
          normText(r.titleEn) === nt
      );
      if (existing) continue;

      const matchedByGlobal = cloned
        .flatMap((d) => d.roles)
        .find((r) => entry.roleId && r.id === entry.roleId);
      if (matchedByGlobal) continue;

      const inferredLevel: OrgRoleLevel =
        nt.includes("مدیر") || nt.includes("manager")
          ? "management"
          : nt.includes("سرپرست") || nt.includes("supervisor")
          ? "supervisor"
          : "specialist";
      const safeId = `user_role_${targetDept.id}_${nt.replace(/[^a-z0-9\u0600-\u06ff]+/gi, "_")}`;
      if (targetDept.roles.some((r) => r.id === safeId)) continue;

      targetDept.roles.push({
        id: entry.roleId || safeId,
        departmentId: targetDept.id,
        titleFa: entry.title,
        titleEn: entry.title,
        level: inferredLevel,
        isManagerial: inferredLevel === "management" || inferredLevel === "supervisor",
      });
    }
  }

  return cloned;
}

export interface OrgUserMinimal {
  id: string;
  name?: string;
  fullNameFa?: string;
  fullName?: string;
  department?: string;
  jobTitle?: string;
  jobPosition?: string;
  orgPositionId?: string;
  extraPositions?: Array<{ department?: string; position?: string; roleId?: string }>;
  status?: string;
  accountStatus?: string;
  employmentStatus?: string;
}

function buildDeptRoleParentLookup(
  roles: OrganizationRoleDefinition[]
): Map<string, string | undefined> {
  const map = new Map<string, string | undefined>();
  const roleIds = new Set(roles.map((r) => r.id));
  const hasExplicit = roles.some((r) => r.parentRoleId && roleIds.has(r.parentRoleId));

  if (hasExplicit) {
    for (const r of roles) {
      map.set(
        r.id,
        r.parentRoleId && roleIds.has(r.parentRoleId) ? r.parentRoleId : undefined
      );
    }
    return map;
  }

  const topMgr = roles.find(
    (r) => r.level === "management" || r.level === "executive"
  );
  const supervisors = roles.filter((r) => r.level === "supervisor");
  for (const r of roles) {
    if (r.id === topMgr?.id) {
      map.set(r.id, undefined);
    } else if (r.level === "supervisor" && topMgr) {
      map.set(r.id, topMgr.id);
    } else if (
      supervisors.length === 1 &&
      r.level !== "management" &&
      r.level !== "executive"
    ) {
      map.set(r.id, supervisors[0].id);
    } else if (topMgr && r.level !== "management" && r.level !== "executive") {
      map.set(r.id, topMgr.id);
    } else {
      map.set(r.id, undefined);
    }
  }
  return map;
}

function isUserActiveForManagerTree(u: OrgUserMinimal): boolean {
  return (
    u.status !== "inactive" &&
    u.accountStatus !== "inactive" &&
    u.employmentStatus !== "قطع همکاری"
  );
}

function resolveUserRoleInDept(
  u: OrgUserMinimal,
  dept: OrganizationDepartmentDefinition,
  departments: OrganizationDepartmentDefinition[]
): OrganizationRoleDefinition | undefined {
  const userDeptId = resolveOrganizationDepartment(u.department || "", departments).id;
  if (userDeptId === dept.id) {
    const posTitle = (u.jobTitle || u.jobPosition || "").trim();
    const resolved = resolveOrganizationRole(
      u.orgPositionId || posTitle,
      dept.nameFa,
      departments
    );
    if (resolved && resolved.departmentId === dept.id) {
      return resolved;
    }
  }
  for (const ep of u.extraPositions || []) {
    const epDeptId = resolveOrganizationDepartment(ep.department || "", departments).id;
    if (epDeptId === dept.id && (ep.roleId || ep.position)) {
      const resolved = resolveOrganizationRole(
        ep.roleId || ep.position,
        dept.nameFa,
        departments
      );
      if (resolved && resolved.departmentId === dept.id) {
        return resolved;
      }
    }
  }
  return undefined;
}

/**
 * Resolves the true nearest active direct manager (or upstream role title if vacant)
 * by walking up the role's `parentRoleId` chain inside its department hierarchy.
 */
export function resolveUpstreamDirectManager<T extends OrgUserMinimal>(
  role: OrganizationRoleDefinition | undefined,
  dept: OrganizationDepartmentDefinition,
  users: T[],
  departments: OrganizationDepartmentDefinition[],
  excludeUserId?: string
): { holderUser?: T; role?: OrganizationRoleDefinition; label: string } {
  const activeUsers = users.filter(isUserActiveForManagerTree);
  const roles = dept.roles || [];
  const roleById = new Map(roles.map((r) => [r.id, r]));
  const parentLookup = buildDeptRoleParentLookup(roles);

  const findHolder = (targetRoleId: string): T | undefined => {
    for (const u of activeUsers) {
      if (excludeUserId && u.id === excludeUserId) continue;
      const uRole = resolveUserRoleInDept(u, dept, departments);
      if (uRole?.id === targetRoleId) {
        return u;
      }
    }
    return undefined;
  };

  if (role) {
    const immediateParentId = parentLookup.get(role.id);
    const immediateParentRole = immediateParentId
      ? roleById.get(immediateParentId)
      : undefined;

    let currId = immediateParentId;
    const visited = new Set<string>([role.id]);
    let steps = 0;

    while (currId && !visited.has(currId) && steps < 12) {
      visited.add(currId);
      const currRole = roleById.get(currId);
      if (!currRole) break;
      const holder = findHolder(currRole.id);
      if (holder) {
        return {
          holderUser: holder,
          role: currRole,
          label: (holder.fullNameFa || holder.name || currRole.titleFa).trim(),
        };
      }
      currId = parentLookup.get(currId);
      steps++;
    }

    if (immediateParentRole) {
      return {
        role: immediateParentRole,
        label: immediateParentRole.titleFa,
      };
    }
  }

  // Root-level department manager reports to CEO (unless executive governance)
  if (dept.id === "shareholders" || dept.id === "executive_board") {
    return { label: "هیئت مدیره" };
  }
  const ceoDept = departments.find((d) => d.id === "ceo_office");
  if (ceoDept && dept.id !== "ceo_office") {
    const ceoHolder = activeUsers.find((u) => {
      if (excludeUserId && u.id === excludeUserId) return false;
      const r = resolveUserRoleInDept(u, ceoDept, departments);
      return r?.id === "ceo";
    });
    if (ceoHolder) {
      return {
        holderUser: ceoHolder,
        label: (ceoHolder.fullNameFa || ceoHolder.name || "مدیر عامل").trim(),
      };
    }
  }
  return { label: "مدیر عامل" };
}

/**
 * Computes ONLY true subtree subordinates whose immediate occupied upstream boundary
 * leads directly to `targetRole` (never overwrites sibling branches or teams that
 * already report to an occupied intermediate supervisor/manager).
 */
export function getCascadeSubordinateUsers<T extends OrgUserMinimal>(
  targetRole: OrganizationRoleDefinition | undefined,
  dept: OrganizationDepartmentDefinition,
  users: T[],
  departments: OrganizationDepartmentDefinition[],
  excludeUserId?: string
): T[] {
  if (!targetRole) return [];
  const roles = dept.roles || [];
  const parentLookup = buildDeptRoleParentLookup(roles);
  const childrenByRoleId = new Map<string, OrganizationRoleDefinition[]>();

  for (const r of roles) {
    const pId = parentLookup.get(r.id);
    if (!pId || pId === r.id) continue;
    const list = childrenByRoleId.get(pId) || [];
    list.push(r);
    childrenByRoleId.set(pId, list);
  }

  const activeUsers = users.filter(isUserActiveForManagerTree);
  const holdersByRoleId = new Map<string, T[]>();
  for (const u of activeUsers) {
    if (excludeUserId && u.id === excludeUserId) continue;
    const uRole = resolveUserRoleInDept(u, dept, departments);
    if (!uRole) continue;
    const list = holdersByRoleId.get(uRole.id) || [];
    list.push(u);
    holdersByRoleId.set(uRole.id, list);
  }

  const result: T[] = [];
  const seenUserIds = new Set<string>();
  const visitedRoles = new Set<string>([targetRole.id]);
  const queue: OrganizationRoleDefinition[] = [
    ...(childrenByRoleId.get(targetRole.id) || []),
  ];

  while (queue.length > 0) {
    const childRole = queue.shift()!;
    if (visitedRoles.has(childRole.id)) continue;
    visitedRoles.add(childRole.id);

    const holders = holdersByRoleId.get(childRole.id) || [];
    for (const h of holders) {
      if (!seenUserIds.has(h.id)) {
        seenUserIds.add(h.id);
        result.push(h);
      }
    }

    // If this child role is occupied by an active manager, subordinates beneath it
    // report to THIS manager directly rather than skipping upward to targetRole.
    const isOccupiedManager =
      holders.length > 0 && !isMultiHolderOrgRole(childRole, childRole.titleFa);
    if (!isOccupiedManager) {
      const grandChildren = childrenByRoleId.get(childRole.id) || [];
      for (const gc of grandChildren) {
        queue.push(gc);
      }
    }
  }

  return result;
}
