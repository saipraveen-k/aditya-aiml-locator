import { NextRequest, NextResponse } from 'next/server';
import { getCollections, ensureAllIndexes } from '@/lib/db/collections';
import { isDatabaseConfigured, pingDatabase } from '@/lib/db/mongodb';
import { requireAuthenticatedUser, mapDatabaseErrorToResponse } from '@/lib/security/apiAuth';

export async function GET(req: NextRequest) {
  const auth = await requireAuthenticatedUser(req);
  if (!auth.ok) return auth.response;

  if (auth.ctx.user.role !== 'ADMIN') {
    return NextResponse.json(
      { error: 'Forbidden: Only HOD/Admin can inspect database health and operational metrics.' },
      { status: 403 }
    );
  }

  const health = await pingDatabase();
  if (!isDatabaseConfigured()) {
    return NextResponse.json({
      ...health,
      mode: 'MASTER_JSON_READ_ONLY',
      collections: null,
      indexesVerified: 0,
    });
  }

  if (!health.connected) {
    return NextResponse.json(
      {
        ...health,
        mode: 'MONGODB_UNAVAILABLE',
        collections: null,
      },
      { status: 503 }
    );
  }

  try {
    const idx = await ensureAllIndexes();
    const cols = await getCollections();
    const [
      usersCount,
      staffCount,
      studentsCount,
      timetablesCount,
      icpCount,
      auditCount,
      attendanceCount,
      detentionCount,
      importJobsCount,
    ] = await Promise.all([
      cols.users.estimatedDocumentCount(),
      cols.staff.estimatedDocumentCount(),
      cols.students.estimatedDocumentCount(),
      cols.timetables.estimatedDocumentCount(),
      cols.icpTickets.estimatedDocumentCount(),
      cols.auditLogs.estimatedDocumentCount(),
      cols.attendanceRecords.estimatedDocumentCount(),
      cols.detentionNotices.estimatedDocumentCount(),
      cols.dataImportJobs.estimatedDocumentCount(),
    ]);

    return NextResponse.json({
      ...health,
      mode: 'MONGODB_CONNECTED',
      indexesVerified: idx.indexesVerified,
      collections: {
        users: usersCount,
        staff: staffCount,
        students: studentsCount,
        timetables: timetablesCount,
        icp_tickets: icpCount,
        audit_logs: auditCount,
        attendance_records: attendanceCount,
        detention_notices: detentionCount,
        data_import_jobs: importJobsCount,
      },
    });
  } catch (err) {
    return mapDatabaseErrorToResponse(err);
  }
}
