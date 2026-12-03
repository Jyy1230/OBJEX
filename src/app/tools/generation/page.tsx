import { CreateWorkspace } from "@/features/create/create-workspace";
export const metadata = { title: "Generation testing tools" };
export default function Page() { return <CreateWorkspace liveAvailable={false}/>; }
