"use client";

import { useLocale } from "next-intl";
import { ForgotPasswordForm, AuthRobotMascot } from "@core/auth-core";
import { Logo } from "@/components/brand/logo";
import { Link } from "@/i18n/navigation";
import { api } from "@/services";

export default function ForgotPasswordPage() {
  const locale = useLocale();
  const isFa = locale === "fa";

  return (
    <ForgotPasswordForm
      onForgotPassword={(email) => api.auth.forgotPassword(email)}
      Logo={Logo}
      Link={Link}
      welcomeIllustration={({ isSuccess }) => (
        <AuthRobotMascot
          variant="forgot"
          isFa={isFa}
          message={
            isSuccess
              ? isFa
                ? "فرستادمش! اینباکست رو چک کن!"
                : "Sent it! Check your inbox!"
              : isFa
              ? "رمزت پریده؟ الان پیداش می‌کنیم!"
              : "Password vanished? Let's rescue it!"
          }
        />
      )}
    />
  );
}
