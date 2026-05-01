import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

const queryKey = v.union(
  v.literal("salesByDate"),
  v.literal("salesByClient"),
  v.literal("inventory"),
);

const tableCell = v.union(v.string(), v.number(), v.boolean(), v.null());

export default defineSchema({
  conversations: defineTable({
    userTokenIdentifier: v.string(),
    title: v.string(),
    lastMessage: v.string(),
    updatedAt: v.number(),
  }).index("by_userTokenIdentifier_and_updatedAt", [
    "userTokenIdentifier",
    "updatedAt",
  ]),

  messages: defineTable({
    conversationId: v.id("conversations"),
    userTokenIdentifier: v.string(),
    role: v.union(v.literal("user"), v.literal("assistant")),
    content: v.string(),
    createdAt: v.number(),
    queryKey: v.optional(queryKey),
    rowCount: v.optional(v.number()),
    limited: v.optional(v.boolean()),
    columns: v.optional(v.array(v.string())),
    previewRows: v.optional(v.array(v.record(v.string(), tableCell))),
    error: v.optional(v.string()),
  })
    .index("by_conversationId_and_createdAt", [
      "conversationId",
      "createdAt",
    ])
    .index("by_userTokenIdentifier_and_createdAt", [
      "userTokenIdentifier",
      "createdAt",
    ]),
});
