import { integer, pgTable, text, timestamp, varchar } from "drizzle-orm/pg-core";

// 홈페이지 문의 폼 제출 내용
// 길이 제한은 app/api/contact/route.ts의 LIMITS와 맞춰 두었습니다.
export const inquiries = pgTable("inquiries", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  name: varchar("name", { length: 50 }).notNull(),
  email: varchar("email", { length: 254 }).notNull(),
  phone: varchar("phone", { length: 20 }), // 선택 항목
  job: varchar("job", { length: 50 }), // 선택 항목
  message: text("message").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type Inquiry = typeof inquiries.$inferSelect;
export type NewInquiry = typeof inquiries.$inferInsert;
