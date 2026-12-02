export interface PersonnelItem {
  id: string;
  fullNameFa: string;
  fullNameEn: string;
  firstNameFa?: string;
  lastNameFa?: string;
  firstName?: string;
  lastName?: string;
  avatar?: string | null;
  avatarColor: string;
  role: string;
  isActive: boolean;
  accountStatus?: string;
  employmentStatus?: string;
  status?: string;
  personnelCode?: string | number | null;
  orgPositionId?: string | null;
  jobTitleFa?: string | null;
  jobTitleEn?: string | null;
  jobPosition?: string | null;
  jobPositionEn?: string | null;
  department?: string | null;
  manager?: string | null;
  email?: string | null;
  duties?: string | null;
  contact: {
    extension: string;
    mobile: string;
    workLocation: string;
    floor: string;
  };
  education: {
    degree?: string;
    fieldOfStudy?: string;
    university?: string;
  };
}

