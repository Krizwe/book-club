import type { Metadata } from "next";
import "./globals.css";
import "./comments.css";
import "./shelf.css";
import { LibraryProvider } from "@/components/library-provider";
import { AuthProvider } from "@/components/auth-provider";
import { Navigation } from "@/components/navigation";

export const metadata: Metadata = { title: "Книжная полка клуба", description: "Все книги, которые мы прочитали — вместе и по отдельности." };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="ru"><body><AuthProvider><LibraryProvider><Navigation/><main>{children}</main><footer><span>Книжная полка клуба</span><p>Место для книг, разговоров и хороших историй.</p></footer></LibraryProvider></AuthProvider></body></html>;
}
