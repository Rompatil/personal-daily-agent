"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import {
  MessageSquare,
  BookOpen,
  CheckSquare,
  FolderKanban,
  Bell,
} from "lucide-react";

const navItems = [
  { href: "/chat",      icon: MessageSquare, label: "Chat" },
  { href: "/notes",     icon: BookOpen,      label: "Notes" },
  { href: "/todos",     icon: CheckSquare,   label: "To-Do" },
  { href: "/projects",  icon: FolderKanban,  label: "Projects" },
  { href: "/reminders", icon: Bell,          label: "Reminders" },
];

export function MobileNav() {
  const pathname = usePathname();

  return (
    <nav className="md:hidden fixed bottom-0 left-0 right-0 border-t border-border bg-card/95 backdrop-blur-sm z-50">
      <div className="flex items-center justify-around py-2">
        {navItems.map(({ href, icon: Icon, label }) => {
          const active = pathname === href || pathname.startsWith(href + "/");
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                "flex flex-col items-center gap-1 px-3 py-1.5 rounded-lg transition-colors",
                active ? "text-primary" : "text-muted-foreground"
              )}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[10px] font-medium">{label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
