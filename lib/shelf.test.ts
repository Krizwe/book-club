import { describe,it,expect } from "vitest";
import { seedData } from "./seed";
import { recentBooks } from "./shelf";
import { getBookStats,getOverview } from "./stats";
import { readSchema,profileSchema } from "./validation";
describe("personal shelves",()=>{
 it("groups several readers into one recent book card",()=>{
  const book=seedData.books[0];const reads=seedData.members.slice(0,4).map((m,i)=>({id:String(i),bookId:book.id,memberId:m.id,rating:5,finishedAt:"2026-01-01",createdAt:"2026-01-01"}));
  const grouped=recentBooks({...seedData,reads});expect(grouped).toHaveLength(1);expect(grouped[0][1]).toHaveLength(4);
 });
 it("excludes planned and reading books from completed statistics and recent feed",()=>{
  const reads=seedData.reads.slice(0,3).map((r,i)=>({...r,status:(["planned","reading","finished"] as const)[i],rating:i===2?4:0}));
  const data={...seedData,reads};expect(getOverview(data).reads).toBe(1);expect(getOverview(data).average).toBe(4);expect(recentBooks(data)).toHaveLength(1);
 });
 it("does not count unscored completed books as zero-star ratings",()=>{
  const base=seedData.reads[0];const data={...seedData,reads:[{...base,rating:0},{...base,id:"other",memberId:"other",rating:4}]};
  expect(getBookStats(data).find(b=>b.id===base.bookId)).toMatchObject({average:4,ratings:1,readers:2});
 });
 it("rejects future dates and excessive profile preferences",()=>{
  expect(readSchema.safeParse({title:"Книга",author:"Автор",rating:4,finishedAt:"2999-01-01"}).success).toBe(false);
  expect(profileSchema.safeParse({name:"Анна",favoriteGenres:Array(21).fill("Роман"),favoriteAuthors:[]}).success).toBe(false);
 });
});
