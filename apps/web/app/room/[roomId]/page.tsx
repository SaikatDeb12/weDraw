"use client";

import { notFound, useParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { api } from "../../lib/api";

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

    const wsRef = useRef<WebSocket | null>(null);
    const roomId = Number(params.roomId);
    console.log("roomId", roomId);
    if (roomId <= 0) {
        notFound();
    }

    useEffect(() => {
        let cancelled: boolean = false;
        let ws: WebSocket | null = null;

        const initializeChat = async () => {
            try {
                // to fetch prev msg :
                const res = await api.get<ChatResponse>(`/chat/${roomId}`);
                const chats = res.data.chats;
                if (!cancelled) {
                    setMessages(chats ? chats : []);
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
                        incoming.type == "leave-room" ||
                        incoming.roomId != roomId
                    ) {
                        return;
                    }

                    // ading the current chat message
                    setMessages((prev) => [...prev, incoming.chat!]);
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

    return (
        <form className="h-screen w-full flex flex-col">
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
            </div>
            <div className="flex gap-1">
                <input
                    className="w-full m-2 p-1 rounded-md border"
                    placeholder="enter your message"
                />
                <button
                    className="bg-neutral-200 p-1 m-1 rounded-md"
                    type="submit"
                >
                    Send
                </button>
            </div>
        </form>
    );
};

export default ChatRoom;
