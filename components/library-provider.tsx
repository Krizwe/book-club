"use client";
import { createContext, useContext, useEffect, useState, useCallback } from "react";
import { seedData } from "@/lib/seed";
import { authHeaders } from "@/lib/auth-client";
import { useAuth } from "./auth-provider";
import type { AddCommentInput, AddReadInput, LibraryData, Member } from "@/lib/types";

type ContextValue = {
 data: LibraryData; ready: boolean; error: string; me: Member | null;
 addRead: (input: AddReadInput) => Promise<void>;
 addComment: (input: AddCommentInput) => Promise<void>;
 saveProfile: (input: {name:string;avatarUrl:string;favoriteGenres:string[];favoriteAuthors:string[]}) => Promise<void>;
 removeRead: (id:string) => Promise<void>;
 editComment: (id:string,body:string) => Promise<void>;
 removeComment: (id:string) => Promise<void>;
 refresh: () => Promise<void>;
};
const Context = createContext<ContextValue | null>(null);
export function LibraryProvider({children}:{children:React.ReactNode}) {
 const {user} = useAuth();
 const [data,setData] = useState<LibraryData>({members:[],books:[],reads:[],comments:[]});
 const [me,setMe] = useState<Member|null>(null);
 const [ready,setReady] = useState(false); const [error,setError] = useState("");
 const refresh = useCallback(async () => {
  try {
   const response = await fetch("/api/data", {headers:await authHeaders(),cache:"no-store"});
   const result = await response.json();
   if (!response.ok) { if(result.demo) {setData(seedData);setMe(null);return;} throw new Error(result.error); }
   setData(result);setMe(result.me ?? null);setError("");
  } catch {setError("Не удалось загрузить полку. Обновите страницу или попробуйте позже.");}
  finally {setReady(true);}
 },[]);
 useEffect(() => {queueMicrotask(() => {void refresh();});},[refresh,user]);
 async function mutate(action:string,input:object) {
  const response = await fetch("/api/data",{method:"POST",headers:{"content-type":"application/json",...await authHeaders()},body:JSON.stringify({action,...input})});
  const result = await response.json();
  if (!response.ok) throw new Error(result.error ?? "Не удалось сохранить изменения");
  await refresh();
 }
 return <Context.Provider value={{data,ready,error,me,refresh,addRead:input=>mutate("read",input),addComment:input=>mutate("comment",input),saveProfile:input=>mutate("profile",input),removeRead:id=>mutate("removeRead",{id}),editComment:(id,body)=>mutate("editComment",{id,body}),removeComment:id=>mutate("removeComment",{id})}}>{error && <p className="form-error" role="alert">{error}</p>}{children}</Context.Provider>;
}
export function useLibrary(){const value=useContext(Context);if(!value)throw new Error("LibraryProvider missing");return value;}
