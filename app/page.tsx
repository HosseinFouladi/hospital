
import XMindViewerPage from "@/components/claude";
import XmindViewer from "@/components/test";
import Image from "next/image";

export default async function Home() {

  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-50 font-sans dark:bg-black">

        {/* <XmindViewer/> */}
        <XMindViewerPage/>
 
    </div>
  );
}
