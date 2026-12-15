"use client";

import * as z from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { useState } from "react";
import { ResponseType, slugSchema } from "@repo/common/types";
import { api } from "../../lib/api";
import { useRouter } from "next/navigation";

type FormType = z.infer<typeof slugSchema>;
export const JoinRoom = () => {
    const {
        register,
        handleSubmit,
        formState: { errors, isSubmitting },
    } = useForm<FormType>({
        resolver: zodResolver(slugSchema),
        defaultValues: { slug: "" },
    });
    const [slug, setSlug] = useState<string>("");
    const [submitError, setSubmitError] = useState<string>("");
    const router = useRouter();

    const handleJoin = async (formValues: FormType) => {
        try {
            const { slug } = formValues;
            const res = await api.get<ResponseType>(`/room/${slug}`);
            const roomId = res.data.roomId;
            router.push(`/room/${roomId}`);
        } catch {
            setSubmitError("failed to connect to room");
            return;
        }
    };

    return (
        <form
            onSubmit={handleSubmit(handleJoin)}
            className="h-screen w-full flex flex-col justify-center items-center gap-2"
        >
            <input
                {...register("slug")}
                placeholder="enter room name"
                value={slug}
                onChange={(event) => setSlug(event.target.value)}
            />
            {errors && (
                <p className="text-sm text-red-500">{errors.slug?.message}</p>
            )}
            {submitError && (
                <p className="text-sm text-red-500">{submitError}</p>
            )}
            <button
                className="px-2 py-1 bg-neutral-400 rounded-sm text-white"
                type="submit"
            >
                {isSubmitting ? "Joining..." : "Join"}
            </button>
        </form>
    );
};
