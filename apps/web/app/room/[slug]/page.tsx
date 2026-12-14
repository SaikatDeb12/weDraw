import { responseType } from "@repo/common/types";
import axios, { AxiosResponse } from "axios";

interface propsType {
    slug: string;
}

// TODO : need to add auth

const getRoomId = async (slug: string): Promise<number | string> => {
    try {
        const res: AxiosResponse<responseType> = await axios.get(
            `http://localhost:8000/api/v1/chat/${slug}`,
        );
        const { message, roomId } = res.data;

        if (!roomId) return message;

        return roomId;
    } catch {
        return "error fetching roomId";
    }
};

export const ChatRoom = async (params: propsType) => {
    const slug = params.slug;
    const roomId = await getRoomId(slug);

    return (
        <div className="h-screen w-full bg-neutral-50 flex flex-col justify-center items-center">
            <h2>{`Chat Room with id : ${roomId}`}</h2>
        </div>
    );
};
