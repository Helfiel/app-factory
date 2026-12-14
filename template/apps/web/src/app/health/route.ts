// Liveness probe for compose health checks and the post-deploy check
// (docs/operations/deployment.md). Readiness (/health/ready: database reachable, no pending
// migrations) is added by the first epic that wires packages/db into the app.
export const dynamic = 'force-dynamic';

export function GET() {
  return Response.json({ status: 'ok', version: process.env.APP_VERSION ?? 'dev' });
}
