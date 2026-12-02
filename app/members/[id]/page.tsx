"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useLibrary } from "@/components/library-provider";
import { MemberShelf } from "@/components/member-shelf";
export default function MemberPage(){const {id}=useParams<{id:string}>();const {data,ready}=useLibrary();const member=data.members.find(m=>m.id===id);return <div className="page">{!ready?<p>Загружаем полку…</p>:member?<MemberShelf member={member}/>:<><h1>Участник не найден</h1><Link href="/members">К участникам</Link></>}</div>;}
