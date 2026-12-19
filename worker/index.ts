import { restaurantVotes } from "./restaurant-votes";
import { journalApi } from "./trip-journal";
import { tripMcp, tripUpdates } from "./trip-mcp";
import handler from "vinext/server/fetch-handler";
import { runWithConnectorBinding } from "../lib/connector-context";
import type { ConnectorBinding } from "../lib/connector-contract.mjs";

const worker = {
  fetch(request: Request, env: Cloudflare.Env, ctx: ExecutionContext<{ CONNECTORS?: ConnectorBinding }>) {
    // The local Vite plugin supplies a mock identity on loopback only.
    // A production integration must authenticate at a trusted ingress first.
    if (!import.meta.env.DEV && env.TRUSTED_SITE_AUTH !== "1") {
      const headers = new Headers(request.headers);
      for (const name of [...headers.keys()]) {
        if (name.startsWith("oai-authenticated-user-")) headers.delete(name);
      }
      request = new Request(request, { headers });
    }
    const pathname = new URL(request.url).pathname;
    if (pathname === "/api/restaurant-votes") return restaurantVotes(request,env);
    if (pathname === "/api/travel-journal" || pathname === "/api/travel-journal/photo") return journalApi(request, env);
    if (pathname === "/mcp") return tripMcp(request, env);
    if (pathname === "/api/trip-updates" && request.method === "GET") return tripUpdates(request, env);
    let binding = ctx.props?.CONNECTORS;
    // Local preview emulates the same request-scoped capability. This branch and
    // the auxiliary service binding are absent from production builds.
    if (import.meta.env.DEV && !binding && env.CONNECTORS) {
      const preview = env.CONNECTORS;
      const expiresAt = Date.now() + 60_000;
      binding = {
        async getContext() {
          if (Date.now() >= expiresAt) return { status: "request_context_expired" };
          return preview.getContext?.() ?? { status: "binding_unavailable" };
        },
        async invoke(connectorId, actionName, args) {
          if (Date.now() >= expiresAt) {
            return { status: "request_context_expired", message: "This request has expired. Please try again." };
          }
          return preview.invoke(connectorId, actionName, args);
        },
      };
    }
    return runWithConnectorBinding(binding, () => handler.fetch(request, env, ctx));
  },
};

export default worker;
