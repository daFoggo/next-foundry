import { i18nBuilder } from "keycloakify/login"

import type { ThemeName } from "../kc.gen"

/**
 * Keycloak's own messages (English built in), plus Vietnamese as the second-language example and the theme's own
 * wording. Translations stay inline: keycloakify reads them at build time so Keycloak's server-side messages use them too.
 */
// eslint-disable-next-line @typescript-eslint/no-unused-vars -- keycloakify's pattern: a value only read for its type
const { useI18n, ofTypeI18n } = i18nBuilder
  .withThemeName<ThemeName>()
  .withExtraLanguages({
    vi: { label: "Tiếng Việt", getMessages: () => import("./i18n.vi") },
  })
  .withCustomTranslations({
    en: {
      loginTitle: "Sign in",
      loginAccountTitle: "Sign in",
      loginAccountSubtitle: "Use your email and password.",
      registerTitle: "Create an account",
      registerSubtitle: "Enter your details to get started.",
      haveAccount: "Already have an account?",
      rememberedPassword: "Remembered your password?",
      passwordMinLength: "At least {0} characters",
      passwordDigits: "Numbers: at least {0}",
      passwordUpperCase: "Uppercase letters: at least {0}",
      passwordLowerCase: "Lowercase letters: at least {0}",
      passwordSpecialChars: "Special characters (e.g. !?@#$%): at least {0}",
      passwordNotEmail: "Not your email",
      sendResetLink: "Send reset link",
      backToLogin: "Back to sign in",
      emailInstruction:
        "Enter your account email and we'll send you a link to set a new password.",
      orContinueWith: "or",
      continueWith: "Continue with {0}",
      showPassword: "Show password",
      hidePassword: "Hide password",
      languageLabel: "Language",
    },
    vi: {
      loginTitle: "Đăng nhập",
      loginAccountTitle: "Đăng nhập",
      loginAccountSubtitle: "Dùng email và mật khẩu của bạn.",
      registerTitle: "Tạo tài khoản",
      registerSubtitle: "Nhập thông tin để bắt đầu.",
      haveAccount: "Đã có tài khoản?",
      rememberedPassword: "Nhớ ra mật khẩu?",
      passwordMinLength: "Tối thiểu {0} ký tự",
      passwordDigits: "Ít nhất {0} chữ số",
      passwordUpperCase: "Ít nhất {0} chữ hoa",
      passwordLowerCase: "Ít nhất {0} chữ thường",
      passwordSpecialChars: "Ít nhất {0} ký tự đặc biệt (vd. !?@#$%)",
      passwordNotEmail: "Không trùng email",
      sendResetLink: "Gửi liên kết đặt lại",
      backToLogin: "Quay lại đăng nhập",
      emailInstruction:
        "Nhập email tài khoản, chúng tôi sẽ gửi liên kết để đặt mật khẩu mới.",
      orContinueWith: "hoặc",
      continueWith: "Tiếp tục với {0}",
      showPassword: "Hiện mật khẩu",
      hidePassword: "Ẩn mật khẩu",
      languageLabel: "Ngôn ngữ",
    },
  })
  .build()

type I18n = typeof ofTypeI18n

export { useI18n, type I18n }
