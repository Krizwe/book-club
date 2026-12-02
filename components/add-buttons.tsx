"use client";
import { useState } from "react";
import { Plus } from "lucide-react";
import { AddReadModal } from "./add-read-modal";
export function AddBookButton({memberId="",bookId="",label="Добавить книгу",light=false}:{memberId?:string;bookId?:string;label?:string;light?:boolean}){
 const [open,setOpen]=useState(false);
 return <><button className={`button ${light?"button-light":""}`} onClick={()=>setOpen(true)}><Plus size={18}/>{label}</button><AddReadModal open={open} onClose={()=>setOpen(false)} presetMemberId={memberId} presetBookId={bookId}/></>;
}
