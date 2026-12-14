import { Outlet } from "react-router";

export default function CleanLayout() {
    return (
        <div className="min-h-dvh w-full overflow-x-hidden">
            <Outlet />
        </div>
    )
}