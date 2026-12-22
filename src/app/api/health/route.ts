/** `GET /api/health`: for uptime checks. Runs on each request, so it shows the server is answering. */
export const dynamic = 'force-dynamic';

export function GET() {
  return Response.json({ status: 'ok' });
}
