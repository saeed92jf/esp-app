export type MaritalStatus = "single" | "married";

export interface PersonalInfo {
  firstName: string;
  lastName: string;
  firstNameFa?: string;
  lastNameFa?: string;
  fullName?: string;
  fullNameFa?: string;
  avatar?: string;
  avatarUrl?: string;
  avatarColor?: string;
  avatarBgColor?: string;
  avatarMode?: 'photo' | 'initials';
  primaryColor?: string;
  nationalId: string;
  phone: string;
  email: string;
  address?: string;
  birthDate: string;
  phoneVerified?: boolean;
  emailVerified?: boolean;
  maritalStatus?: MaritalStatus;
  childrenCount?: number;
  fatherName?: string;
  fatherNameFa?: string;
  fatherNameEn?: string;
  birthPlace?: string;
  birthPlaceFa?: string;
  birthPlaceEn?: string;
  gender?: 'male' | 'female' | 'other' | string;
  militaryStatus?: string;
}

export type WorkLocation = "office" | "factory" | "remote" | "hybrid";
export type ContractType = "full_time" | "part_time" | "hourly" | "contractual" | "internship";

export interface SubordinateItem {
  id: string;
  employeeId?: string;
  name: string;
  nameFa?: string;
  nameEn?: string;
  jobTitle?: string;
  department?: string;
  avatar?: string;
  avatarUrl?: string;
  avatarColor?: string;
  email?: string;
  status?: 'online' | 'offline';
}

export interface OrganizationalInfo {
  department: string;
  role: string;
  employeeId: string;
  joinDate: string;
  manager: string;
  managerId?: string;
  extensionNumber?: string;
  workLocation?: WorkLocation | string;
  contractType?: ContractType | string;
  subordinates?: (string | SubordinateItem)[];
  subordinatesCount?: number;
  jobTitleFa?: string;
  jobTitleEn?: string;
  position?: string;
  positionFa?: string;
  subUnit?: string;
  subUnitFa?: string;
  floorAndUnit?: string;
  floor?: string;
  unit?: string;
  unitFa?: string;
  duties?: string[];
  primaryDuty1?: string;
  primaryDuty2?: string;
  activities?: string[];
}


export interface Skill {
  id: string;
  name: string;
  level: number; // 1-5
  tags?: string[];
  category?: string;
}

export type ProjectType = 'esp' | 'personal';

export interface ProjectItem {
  id: string;
  title: string;
  type: ProjectType; // 'esp' | 'personal'
  role?: string;
  client?: string;
  company?: string;
  startDate?: string;
  endDate?: string;
  isOngoing?: boolean;
  description?: string;
  tags?: string[];
  link?: string;
}

export type ExperienceType = 'esp' | 'personal';

export interface ExperienceItem {
  id: string;
  title: string;
  type: ExperienceType; // 'esp' | 'personal'
  company: string;
  department?: string;
  location?: string;
  employmentType?: string;
  startDate?: string;
  endDate?: string;
  isCurrent?: boolean;
  description?: string;
  achievements?: string[];
}

export type SupplementaryInsurancePlan = "golden" | "silver" | "special" | "none";

export interface DependentInfo {
  id: string;
  fullName: string;
  relationship: string;
  nationalId: string;
  birthDate?: string;
}

export interface InsuranceHistoryRecord {
  id: string;
  year?: string;
  months?: number;
  startDate?: string;
  endDate?: string;
  provider?: string;
  plan?: SupplementaryInsurancePlan | string;
  note?: string;
}

export interface InsuranceInfo {
  insuranceCode: string;
  provider: string; // "تامین اجتماعی" (Social Security)
  corporateProvider?: string;
  validUntil: string;
  type: string;
  supplementaryPlan?: SupplementaryInsurancePlan;
  supplementaryProvider?: string; // "SOS" (کمک‌رسان ایران)
  insuranceHistory?: InsuranceHistoryRecord[];
  dependentsCount?: number;
  dependents?: DependentInfo[];
  shebaNumber?: string;
  bankAccountNumber?: string;
  accountNumber?: string;
  bankName?: string;
}

export interface EducationRecord {
  id?: string;
  degree: string;
  fieldOfStudy: string;
  university: string;
  graduationYear: string;
}

export interface EducationInfo {
  degree: string;
  fieldOfStudy: string;
  university: string;
  graduationYear: string;
  records?: EducationRecord[];
}

export type DocumentCategory =
  | 'national_card_front'
  | 'national_card_back'
  | 'birth_certificate'
  | 'university_degree'
  | 'other';

export interface UserUploadedDocument {
  id: string;
  category: DocumentCategory;
  title: string;
  fileName: string;
  fileSize: number | string;
  fileType: string;
  fileData?: string; // Data URL for preview
  fileUrl?: string;
  uploadedAt: string;
  verified?: boolean;
}

export interface UserProfile {
  id?: string;
  userId?: string;
  personal: PersonalInfo;
  organizational: OrganizationalInfo;
  skills: Skill[];
  projects?: ProjectItem[];
  experiences?: ExperienceItem[];
  insurance: InsuranceInfo;
  education: EducationInfo;
  documents?: UserUploadedDocument[];
  profileEditCount?: number;
  maxProfileEdits?: number;
  remainingProfileEdits?: number;
  hasPendingEditRequest?: boolean;
  pendingEditRequestId?: string;
  pendingEditRequestedAt?: string;
  pendingChangedFields?: string[];
  pendingFieldValues?: Record<string, any>;
  pendingEditRequests?: Array<{
    id: string;
    requestedAt?: string;
    changedFields: string[];
    previousValues?: Record<string, any>;
    values?: Record<string, any>;
  }>;
}
