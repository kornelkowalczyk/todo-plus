import { ApolloServer } from "@apollo/server";
import { startStandaloneServer } from "@apollo/server/standalone";
import { gql } from "graphql-tag";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";

const prisma = new PrismaClient();
const JWT_SECRET = process.env.JWT_SECRET || "dev_secret_change_me";

function getUserIdFromAuth(authHeader?: string): string | null {
    if (!authHeader) return null;
    if (!authHeader.startsWith("Bearer ")) return null;
    const token = authHeader.slice("Bearer ".length);
    try {
        const payload = jwt.verify(token, JWT_SECRET) as { userId: string };
        return payload.userId;
    } catch {
        return null;
    }
}

const typeDefs = gql`
  type Task {
    id: ID!
    title: String!
    done: Boolean!
    tag: String
    createdAt: String!
  }

  type User {
    id: ID!
    email: String!
  }

  type AuthPayload {
    token: String!
  }

  type Query {
    tasks(tag: String, done: Boolean): [Task!]!
    tags: [String!]!
    me: User
  }

  type Mutation {
    addTask(title: String!, tag: String): Task!
    toggleTask(id: ID!): Task!
    deleteTask(id: ID!): Boolean!

    register(email: String!, password: String!): AuthPayload!
    login(email: String!, password: String!): AuthPayload!
  }
`;

type Ctx = { auth: string };

const resolvers = {
    Query: {
        me: async (_: unknown, __: unknown, ctx: Ctx) => {
            const userId = getUserIdFromAuth(ctx.auth);
            if (!userId) return null;
            return prisma.user.findUnique({
                where: { id: userId },
                select: { id: true, email: true },
            });
        },

        tasks: async (_: unknown, args: { tag?: string; done?: boolean }, ctx: Ctx) => {
            const userId = getUserIdFromAuth(ctx.auth);
            if (!userId) throw new Error("Not authenticated");

            const where: any = { userId };
            if (typeof args.done === "boolean") where.done = args.done;
            if (args.tag) where.tag = args.tag;

            return prisma.task.findMany({ where, orderBy: { createdAt: "desc" } });
        },

        tags: async (_: unknown, __: unknown, ctx: Ctx) => {
            const userId = getUserIdFromAuth(ctx.auth);
            if (!userId) throw new Error("Not authenticated");

            const rows = await prisma.task.findMany({
                where: { userId, tag: { not: null } },
                select: { tag: true },
                distinct: ["tag"],
            });
            return rows.map((r) => r.tag!).filter(Boolean);
        },
    },

    Mutation: {
        register: async (_: unknown, args: { email: string; password: string }) => {
            const email = args.email.toLowerCase().trim();
            const hash = await bcrypt.hash(args.password, 10);

            const user = await prisma.user.create({
                data: { email, password: hash },
            });

            const token = jwt.sign({ userId: user.id }, JWT_SECRET, { expiresIn: "7d" });
            return { token };
        },

        login: async (_: unknown, args: { email: string; password: string }) => {
            const email = args.email.toLowerCase().trim();
            const user = await prisma.user.findUnique({ where: { email } });
            if (!user) throw new Error("Invalid credentials");

            const ok = await bcrypt.compare(args.password, user.password);
            if (!ok) throw new Error("Invalid credentials");

            const token = jwt.sign({ userId: user.id }, JWT_SECRET, { expiresIn: "7d" });
            return { token };
        },

        addTask: async (_: unknown, args: { title: string; tag?: string }, ctx: Ctx) => {
            const userId = getUserIdFromAuth(ctx.auth);
            if (!userId) throw new Error("Not authenticated");

            const title = args.title.trim();
            if (!title) throw new Error("Title is required");
            const tag = args.tag?.trim() || null;

            return prisma.task.create({ data: { title, tag, userId } });
        },

        toggleTask: async (_: unknown, args: { id: string }, ctx: Ctx) => {
            const userId = getUserIdFromAuth(ctx.auth);
            if (!userId) throw new Error("Not authenticated");

            const task = await prisma.task.findFirst({ where: { id: args.id, userId } });
            if (!task) throw new Error("Task not found");

            return prisma.task.update({
                where: { id: args.id },
                data: { done: !task.done },
            });
        },

        deleteTask: async (_: unknown, args: { id: string }, ctx: Ctx) => {
            const userId = getUserIdFromAuth(ctx.auth);
            if (!userId) throw new Error("Not authenticated");

            const task = await prisma.task.findFirst({ where: { id: args.id, userId } });
            if (!task) return false;

            await prisma.task.delete({ where: { id: args.id } });
            return true;
        },
    },
};

async function start() {
    const server = new ApolloServer({ typeDefs, resolvers });

    const { url } = await startStandaloneServer(server, {
        listen: { port: 4000 },
        context: async ({ req }) => ({ auth: req.headers.authorization || "" }),
    });

    console.log(`🚀 GraphQL ready at ${url}`);
}

start().catch(console.error);