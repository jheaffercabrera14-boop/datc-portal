"use client";
import dynamic from "next/dynamic";
import type { CorData } from "@/components/cor/cor-pdf";
const CorDownload = dynamic(() => import("@/components/cor/cor-pdf"), { ssr: false });
export default function CorClient({ data }: { data: CorData }) { return <CorDownload data={data} />; }
