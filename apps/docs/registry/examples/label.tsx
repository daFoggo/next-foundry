import { Input } from "@workspace/ui/components/input"
import { Label } from "@workspace/ui/components/label"

export default function LabelExample() {
  return (
    <div className="flex w-full max-w-sm flex-col gap-2">
      <Label htmlFor="label-example-email">Email</Label>
      <Input id="label-example-email" type="email" />
    </div>
  )
}
