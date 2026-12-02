"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { authClient } from "@/lib/auth-client";
let exchange: Promise<unknown> | undefined;
export default function Callback() {
  const [error, setError] = useState("");
  useEffect(() => {
    const code = new URL(window.location.href).searchParams.get("code");
    if (!code || !authClient) { queueMicrotask(() => setError("Вход не завершён. Попробуйте ещё раз.")); return; }
    exchange ??= authClient.auth.exchangeCodeForSession(code).then(({ error }) => { if (error) throw error; });
    void exchange.then(() => window.location.replace("/account")).catch(() => { exchange = undefined; setError("Не удалось завершить вход. Попробуйте ещё раз."); });
  }, []);
  return <div className="page"><h1>{error || "Завершаем вход…"}</h1>{error && <Link href="/account">Вернуться ко входу</Link>}</div>;
}
