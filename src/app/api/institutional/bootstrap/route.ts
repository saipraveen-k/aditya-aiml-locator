import { NextRequest, NextResponse } from 'next/server';
import { getSanitizedBootstrapForRole } from '@/lib/data-import/serverInstitutionalStore';
import { getRoster } from '@/lib/data-import/rosterSource';
import { isDatabaseConfigured } from '@/lib/db/mongodb';
import { mapDatabaseErrorToResponse, requireAuthenticatedUser } from '@/lib/security/apiAuth';
import { sanitizeUserAccount } from '@/lib/security/session';
import { operationalService } from '@/lib/services/operationalService';

export async function GET(req: NextRequest) {
  const auth = await requireAuthenticatedUser(req);
  if (!auth.ok) return auth.response;

  try {
    const { user } = auth.ctx;
    const payload = getSanitizedBootstrapForRole(user, await getRoster());
    const auditLogs = isDatabaseConfigured()
      ? (await operationalService.listAuditLogs(user, { page: 1, limit: 50 })).items
      : payload.auditLogs;

    return NextResponse.json({
      user: sanitizeUserAccount(user),
      ...payload,
      auditLogs,
    });
  } catch (err) {
    return mapDatabaseErrorToResponse(err);
  }
}
