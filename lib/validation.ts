import { z } from "zod";
const cleanText = (label:string,max:number) => z.string().trim().min(1,`${label} — обязательное поле`).max(max,`${label}: не более ${max} символов`).refine(v=>!/[<>]/.test(v),"Уберите символы < и >");
const imageUrl = z.url("Неверная ссылка").max(500).refine(v=>v.startsWith("https://"),"Используйте ссылку https://").optional().or(z.literal(""));
export const memberSchema = z.object({name:cleanText("Имя",80),avatarUrl:imageUrl});
export const profileSchema = memberSchema.extend({favoriteGenres:z.array(cleanText("Жанр",80)).max(20),favoriteAuthors:z.array(cleanText("Автор",160)).max(20)});
export const readSchema = z.object({
 memberId:z.string().optional(), title:cleanText("Название",200),author:cleanText("Автор",160),coverUrl:imageUrl,
 rating:z.number().int().min(0).max(5), finishedAt:z.string().date().optional().or(z.literal("")),existingBookId:z.string().uuid().optional(),
 status:z.enum(["planned","reading","finished"]).default("finished"),review:z.string().trim().max(1000).default("")
}).refine(v=>!v.finishedAt || v.finishedAt <= new Date().toISOString().slice(0,10),"Дата прочтения не может быть в будущем");
export const commentSchema=z.object({memberId:z.string().min(1).optional(),bookId:z.string().min(1,"Книга не выбрана"),body:cleanText("Комментарий",1000)});
export const deleteSchema=z.object({kind:z.enum(["book","member"]),id:z.string().min(1),password:z.string().min(1).max(200)});
