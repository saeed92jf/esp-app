import { UserProfile } from "../types/profile";
import { HttpClient } from "@/services/core/http";

export interface AvatarPreferencePayload {
  avatar: string | null;
  avatarUrl?: string | null;
  avatarMode: "photo" | "initials";
  avatarColor?: string;
}

export interface ProfileService {
  getProfile(): Promise<UserProfile>;
  updateProfile(profile: UserProfile): Promise<void>;
  submitProfile(profile: UserProfile): Promise<void>;
  saveAvatarPreference(payload: AvatarPreferencePayload): Promise<void>;
}

export class RealProfileService implements ProfileService {
  constructor(private http: HttpClient = new HttpClient("/api/real")) {}

  private sanitizeProfileShape(raw: any): UserProfile {
    const base = raw && typeof raw === "object" ? raw : {};
    const eduRaw = base.education;
    const eduObj =
      eduRaw && typeof eduRaw === "object" && !Array.isArray(eduRaw)
        ? eduRaw
        : { degree: typeof eduRaw === "string" ? eduRaw : "", fieldOfStudy: "", university: "", graduationYear: "", records: [] };
    const insRaw = base.insurance && typeof base.insurance === "object" ? base.insurance : {};
    return {
      ...base,
      personal: base.personal && typeof base.personal === "object" ? base.personal : ({} as any),
      organizational: base.organizational && typeof base.organizational === "object" ? base.organizational : ({} as any),
      insurance: {
        ...insRaw,
        insuranceHistory: Array.isArray(insRaw.insuranceHistory) ? insRaw.insuranceHistory : [],
      } as any,
      education: eduObj,
      skills: Array.isArray(base.skills) ? base.skills : [],
      projects: Array.isArray(base.projects) ? base.projects : [],
      experiences: Array.isArray(base.experiences) ? base.experiences : [],
      documents: Array.isArray(base.documents) ? base.documents : [],
    } as UserProfile;
  }

  private readCachedProfile(): UserProfile | null {
    if (typeof window === "undefined") return null;
    const cached = localStorage.getItem("esp_user_profile");
    const rawAuth = localStorage.getItem("esp_auth_user") || localStorage.getItem("esp-auth-user");
    if (!cached || !rawAuth) return null;
    try {
      const parsedCached = JSON.parse(cached);
      const authUser = JSON.parse(rawAuth);
      const sameUser =
        (parsedCached?.userId && authUser?.id && parsedCached.userId === authUser.id) ||
        (parsedCached?.personal?.email &&
          authUser?.email &&
          parsedCached.personal.email.toLowerCase() === authUser.email.toLowerCase());
      return sameUser ? this.sanitizeProfileShape(parsedCached) : null;
    } catch {
      return null;
    }
  }

  async getProfile(): Promise<UserProfile> {
    try {
      const res = await this.http.get<any>("/users/me/profile");
      const data = res?.profile ?? res?.data ?? res;
      if (data && typeof data === "object" && data.personal) {
        const clean = this.sanitizeProfileShape(data);
        if (typeof window !== "undefined") {
          try {
            localStorage.setItem("esp_user_profile", JSON.stringify(clean));
          } catch {}
        }
        return clean;
      }
    } catch (err) {
      const cached = this.readCachedProfile();
      if (cached) return cached;
      throw err;
    }
    const cached = this.readCachedProfile();
    if (cached) return cached;
    throw new Error("Unable to fetch user profile");
  }

  async saveAvatarPreference(payload: AvatarPreferencePayload): Promise<void> {
    const visualPersonal = {
      avatar: payload.avatar,
      avatarUrl: payload.avatar ?? null,
      avatarMode: payload.avatarMode,
      ...(payload.avatarColor ? { avatarColor: payload.avatarColor } : {}),
    };

    await this.http.patch<void>("/users/me/profile", {
      personal: visualPersonal,
    });

    await this.http.patch<void>("/users/me", {
      avatar: payload.avatar,
      avatarMode: payload.avatarMode,
      ...(payload.avatarColor ? { avatarColor: payload.avatarColor } : {}),
    });

    if (typeof window !== "undefined") {
      try {
        const cached = localStorage.getItem("esp_user_profile");
        if (cached) {
          const parsed = JSON.parse(cached);
          if (parsed?.personal) {
            parsed.personal.avatar = payload.avatar;
            parsed.personal.avatarUrl = payload.avatar;
            parsed.personal.avatarMode = payload.avatarMode;
            if (payload.avatarColor) {
              parsed.personal.avatarColor = payload.avatarColor;
            }
            localStorage.setItem("esp_user_profile", JSON.stringify(parsed));
          }
        }
      } catch {}
    }
  }

  async updateProfile(profile: UserProfile): Promise<void> {
    // Send profile batch update to /users/me/profile (organizational fields remain read-only on server)
    await this.http.patch<void>("/users/me/profile", {
      personal: profile.personal,
      skills: profile.skills,
      projects: profile.projects,
      experiences: profile.experiences,
      insurance: profile.insurance,
      education: profile.education,
      documents: profile.documents,
    });

    if (profile.personal?.firstNameFa || profile.personal?.lastNameFa || profile.personal?.avatarColor || profile.personal?.avatar !== undefined) {
      await this.http.patch<void>("/users/me", {
        fullNameFa: `${profile.personal.firstNameFa || ""} ${profile.personal.lastNameFa || ""}`.trim() || undefined,
        fullName: `${profile.personal.firstName || ""} ${profile.personal.lastName || ""}`.trim() || undefined,
        avatarColor: profile.personal.avatarColor,
        avatar: profile.personal.avatar,
        avatarMode: (profile.personal as any).avatarMode,
      }).catch(() => {});
    }

    if (typeof window !== "undefined") {
      try {
        localStorage.setItem("esp_user_profile", JSON.stringify(profile));
      } catch {}
    }
  }

  async submitProfile(profile: UserProfile): Promise<void> {
    await this.updateProfile(profile);
    await this.http.post<void>("/users/me/submit", {});
  }
}

export const realProfileService = new RealProfileService();

export const profileService: ProfileService = realProfileService;
