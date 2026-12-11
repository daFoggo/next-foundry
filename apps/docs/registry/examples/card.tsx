import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"

export default function CardExample() {
  return (
    <Card className="w-full max-w-sm">
      <CardHeader>
        <CardTitle>Invoice INV-001</CardTitle>
        <CardDescription>Due on the first of next month.</CardDescription>
      </CardHeader>
      <CardContent>
        <p className="text-sm">Total: 1,200.00</p>
      </CardContent>
    </Card>
  )
}
