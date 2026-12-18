"use client";

import { notFound, useParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import type { InputShapeType } from "@repo/common/types";
import { api } from "../../lib/api";
import { useForm } from "react-hook-form";

const W = 1200;
const H = 700;

type Tool = "pencil" | "rect" | "circle" | "line" | "delete";
type Point = { x: number; y: number };
type Shape = InputShapeType & { id: number; userId: number; roomId: number };

interface ChatMessage {
    id: number;
    message: string;
    createdAt: string;
    userId: number;
    roomId: number;
}

type Incoming =
    | { type: "joined"; roomId: number }
    | { type: "shape-added"; roomId: number; shape: Shape }
    | { type: "shape-deleted"; roomId: number; shapeId: number }
    | { type: "chat"; roomId: number; chat: ChatMessage }
    | { type: "error"; message: string };

const TOOLS: { id: Tool; label: string }[] = [
    { id: "pencil", label: "Pencil" },
    { id: "rect", label: "Rectangle" },
    { id: "circle", label: "Circle" },
    { id: "line", label: "Line" },
    { id: "delete", label: "Delete" },
];

const drawShape = (ctx: CanvasRenderingContext2D, s: InputShapeType) => {
    ctx.strokeStyle = s.color;
    ctx.lineWidth = 3;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    switch (s.type) {
        case "rect":
            ctx.rect(s.data.x, s.data.y, s.data.l, s.data.b);
            break;
        case "circle":
            ctx.arc(s.data.x, s.data.y, s.data.r, 0, Math.PI * 2);
            break;
        case "line":
            ctx.moveTo(s.data.x1, s.data.y1);
            ctx.lineTo(s.data.x2, s.data.y2);
            break;
        case "pencil":
            s.data.points.forEach(([x, y], i) =>
                i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y),
            );
            break;
    }
    ctx.stroke();
};

const buildShape = (
    tool: Tool,
    start: Point,
    cur: Point,
    color: string,
    square: boolean,
    points: [number, number][],
): InputShapeType | null => {
    let dx = cur.x - start.x;
    let dy = cur.y - start.y;
    if (tool !== "pencil" && Math.hypot(dx, dy) < 3) return null;

    switch (tool) {
        case "rect": {
            if (square) {
                const s = Math.max(Math.abs(dx), Math.abs(dy));
                dx = (dx < 0 ? -1 : 1) * s;
                dy = (dy < 0 ? -1 : 1) * s;
            }
            return {
                type: "rect",
                color,
                data: {
                    x: Math.min(start.x, start.x + dx),
                    y: Math.min(start.y, start.y + dy),
                    l: Math.abs(dx),
                    b: Math.abs(dy),
                },
            };
        }
        case "circle":
            return {
                type: "circle",
                color,
                data: { x: start.x, y: start.y, r: Math.hypot(dx, dy) },
            };
        case "line":
            return {
                type: "line",
                color,
                data: { x1: start.x, y1: start.y, x2: cur.x, y2: cur.y },
            };
        case "pencil":
            return {
                type: "pencil",
                color,
                data: {
                    points:
                        points.length > 1
                            ? points
                            : [
                                [start.x, start.y],
                                [start.x, start.y],
                            ],
                },
            };
        default:
            return null;
    }
};

const distToSegment = (p: Point, a: Point, b: Point) => {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len2 = dx * dx + dy * dy;
    let t = len2 ? ((p.x - a.x) * dx + (p.y - a.y) * dy) / len2 : 0;
    t = Math.max(0, Math.min(1, t));
    return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
};

const hitShape = (s: InputShapeType, p: Point) => {
    const tol = 8;
    switch (s.type) {
        case "rect": {
            const { x, y, l, b } = s.data;
            return (
                p.x >= x - tol &&
                p.x <= x + l + tol &&
                p.y >= y - tol &&
                p.y <= y + b + tol
            );
        }
        case "circle":
            return Math.hypot(p.x - s.data.x, p.y - s.data.y) <= s.data.r + tol;
        case "line":
            return (
                distToSegment(
                    p,
                    { x: s.data.x1, y: s.data.y1 },
                    { x: s.data.x2, y: s.data.y2 },
                ) <= tol
            );
        case "pencil": {
            const pts = s.data.points;
            for (let i = 1; i < pts.length; i++) {
                const a = { x: pts[i - 1][0], y: pts[i - 1][1] };
                const b = { x: pts[i][0], y: pts[i][1] };
                if (distToSegment(p, a, b) <= tol) return true;
            }
            return false;
        }
    }
};

// merge by id, in ascending id order
const mergeById = <T extends { id: number }>(prev: T[], incoming: T[]): T[] => {
    const map = new Map(prev.map((x) => [x.id, x]));
    incoming.forEach((x) => map.set(x.id, x));
    return [...map.values()].sort((a, b) => a.id - b.id);
};

const DrawRoom = () => {
    const params = useParams<{ roomId: string }>();
    const roomId = Number(params.roomId);
    if (!Number.isSafeInteger(roomId) || roomId <= 0) {
        notFound();
    }

    const canvasRef = useRef<HTMLCanvasElement>(null);
    const wsRef = useRef<WebSocket | null>(null);
    const startRef = useRef<Point | null>(null);
    const pointsRef = useRef<[number, number][]>([]);
    const chatBottomRef = useRef<HTMLDivElement>(null);

    const [shapes, setShapes] = useState<Shape[]>([]);
    const [draft, setDraft] = useState<InputShapeType | null>(null);
    const [tool, setTool] = useState<Tool>("pencil");
    const [color, setColor] = useState("#000000");
    const [connected, setConnected] = useState(false);
    const [error, setError] = useState("");

    const [chats, setChats] = useState<ChatMessage[]>([]);
    const [chatInput, setChatInput] = useState("");

    // websocket connection
    useEffect(() => {
        let cancelled = false;
        const ws = new WebSocket("ws://localhost:8001");
        wsRef.current = ws;

        const loadShapes = async () => {
            try {
                const res = await api.get<{ shapes?: Shape[] }>(
                    `/shapes/${roomId}`,
                );
                if (!cancelled)
                    setShapes((prev) => mergeById(prev, res.data.shapes ?? []));
            } catch {
                if (!cancelled) setError("failed to load shapes");
            }
        };

        ws.onopen = () => {
            if (cancelled) return;
            setConnected(true);
            setError("");
            ws.send(JSON.stringify({ type: "join-room", roomId }));
        };

        ws.onmessage = (event) => {
            try {
                const msg: Incoming = JSON.parse(String(event.data));

                if (msg.type === "error") {
                    setError(msg.message);
                    return;
                }
                if (msg.roomId !== roomId) return;

                if (msg.type === "joined") void loadShapes();
                else if (msg.type === "shape-added")
                    setShapes((prev) => mergeById(prev, [msg.shape]));
                else if (msg.type === "shape-deleted")
                    setShapes((prev) =>
                        prev.filter((s) => s.id !== msg.shapeId),
                    );
                else if (msg.type === "chat")
                    setChats((prev) => mergeById(prev, [msg.chat]));
            } catch { }
        };

        ws.onclose = () => {
            if (!cancelled) setConnected(false);
        };
        ws.onerror = () => {
            if (!cancelled) setConnected(false);
        };

        return () => {
            cancelled = true;
            ws.close();
            wsRef.current = null;
        };
    }, [roomId]);

    useEffect(() => {
        let cancelled = false;
        api.get<{ chats?: ChatMessage[] }>(`/chat/${roomId}`)
            .then((res) => {
                if (!cancelled)
                    setChats((prev) => mergeById(prev, res.data.chats ?? []));
            })
            .catch(() => { });
        return () => {
            cancelled = true;
        };
    }, [roomId]);

    // scroll to bottom
    useEffect(() => {
        chatBottomRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [chats]);

    const send = useCallback((payload: object) => {
        const ws = wsRef.current;
        if (ws?.readyState === WebSocket.OPEN) ws.send(JSON.stringify(payload));
    }, []);

    const undo = useCallback(
        () => send({ type: "undo", roomId }),
        [send, roomId],
    );

    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            // don't hijack Ctrl+Z while typing in an input
            if ((e.target as HTMLElement | null)?.tagName === "INPUT") return;
            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
                e.preventDefault();
                undo();
            }
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [undo]);

    useEffect(() => {
        const ctx = canvasRef.current?.getContext("2d");
        if (!ctx) return;
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, W, H);
        shapes.forEach((s) => drawShape(ctx, s));
        if (draft) drawShape(ctx, draft);
    }, [shapes, draft]);

    const getPoint = (e: React.PointerEvent<HTMLCanvasElement>): Point => {
        const c = e.currentTarget;
        const r = c.getBoundingClientRect();
        return {
            x: ((e.clientX - r.left) * c.width) / r.width,
            y: ((e.clientY - r.top) * c.height) / r.height,
        };
    };

    const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
        const p = getPoint(e);

        if (tool === "delete") {
            for (let i = shapes.length - 1; i >= 0; i--) {
                if (hitShape(shapes[i], p)) {
                    send({
                        type: "delete-shape",
                        roomId,
                        shapeId: shapes[i].id,
                    });
                    break;
                }
            }
            return;
        }

        e.currentTarget.setPointerCapture(e.pointerId);
        startRef.current = p;
        pointsRef.current = [[p.x, p.y]];
    };

    const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
        const start = startRef.current;
        if (!start) return;
        const p = getPoint(e);

        if (tool === "pencil") {
            const last = pointsRef.current[pointsRef.current.length - 1];
            if (!last && Math.hypot(p.x - last[0], p.y - last[1]) < 2) return;
            pointsRef.current.push([p.x, p.y]);
        }
        setDraft(
            buildShape(tool, start, p, color, e.shiftKey, pointsRef.current),
        );
    };

    const onPointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
        const start = startRef.current;
        if (!start) return;
        startRef.current = null;
        setDraft(null);

        const shape = buildShape(
            tool,
            start,
            getPoint(e),
            color,
            e.shiftKey,
            pointsRef.current,
        );
        if (shape) send({ type: "add-shape", roomId, shape });
    };

    const onPointerCancel = () => {
        startRef.current = null;
        setDraft(null);
    };

    const { register, handleSubmit } = useForm();
    const sendChat = () => {
        const message = chatInput.trim();
        if (!message) return;
        send({ type: "chat", roomId, message });
        setChatInput("");
    };

    return (
        <div className="flex h-screen w-full overflow-hidden">
            {/* left side  */}
            <div className="flex w-4/5 min-w-0 flex-col">
                <header className="flex flex-wrap items-center gap-2 border-b p-2">
                    <h2 className="font-bold">{`Room #${roomId}`}</h2>
                    <span
                        className={`text-sm ${connected ? "text-green-500" : "text-red-500"}`}
                    >
                        {connected ? "connected" : "disconnected"}
                    </span>

                    <div className="ml-4 flex gap-1">
                        {TOOLS.map((t) => (
                            <button
                                key={t.id}
                                type="button"
                                onClick={() => setTool(t.id)}
                                className={`rounded-md border px-2 py-1 text-sm ${tool === t.id
                                        ? "bg-neutral-700 text-white"
                                        : ""
                                    }`}
                            >
                                {t.label}
                            </button>
                        ))}
                    </div>

                    <input
                        type="color"
                        value={color}
                        onChange={(e) => setColor(e.target.value)}
                        className="h-8 w-8 cursor-pointer"
                    />
                    <button
                        type="button"
                        onClick={undo}
                        className="rounded-md border px-2 py-1 text-sm"
                    >
                        Undo
                    </button>
                </header>

                {error && (
                    <p className="px-2 py-1 text-sm text-red-500">{error}</p>
                )}

                <div className="relative min-h-0 flex-1 bg-neutral-100">
                    <canvas
                        ref={canvasRef}
                        width={W}
                        height={H}
                        className="absolute inset-0 m-auto max-h-full max-w-full cursor-crosshair touch-none border bg-white"
                        onPointerDown={onPointerDown}
                        onPointerMove={onPointerMove}
                        onPointerUp={onPointerUp}
                        onPointerCancel={onPointerCancel}
                    />
                </div>
            </div>

            {/* right side  */}
            <div className="flex w-1/5 min-w-0 flex-col border-l">
                <h3 className="border-b p-2 font-bold">Chat</h3>

                <div className="flex flex-1 flex-col gap-2 overflow-y-auto p-2">
                    {chats.length === 0 ? (
                        <p className="text-sm text-neutral-500">
                            No messages yet.
                        </p>
                    ) : (
                        chats.map((c) => (
                            <div key={c.id} className="break-words text-sm">
                                <p className="text-xs text-neutral-500">
                                    User #{c.userId}
                                </p>
                                <p>{c.message}</p>
                            </div>
                        ))
                    )}
                    <div ref={chatBottomRef} />
                </div>

                <form
                    onSubmit={handleSubmit(sendChat)}
                    className="flex gap-1 border-t p-2"
                >
                    <input
                        {...register("chatInput")}
                        value={chatInput}
                        onChange={(e) => setChatInput(e.target.value)}
                        placeholder="message..."
                        className="min-w-0 flex-1 rounded-md border p-1 text-sm"
                    />
                    <button
                        type="submit"
                        className="rounded-md bg-neutral-500 px-2 text-sm text-white"
                    >
                        Send
                    </button>
                </form>
            </div>
        </div>
    );
};

export default DrawRoom;
