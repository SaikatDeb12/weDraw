import { JoinRoom } from "./components/rooms/JoinRoom";

export default function Home() {
    return (
        <div className="h-screen w-full flex flex-col justify-center items-center bg-neutral-100 gap-2">
            <JoinRoom />
        </div>
    );
}
