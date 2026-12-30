import { loginOptions, authenticate } from "../identity";
export const dynamic = "force-dynamic";
export async function GET(req: Request) {
  return loginOptions(req);
}
export async function POST(req: Request) {
  return authenticate(req);
}
