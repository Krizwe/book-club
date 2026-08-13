import type { Metadata } from "next";
import "./globals.css";
import "./comments.css";
import { LibraryProvider } from "@/components/library-provider";
import { Navigation } from "@/components/navigation";

export const metadata: Metadata = { title: "Книжная полка клуба", description: "Все книги, которые мы прочитали — вместе и по отдельности." };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="ru"><body><LibraryProvider><Navigation/><main>{children}</main><footer><span>Книжная полка клуба</span><p>Место для книг, разговоров и хороших историй.</p></footer></LibraryProvider></body></html>;
}
