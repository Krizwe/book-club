import { z } from "zod";

const cleanText = (label: string, max: number) => z.string().trim().min(1, `${label} — обязательное поле`).max(max, `${label}: не более ${max} символов`).refine((value) => !/[<>]/.test(value), "Уберите символы < и >");
export const memberSchema = z.object({ name: cleanText("Имя", 80), avatarUrl: z.url("Неверная ссылка на аватар").max(500).optional().or(z.literal("")) });
export const readSchema = z.object({
  memberId: z.string().min(1, "Выберите участника"), title: cleanText("Название", 200), author: cleanText("Автор", 160),
  coverUrl: z.url("Неверная ссылка на обложку").max(500).optional().or(z.literal("")),
  rating: z.coerce.number().int().min(1).max(5), finishedAt: z.string().date().optional().or(z.literal("")),
  existingBookId: z.string().optional(),
});
export const commentSchema = z.object({
  memberId: z.string().min(1, "Выберите участника"),
  bookId: z.string().min(1, "Книга не выбрана"),
  body: cleanText("Комментарий", 1000),
});
export const deleteSchema = z.object({
  kind: z.enum(["book", "member"]),
  id: z.string().min(1, "Не указан объект удаления"),
  password: z.string().min(1, "Введите пароль").max(200, "Пароль слишком длинный"),
});
