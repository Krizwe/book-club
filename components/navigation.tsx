"use client";

import Link from "next/link";
import { BarChart3, BookOpen, Home, Library, Plus, Users } from "lucide-react";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { AddReadModal } from "./add-read-modal";

const links = [
  { href: "/", label: "Главная", icon: Home }, { href: "/catalog", label: "Каталог", icon: Library },
  { href: "/members", label: "Участники", icon: Users }, { href: "/stats", label: "Статистика", icon: BarChart3 },
];

export function Navigation() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  return <>
    <header className="site-header"><div className="nav-wrap"><Link className="brand" href="/"><span><BookOpen size={21} /></span>Книжная полка</Link><nav className="desktop-nav" aria-label="Главная навигация">{links.map(({ href, label }) => <Link key={href} className={pathname === href ? "active" : ""} href={href}>{label}</Link>)}</nav><Link href="/account" className="text-link">Моя полка</Link><button className="button button-small" onClick={() => setOpen(true)}><Plus size={17} /> Добавить книгу</button></div></header>
    <nav className="mobile-nav" aria-label="Мобильная навигация">{links.map(({ href, label, icon: Icon }) => <Link key={href} className={pathname === href ? "active" : ""} href={href}><Icon size={20}/><span>{label}</span></Link>)}</nav>
    <button className="mobile-add" aria-label="Добавить книгу" onClick={() => setOpen(true)}><Plus /></button>
    <AddReadModal open={open} onClose={() => setOpen(false)} />
  </>;
}
