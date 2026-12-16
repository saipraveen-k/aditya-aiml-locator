import { NextRequest, NextResponse } from 'next/server';
import {
  appendAuditLog,
  getInstitutionalStore,
} from '@/lib/data-import/serverInstitutionalStore';
import { SESSION_COOKIE_NAME, verifySessionToken } from '@/lib/security/session';

export async function POST(req: NextRequest) {
  const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = verifySessionToken(token);
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
  }

  try {
    const body = (await req.json()) as {
      entityType: 'STAFF' | 'STUDENT';
      entityId: string;
      channel?: 'VIEW' | 'WHATSAPP' | 'SMS' | 'EMAIL' | 'COPY';
    };

    const store = getInstitutionalStore();
    const user = store.accounts.find((a) => a.id === session.userId);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
    }

    if (body.entityType === 'STAFF') {
      const staff = store.staffRaw.find((s) => s.empId === body.entityId);
      if (!staff) {
        return NextResponse.json({ error: 'Staff not found.' }, { status: 404 });
      }
      appendAuditLog({
        actorName: user.name,
        actorRole: user.role,
        action: `AUTHORIZED_STAFF_CONTACT_${body.channel || 'VIEW'}`,
        target: `${staff.name} (${staff.empId})`,
        details: `Accessed official staff contact via ${body.channel || 'VIEW'}`,
      });
      return NextResponse.json({
        mobile: staff.mobile,
        email: staff.email,
      });
    }

    if (body.entityType === 'STUDENT') {
      const student = store.studentsRaw.find(
        (s) => s.rollNo.toUpperCase() === (body.entityId || '').trim().toUpperCase()
      );
      if (!student) {
        return NextResponse.json({ error: 'Student not found.' }, { status: 404 });
      }
      const isWard = user.assignedWardRollNos?.includes(student.rollNo);
      if (user.role !== 'ADMIN' && !isWard) {
        appendAuditLog({
          actorName: user.name,
          actorRole: user.role,
          action: 'DENIED_STUDENT_CONTACT_ACCESS',
          target: student.rollNo,
          details: 'Proctor attempted to access non-ward private student contact.',
        });
        return NextResponse.json(
          { error: 'Forbidden: Only HOD/Admin or the assigned Faculty Proctor can access student contact details.' },
          { status: 403 }
        );
      }

      appendAuditLog({
        actorName: user.name,
        actorRole: user.role,
        action: `AUTHORIZED_STUDENT_CONTACT_${body.channel || 'VIEW'}`,
        target: `${student.name} (${student.rollNo})`,
        details: `Accessed student contact via ${body.channel || 'VIEW'}`,
      });

      return NextResponse.json({
        phone: student.phone,
        email: student.email,
        proctorPhone: student.proctor.phone,
      });
    }

    return NextResponse.json({ error: 'Invalid entityType.' }, { status: 400 });
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 });
  }
}
