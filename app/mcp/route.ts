import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js"
import { authenticateMcp, createMcpServer } from "@/lib/mcp"

export const dynamic = "force-dynamic"
export const runtime = "nodejs"

/**
 * MCP server over streamable HTTP (stateless, JSON responses). Connect clients to `<APP_URL>/mcp`
 * with `Authorization: Bearer <HikeLog API token>` (or MCP_TOKEN). See README.
 */
async function handler(req: Request): Promise<Response> {
  const user = await authenticateMcp(req)
  if (!user) {
    return Response.json(
      { jsonrpc: "2.0", error: { code: -32001, message: "Unauthorized: send Authorization: Bearer <HikeLog API token>" }, id: null },
      { status: 401, headers: { "WWW-Authenticate": 'Bearer realm="hikelog"' } }
    )
  }
  const server = createMcpServer(user)
  const transport = new WebStandardStreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true })
  await server.connect(transport)
  return transport.handleRequest(req)
}

export const GET = handler
export const POST = handler
export const DELETE = handler
