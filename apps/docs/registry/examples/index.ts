import type { ComponentType } from "react"

import Avatar from "./avatar"
import Badge from "./badge"
import Button from "./button"
import Card from "./card"
import DropdownMenu from "./dropdown-menu"
import Input from "./input"
import Label from "./label"
import Separator from "./separator"
import Skeleton from "./skeleton"
import Table from "./table"

// One example per component of packages/ui. The key is the registry item name.
export const examples = {
  avatar: Avatar,
  badge: Badge,
  button: Button,
  card: Card,
  "dropdown-menu": DropdownMenu,
  input: Input,
  label: Label,
  separator: Separator,
  skeleton: Skeleton,
  table: Table,
} satisfies Record<string, ComponentType>

export type ExampleName = keyof typeof examples
