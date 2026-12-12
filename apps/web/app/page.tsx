"use client";
import { useState } from "react";

type MessagesType = String[];

export default function Home() {
    const [messageInput, setMessageInput] = useState<string>("");
    const [messages, setMessages] = useState<MessagesType>([]);
    return (
        <div>
            <h2>Chat App</h2>
            <input
                placeholder="enter message"
                value={messageInput}
                onChange={(event) => setMessageInput(event.target.value)}
            />
            <button
                className="px-8 py-4"
                onClick={() => {
                    (setMessages((value) => [...value, messageInput]),
                        setMessageInput(""));
                }}
            >
                Send
            </button>
            <p>
                {messages.map((message) => {
                    return <p>{message}</p>;
                })}
            </p>
        </div>
    );
}
