import { LocaleSwitch } from "@/components/layout/locale-switch"

export default function AuthLayout({ children }: LayoutProps<"/[locale]">) {
  return (
    <div className="flex min-h-svh flex-col p-4">
      <header className="flex justify-end">
        <LocaleSwitch />
      </header>
      <main className="flex flex-1 items-center justify-center">
        {children}
      </main>
    </div>
  )
}
