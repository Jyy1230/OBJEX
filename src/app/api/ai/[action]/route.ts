import { handleAI } from "@/lib/ai/service";
export const maxDuration = 30;
export async function POST(
  request: Request,
  { params }: { params: Promise<{ action: string }> },
) {
  const { action } = await params;
  return handleAI(request, action);
}
