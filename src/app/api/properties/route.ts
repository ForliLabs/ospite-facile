import { propertyStore } from "@/lib/data";

export async function GET() {
  const properties = await propertyStore.findAll();
  return Response.json(properties);
}
