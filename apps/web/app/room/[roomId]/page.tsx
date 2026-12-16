"use client";

import { notFound, useParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { api } from "../../lib/api";
import { useForm } from "react-hook-form";

// TODO : to add these interfaces in the /common packages
interface ChatMessage {
    id: number;
    message: string;
    createdAt: string;
    userId: number;
    roomId: number;
}

interface ChatResponse {
    message: string;
    chats?: ChatMessage[];
}

type operationType = "join-room" | "leave-room" | "chat";

interface IncomingMessage {
    type: operationType;
    roomId: number;
    chat?: ChatMessage;
}

const ChatRoom = () => {
    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [loading, setLoading] = useState<boolean>(true);
    const [error, setError] = useState("");
    const [connected, setConnected] = useState(false);
    const params = useParams<{ roomId: string }>();

    //scroll to bottom
    const bottomRef = useRef<HTMLDivElement>(null);

    const wsRef = useRef<WebSocket | null>(null);
    const roomId = Number(params.roomId);
    if (!Number.isSafeInteger(roomId) || roomId <= 0) {
        notFound();
    }

    useEffect(() => {
        bottomRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [messages]);

    useEffect(() => {
        let cancelled: boolean = false;
        let ws: WebSocket | null = null;

        const initializeChat = async () => {
            try {
                // to fetch prev msg :
                const res = await api.get<ChatResponse>(`/chat/${roomId}`);
                const chats = res.data.chats;
                if (!cancelled) {
                    setMessages(chats ? [...chats].reverse() : []);
                }
            } catch {
                if (!cancelled) {
                    setError("failed to fetch chat history");
                }
            } finally {
                if (!cancelled) setLoading(false);
            }

            if (cancelled) return;

            // TODO: pasting the ws-backend url manually
            // making the ws connection
            ws = new WebSocket("ws://localhost:8001");
            wsRef.current = ws;

            ws.onopen = () => {
                setConnected(true);

                // join room
                ws?.send(JSON.stringify({ type: "join-room", roomId: roomId }));
            };

            // of incoming message(chat or leave-room)
            ws.onmessage = (event) => {
                try {
                    const incoming: IncomingMessage = JSON.parse(
                        String(event.data),
                    );

                    if (
                        incoming.type != "chat" ||
                        incoming.roomId != roomId ||
                        !incoming.chat
                    ) {
                        return;
                    }

                    // ading the current chat message
                    setMessages((prev) => {
                        // Prevent duplicate messages
                        if (prev.some((msg) => msg.id === incoming.chat!.id)) {
                            return prev;
                        }

                        return [...prev, incoming.chat!];
                    });
                } catch { }
            };
            ws.onclose = () => setConnected(false);
            ws.onerror = () => setConnected(false);
        };

        void initializeChat();

        return () => {
            cancelled = true;
            ws?.close();
            wsRef.current = null;
        };
    }, [roomId]);

    // send message :
    const sendMessage = (data: { message: string }) => {
        const ws = wsRef.current;

        if (!data.message.trim() || ws?.readyState !== WebSocket.OPEN) {
            return;
        }

        ws.send(
            JSON.stringify({
                type: "chat",
                roomId,
                message: data.message.trim(),
            }),
        );

        reset();
    };

    const {
        register,
        handleSubmit,
        reset,
        formState: { errors, isSubmitting },
    } = useForm<{ message: string }>();

    return (
        <form
            className="h-screen w-full flex flex-col"
            onSubmit={handleSubmit(sendMessage)}
        >
            <header className="flex items-center border-b-0 p-2 shadow-[0_4px_6px_-4px] gap-1">
                <h2 className="font-bold">{`Room #${roomId}`}</h2>
                <span>
                    {connected ? (
                        <span className="text-green-400 text-sm">
                            connected
                        </span>
                    ) : (
                        <span className="text-red-500 text-sm">
                            disconnected
                        </span>
                    )}
                </span>
            </header>

            {error && <p className="p-2 text-red-500">{error}</p>}

            <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-3">
                {loading ? (
                    <p>Loading messages...</p>
                ) : messages.length === 0 ? (
                    <p className="text-neutral-500">No messages yet.</p>
                ) : (
                    messages.map((msg) => (
                        <div key={msg.id} className="p-3">
                            <p className="text-xs text-neutral-500">
                                User #{msg.userId}
                            </p>

                            <p>{msg.message}</p>

                            <p className="text-xs text-neutral-400">
                                {new Date(msg.createdAt).toLocaleTimeString()}
                            </p>
                        </div>
                    ))
                )}
                <div ref={bottomRef} />
            </div>
            <footer className="flex gap-1 items-center">
                <input
                    {...register("message", {
                        required: "message cannot be empty",
                    })}
                    placeholder="type your message..."
                    className="w-full border p-1 m-2 rounded-md"
                />
                {errors.message && (
                    <p className="text-sm text-red-500">
                        {errors.message.message}
                    </p>
                )}
                <button
                    className="rounded-md bg-neutral-400 text-white m-1 p-1"
                    type="submit"
                >
                    {isSubmitting ? "Sending..." : "Send"}
                </button>
            </footer>
        </form>
    );
};

export default ChatRoom;
