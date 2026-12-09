import {
  BookOpen,
  MoreHorizontal,
  Search,
  Wrench,
  Zap,
  type LucideIcon,
} from "lucide-react";

export const NAV_ITEMS: ReadonlyArray<{
  href: string;
  label: string;
  icon: LucideIcon;
}> = [
  { href: "/map", label: "Contents", icon: BookOpen },
  { href: "/search", label: "Search", icon: Search },
  { href: "/quick-ref", label: "Quick ref", icon: Zap },
  { href: "/service", label: "Service", icon: Wrench },
  { href: "/more", label: "More", icon: MoreHorizontal },
];
