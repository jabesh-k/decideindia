import load from "next/dynamic";
import Landing from "../Landing";
import { demo, transact } from "@/lib/store";
import { readCity } from "@/lib/world";
import { cityOf } from "@/lib/cities";

const Client = load(() => import("../Client"));
export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export default async function Page({
  params,
  searchParams,
}: {
  searchParams: Promise<{ city?: string; code?: string; error?: string }>;
  params: Promise<{ path?: string[] }>;
}) {
  const path = "/" + ((await params).path || []).join("/");
  const query = await searchParams;
  // App home links always include ?city=. The public front door needs no database read.
  if (path === "/" && !query.city && !query.code && !query.error) {
    return <Landing demo={demo} />;
  }
  const city = cityOf(query.city);
  const data = await transact((s, r) =>
    readCity(s, city, { id: "", admin: false }, r),
  ).catch(() => null);
  return <Client path={path} initial={data} />;
}
