"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Package, Users } from "lucide-react";

export default function BottomNav() {
  const pathname = usePathname();

  const navItems = [
    { name: "Beranda", href: "/", icon: Home },
    { name: "Barang", href: "/barang", icon: Package },
    { name: "Hutang", href: "/hutang", icon: Users },
  ];

  return (
    <div className="fixed bottom-0 w-full max-w-md mx-auto bg-white border-t border-slate-200 pb-safe">
      <div className="flex justify-around items-center h-16">
        {navItems.map((item) => {
          const isActive = pathname === item.href;
          const Icon = item.icon;

          return (
            <Link
              key={item.name}
              href={item.href}
              className={`flex flex-col items-center justify-center w-full h-full space-y-1 ${
                isActive
                  ? "text-blue-600"
                  : "text-slate-500 hover:text-slate-900"
              }`}
            >
              <Icon
                size={24}
                className={isActive ? "stroke-[2.5px]" : "stroke-2"}
              />
              <span className="text-[10px] font-medium">{item.name}</span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
