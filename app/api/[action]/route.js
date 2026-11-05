import {env} from "cloudflare:workers";
import {supabaseApi} from "../../../lib/supabase-api.js";
export const dynamic="force-dynamic";
export function GET(req){return supabaseApi(req,env)}
export function POST(req){return supabaseApi(req,env)}

