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

  async getProfile(): Promise<UserProfile> {
    const res = await this.http.get<any>("/users/me/profile");
    const data = res?.profile ?? res?.data ?? res;
    if (data && typeof data === "object" && data.personal) {
      if (typeof window !== "undefined") {
        try {
          localStorage.setItem("esp_user_profile", JSON.stringify(data));
        } catch {}
      }
      return data;
    }
    if (typeof window !== "undefined") {
      const cached = localStorage.getItem("esp_user_profile");
      const rawAuth = localStorage.getItem("esp_auth_user") || localStorage.getItem("esp-auth-user");
      if (cached && rawAuth) {
        try {
          const parsedCached = JSON.parse(cached);
          const authUser = JSON.parse(rawAuth);
          const sameUser =
            (parsedCached?.userId && authUser?.id && parsedCached.userId === authUser.id) ||
            (parsedCached?.personal?.email && authUser?.email && parsedCached.personal.email.toLowerCase() === authUser.email.toLowerCase());
          if (sameUser) {
            return parsedCached;
          }
        } catch {}
      }
    }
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
