"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";

export default function Home() {
    const [slug, setSlug] = useState<string>("");
    const router = useRouter();
    return (
        <div className="h-screen w-full flex flex-col justify-center items-center bg-neutral-100 gap-2">
            <h2>Join Room</h2>
            <input
                className="border border-neutral-200"
                placeholder="room name"
                value={slug}
                onChange={(event) => setSlug(event.target.value)}
            />
            <button
                className="px-2 py-1 bg-neutral-400 border rounded-sm"
                onClick={() => {
                    (router.push(`/room/${slug}`), setSlug(""));
                }}
            >
                Join
            </button>
        </div>
    );
}
