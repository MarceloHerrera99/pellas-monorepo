import { v } from "convex/values";
import { internalMutation, query } from "./_generated/server";
import type { QueryCtx } from "./_generated/server";

const queryKey = v.union(
  v.literal("salesByDate"),
  v.literal("salesByClient"),
  v.literal("inventory"),
);

const tableCell = v.union(v.string(), v.number(), v.boolean(), v.null());

async function requireIdentity(ctx: QueryCtx) {
  const identity = await ctx.auth.getUserIdentity();

  if (!identity) {
    throw new Error("Debes iniciar sesión para usar el dashboard.");
  }

  return identity;
}

export const list = query({
  args: {},
  handler: async (ctx) => {
    const identity = await requireIdentity(ctx);

    return await ctx.db
      .query("conversations")
      .withIndex("by_userTokenIdentifier_and_updatedAt", (q) =>
        q.eq("userTokenIdentifier", identity.tokenIdentifier),
      )
      .order("desc")
      .take(25);
  },
});

export const messages = query({
  args: {
    conversationId: v.id("conversations"),
  },
  handler: async (ctx, args) => {
    const identity = await requireIdentity(ctx);
    const conversation = await ctx.db.get(args.conversationId);

    if (!conversation) {
      throw new Error("La conversación no existe.");
    }

    if (conversation.userTokenIdentifier !== identity.tokenIdentifier) {
      throw new Error("No puedes abrir esta conversación.");
    }

    return await ctx.db
      .query("messages")
      .withIndex("by_conversationId_and_createdAt", (q) =>
        q.eq("conversationId", args.conversationId),
      )
      .order("asc")
      .take(100);
  },
});

export const saveTurn = internalMutation({
  args: {
    userTokenIdentifier: v.string(),
    conversationId: v.optional(v.id("conversations")),
    title: v.string(),
    question: v.string(),
    answer: v.string(),
    queryKey: queryKey,
    rowCount: v.number(),
    limited: v.boolean(),
    columns: v.array(v.string()),
    previewRows: v.array(v.record(v.string(), tableCell)),
    error: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const now = Date.now();
    let conversationId = args.conversationId;

    if (conversationId) {
      const conversation = await ctx.db.get(conversationId);

      if (!conversation) {
        throw new Error("La conversación no existe.");
      }

      if (conversation.userTokenIdentifier !== args.userTokenIdentifier) {
        throw new Error("No puedes modificar esta conversación.");
      }

      await ctx.db.patch(conversationId, {
        lastMessage: args.question,
        updatedAt: now,
      });
    } else {
      conversationId = await ctx.db.insert("conversations", {
        userTokenIdentifier: args.userTokenIdentifier,
        title: args.title,
        lastMessage: args.question,
        updatedAt: now,
      });
    }

    await ctx.db.insert("messages", {
      conversationId,
      userTokenIdentifier: args.userTokenIdentifier,
      role: "user",
      content: args.question,
      createdAt: now,
      queryKey: args.queryKey,
    });

    const assistantMessageId = await ctx.db.insert("messages", {
      conversationId,
      userTokenIdentifier: args.userTokenIdentifier,
      role: "assistant",
      content: args.answer,
      createdAt: now + 1,
      queryKey: args.queryKey,
      rowCount: args.rowCount,
      limited: args.limited,
      columns: args.columns,
      previewRows: args.previewRows,
      error: args.error,
    });

    return {
      conversationId,
      assistantMessageId,
    };
  },
});
