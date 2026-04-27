import { getOpenApiSpec } from "@/lib/api-gateway";

export async function GET() {
  return Response.json(getOpenApiSpec());
}
