"use client";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { AddMemberButton } from "@/components/add-buttons";
import { Avatar, Stars } from "@/components/ui";
import { useLibrary } from "@/components/library-provider";
import { getMemberStats } from "@/lib/stats";

export default function MembersPage(){const {data}=useLibrary();const members=getMemberStats(data).sort((a,b)=>b.booksRead-a.booksRead);return <div className="page"><div className="page-heading"><div><span className="eyebrow">Наш книжный круг</span><h1>Участники клуба</h1><p>У каждого здесь своя полка, свой вкус и любимые истории.</p></div><AddMemberButton/></div><div className="member-grid">{members.map(member=><Link href={`/members/${member.id}`} className="member-card" key={member.id}><Avatar member={member} size="lg"/><div><h2>{member.name}</h2><p>{member.booksRead} прочитано · <Stars value={member.average}/></p></div><ArrowRight/></Link>)}</div></div>}
