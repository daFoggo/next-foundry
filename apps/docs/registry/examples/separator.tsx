import { Separator } from "@workspace/ui/components/separator"

export default function SeparatorExample() {
  return (
    <div className="flex w-full max-w-sm flex-col gap-3 text-sm">
      <p>Account</p>
      <Separator />
      <p>Billing</p>
    </div>
  )
}
