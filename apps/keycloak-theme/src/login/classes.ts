import type { ClassKey } from "keycloakify/login"

import { buttonVariants } from "@workspace/ui/components/button"

/**
 * Tailwind for the pages keycloakify renders itself (error, info, update password, OTP...), so they match the custom
 * pages without ejecting each one. Patternfly is off (doUseDefaultCss=false).
 */
export const inputClass =
  "h-9 w-full min-w-0 rounded-lg border border-input bg-transparent px-2.5 text-sm text-foreground outline-none transition-colors placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20"

export const classes = {
  kcFormClass: "flex flex-col gap-4",
  kcFormGroupClass: "flex flex-col gap-1.5",
  kcLabelWrapperClass: "",
  kcLabelClass: "text-sm font-medium",
  kcInputWrapperClass: "",
  kcInputClass: inputClass,
  kcTextareaClass: inputClass,
  kcInputGroup: "flex items-center gap-2",
  // Keycloakify sets aria-label (showPassword/hidePassword) on this button; styles.css draws the eye icon.
  kcFormPasswordVisibilityButtonClass: buttonVariants({
    variant: "outline",
    size: "icon-lg",
  }),
  kcFormPasswordVisibilityIconShow: "kc-eye",
  kcFormPasswordVisibilityIconHide: "kc-eye-off",
  kcInputErrorMessageClass: "text-sm text-destructive",
  kcInputHelperTextBeforeClass: "text-xs text-muted-foreground",
  kcInputHelperTextAfterClass: "text-xs text-muted-foreground",
  kcFormOptionsClass: "text-sm",
  kcFormOptionsWrapperClass:
    "text-sm text-muted-foreground [&_a]:underline [&_a]:underline-offset-4 hover:[&_a]:text-foreground",
  kcFormSettingClass: "flex items-center justify-between gap-3",
  kcFormButtonsClass: "flex flex-col gap-3 pt-2",
  kcButtonClass: buttonVariants({ variant: "outline", size: "lg" }),
  kcButtonPrimaryClass:
    "bg-primary text-primary-foreground hover:bg-primary/80",
  kcButtonDefaultClass: "",
  kcButtonBlockClass: "w-full",
  kcButtonLargeClass: "",
  kcCheckboxInputClass: "mr-2 size-4 align-middle accent-primary",
  kcInputClassCheckbox: "flex items-center gap-2",
  kcInputClassCheckboxInput: "size-4 accent-primary",
  kcInputClassCheckboxLabel: "text-sm",
  kcInputClassRadio: "flex items-center gap-2",
  kcInputClassRadioInput: "size-4 accent-primary",
  kcInputClassRadioLabel: "text-sm",
  kcSrOnlyClass: "sr-only",
} satisfies { [key in ClassKey]?: string }
