import { NextResponse } from "next/server";

export function jsonError(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

export function isAllowedCount(value: unknown): value is 1 | 3 | 5 | 10 {
  return value === 1 || value === 3 || value === 5 || value === 10;
}

export async function readJson<T>(request: Request) {
  try {
    return (await request.json()) as T;
  } catch {
    throw new Error("Invalid JSON body");
  }
}
