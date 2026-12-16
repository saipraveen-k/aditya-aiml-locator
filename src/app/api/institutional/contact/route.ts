import { NextRequest, NextResponse } from 'next/server';
import { getInstitutionalStore } from '@/lib/data-import/serverInstitutionalStore';
import { checkRateLimit, requireAuthenticatedUser } from '@/lib/security/apiAuth';
import { operationalService } from '@/lib/services/operationalService';

export async function POST(req: NextRequest) {
  const rl = checkRateLimit(req, 'contact_reveal', 45, 60_000);
  if (rl) return rl;

  const auth = await requireAuthenticatedUser(req);
  if (!auth.ok) return auth.response;

  const user = auth.ctx.user;

  try {
    const body = (await req.json()) as {
      entityType: 'STAFF' | 'STUDENT';
      entityId: string;
      channel?: 'VIEW' | 'WHATSAPP' | 'SMS' | 'EMAIL' | 'COPY';
    };

    const store = getInstitutionalStore();

    if (body.entityType === 'STAFF') {
      const staff = store.staffRaw.find((s) => s.empId === body.entityId);
      if (!staff) {
        return NextResponse.json({ error: 'Staff not found.' }, { status: 404 });
      }
      await operationalService.recordAudit({
        actorId: user.id,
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
        await operationalService.recordAudit({
          actorId: user.id,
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

      await operationalService.recordAudit({
        actorId: user.id,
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

    return NextResponse.json({ error: 'Unsupported entityType.' }, { status: 400 });
  } catch {
    return NextResponse.json({ error: 'Invalid contact lookup payload.' }, { status: 400 });
  }
}
