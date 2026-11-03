import {env} from "cloudflare:workers";
import {api} from "../../../lib/api.js";
export const dynamic="force-dynamic";
export function GET(req){return api(req,env)}
export function POST(req){return api(req,env)}
