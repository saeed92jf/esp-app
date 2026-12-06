"use client";

import { Suspense } from "react";
import { useLocale } from "next-intl";
import { ResetPasswordForm, AuthRobotMascot } from "@core/auth-core";
import { Logo } from "@/components/brand/logo";
import { Link } from "@/i18n/navigation";
import { api } from "@/services";

export default function ResetPasswordPage() {
  const locale = useLocale();
  const isFa = locale === "fa";

  return (
    <Suspense fallback={null}>
      <ResetPasswordForm
        onResetPassword={(data) => api.auth.resetPassword(data)}
        Logo={Logo}
        Link={Link}
        welcomeIllustration={({ isSuccess }) => (
          <AuthRobotMascot
            variant="reset"
            isFa={isFa}
            message={
              isSuccess
                ? isFa
                  ? "عالی شد! قفلش محکم‌تر از همیشه‌ست!"
                  : "Locked & loaded! You're all set!"
                : isFa
                ? "یه رمز محکم بذار یادت نره!"
                : "Pick a rock-solid password!"
            }
          />
        )}
      />
    </Suspense>
  );
}
