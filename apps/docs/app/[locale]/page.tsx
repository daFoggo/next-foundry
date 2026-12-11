import Link from "next/link"

import { Button } from "@workspace/ui/components/button"
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"
import { ThemeToggle } from "@/components/theme-toggle"

const entries = [
  {
    title: "Components",
    url: "/docs/components",
    text: "The shadcn components of packages/ui with live previews and a one-line install.",
  },
  {
    title: "Cookbook",
    url: "/docs/cookbook",
    text: "Recipes: add a feature, add an auth provider, add a component, change the theme.",
  },
  {
    title: "Standards",
    url: "/standards",
    text: "The engineering standards in docs/, read in place from the repository.",
  },
]

export default function Home() {
  return (
    <main className="mx-auto flex min-h-svh max-w-3xl flex-col gap-8 px-4 py-16">
      <div className="flex items-start justify-between gap-4">
        <div className="flex flex-col gap-3">
          <h1 className="text-4xl font-semibold tracking-tight">
            next-foundry documentation
          </h1>
          <p className="text-lg text-muted-foreground">
            Components, recipes and the engineering standards of the
            next-foundry base.
          </p>
        </div>
        <ThemeToggle />
      </div>
      <div className="flex flex-col gap-4">
        {entries.map((entry) => (
          <Card key={entry.url} size="sm">
            <CardHeader>
              <CardTitle>{entry.title}</CardTitle>
              <CardDescription>{entry.text}</CardDescription>
            </CardHeader>
          </Card>
        ))}
      </div>
      <div>
        <Button render={<Link href="/docs/cookbook" />}>Get started</Button>
      </div>
    </main>
  )
}
