import { integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';
export const admissions = sqliteTable('preschool_admissions', {
 id: integer('id').primaryKey({autoIncrement:true}),
 requestId: text('request_id').notNull().unique(),
 student: text('student').notNull(),
 level: text('level').notNull(),
 decision: text('decision').notNull(),
 createdAt: text('created_at').notNull(),
 createdBy: text('created_by').notNull(),
 teacher: text('teacher').notNull().default(''),
 period: text('period').notNull().default(''),
 observations: text('observations').notNull().default('{}'),
 assessment: text('assessment').notNull().default('{}'),
 placement: text('placement').notNull().default('{}'),
});

export const studentRegistrations = sqliteTable('student_registrations', {
 id: integer('id').primaryKey({autoIncrement:true}),
 requestId: text('request_id').notNull().unique(),
 student: text('student').notNull(),
 age: integer('age').notNull(),
 grade: text('grade').notNull(),
 guardian: text('guardian').notNull(),
 phone: text('phone').notNull(),
 createdAt: text('created_at').notNull(),
 updatedAt: text('updated_at').notNull(),
 createdBy: text('created_by').notNull(),
});
