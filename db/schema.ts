import { sqliteTable, integer, text } from "drizzle-orm/sqlite-core";
export const space = sqliteTable("space", {
  id: integer("id").primaryKey(),
  owner: text("owner").notNull().unique(),
  sender: text("sender"),
  invite: text("invite").unique(),
  expires: integer("expires"),
  issued: integer("issued"),
  partner: text("partner").unique(),
  email: text("email"),
  first: text("first"),
  second: text("second"),
  since: text("since"),
});
export const entries = sqliteTable("entries", {
  room: integer("room").notNull().default(1),
  id: text("id").primaryKey(),
  author: integer("author").notNull(),
  kind: text("kind").notNull(),
  day: text("day").notNull(),
  title: text("title").notNull(),
  body: text("body").notNull(),
  done: integer("done").notNull().default(0),
  size: integer("size").notNull().default(0),
  created: integer("created").notNull(),
});

export const drawings = sqliteTable("drawings", {
  room: integer("room").notNull().default(1),
  seq: integer("seq").primaryKey({ autoIncrement: true }),
  uid: text("uid").unique().notNull(),
  author: integer("author").notNull(),
  ink: text("ink").notNull(),
});
export const touches = sqliteTable("touches", {
  who: integer("who").primaryKey(),
  token: text("token").notNull(),
  updated: integer("updated").notNull(),
  active: integer("active").notNull(),
});
export const pet = sqliteTable("pet", {
  id: integer("id").primaryKey(),
  name: text("name").notNull().default("Mochi"),
  species: text("species").notNull().default("Bunny"),
  fur: text("fur").notNull().default("Cream"),
  hat: text("hat").notNull().default("None"),
  room: text("room").notNull().default("Peach"),
  decor: text("decor").notNull().default("Plants"),
  fed: integer("fed").notNull().default(0),
  played: integer("played").notNull().default(0),
  feeder: integer("feeder"),
  player: integer("player"),
});
export const treats = sqliteTable("treats", {
  room: integer("room").notNull().default(1),
  id: text("id").primaryKey(),
  who: integer("who").notNull(),
  day: text("day").notNull(),
});

export const loginSessions = sqliteTable("login_sessions", {
  key: text("key").primaryKey(),
  uid: text("uid").notNull(),
  email: text("email").notNull(),
  expires: integer("expires").notNull(),
});
