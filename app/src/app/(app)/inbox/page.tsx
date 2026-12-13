import type { Metadata } from "next";
import { RunsPage } from "../board/runs-page";

export const metadata: Metadata = { title: "Inbox · Routable" };

export default function Page() {
  return <RunsPage only="approval" />;
}
