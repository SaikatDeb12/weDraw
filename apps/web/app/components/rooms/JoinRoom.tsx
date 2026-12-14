"use client";

import { useState } from "react";
import * as z from "zod";
import { useForm } from "react-hook-form";
import { responseType, slugSchema } from "@repo/common/types";
import { zodResolver } from "@hookform/resolvers/zod";
import { api } from "../../lib/api";
import { useRouter } from "next/navigation";

type FormType = z.infer<typeof slugSchema>;

export const JoinRoom = () => {
    const [slug, setSlug] = useState<string>("");
    const router = useRouter();
    // errors thrown from axios
    const [serverErrors, setServerErrors] = useState("");
    const {
        register,
        handleSubmit,
        formState: { errors, isSubmitting },
    } = useForm<FormType>({
        resolver: zodResolver(slugSchema),
        defaultValues: { slug: "" },
    });

    const onSubmit = async (values: FormType) => {
        try {
            setServerErrors("");
            const res = await api.get<responseType>(
                `/room/${values.slug.trim()}`,
            );
            router.push(`/room/${res.data.roomId}`);
        } catch {
            setServerErrors("failed to join room");
        }
    };

    return (
        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-2">
            <input
                value={slug}
                {...register("slug")}
                onChange={(input) => setSlug(input.target.value)}
                placeholder="enter room name"
            />
            {errors.slug && (
                <p className="text-red-500 text-sm">{errors.slug.message}</p>
            )}
            {serverErrors && (
                <p className="text-red-500 text-sm">{serverErrors}</p>
            )}
            <button
                type="submit"
                disabled={isSubmitting}
                className="bg-neutral-200 px-2 py-1 text-white rounded-md disabled:opacity-50"
            >
                {isSubmitting ? "Joining..." : "Join"}
            </button>
        </form>
    );
};
