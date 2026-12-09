import type { Metadata } from "next";
import { EditorApp } from "@/features/editor/editor-app";

export const metadata: Metadata = { title: "Editor" };

export default async function EditorPage({ params }: { params: Promise<{ projectId: string }> }) {
  const { projectId } = await params;
  return <EditorApp projectId={projectId} />;
}