import { NextResponse } from "next/server";

export interface ApiErrorBody {
  error: string;
  details?: string;
}

export function jsonSuccess<T>(data: T, status = 200): NextResponse<T> {
  return NextResponse.json(data, { status });
}

export function jsonError(
  error: string,
  status = 400,
  details?: string,
): NextResponse<ApiErrorBody> {
  const body: ApiErrorBody = details ? { error, details } : { error };
  return NextResponse.json(body, { status });
}
