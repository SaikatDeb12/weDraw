import * as z from "zod";

export const signUpSchema = z.object({
    username: z.string().min(3).max(20),
    email: z.email(),
    password: z.string().min(4).max(20),
});

export const signInschema = z.object({
    email: z.email(),
    password: z.string().min(4).max(20),
});

export const createRoomSchema = z.object({
    name: z.string().min(3).max(20),
});

export const slugSchema = z.object({
    slug: z.string().min(1),
});

const responseSchema = z.object({
    message: z.string(),
    roomId: z.number().optional(),
});

export type ResponseType = z.infer<typeof responseSchema>;

// no need of types, single type/literal in every line
// const shapeType = z.literal(["rect", "circle", "line", "pencil"]);

// no enums
// const shapeType = z.enums(["rect", "circle", "line", "pencil"]);

const color = z.string();
const coord = z.number().min(-5000).max(5000);
const unit = z.number().min(0).max(5000);

export const shapeInputSchema = z.discriminatedUnion("type", [
    // rectangle
    z.object({
        type: z.literal("rect"),
        color: color,
        data: z.object({ x: coord, y: coord, l: unit, b: unit }),
    }),

    //circle
    z.object({
        type: z.literal("circle"),
        color: color,
        data: z.object({ x: coord, y: coord, r: coord }),
    }),

    // line
    z.object({
        type: z.literal("line"),
        color: color,
        data: z.object({ x1: coord, y1: coord, x2: coord, y2: coord }),
    }),

    //pencil :
    z.object({
        type: z.literal("pencil"),
        color: color,
        data: z.object({
            points: z
                .array(z.tuple([coord, coord]))
                .min(2)
                .max(2000),
        }),
    }),
]);

export type InputShapeType = z.infer<typeof shapeInputSchema>;

const roomId = z.number().int().positive();

export const wsIncomingSchema = z.discriminatedUnion("type", [
    z.object({ type: z.literal("join-room"), roomId: roomId }),
    z.object({ type: z.literal("leave-room"), roomId: roomId }),
    z.object({
        type: z.literal("chat"),
        roomId: roomId,
        message: z.string().trim().min(1).max(1000),
    }),
    z.object({
        type: z.literal("add-shape"),
        roomId: roomId,
        shape: shapeInputSchema,
    }),
    z.object({
        type: z.literal("delete-shape"),
        roomId: roomId,
        shapeId: z.number().int().positive(),
    }),
]);
