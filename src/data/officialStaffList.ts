// Lightweight Staff Utility Compatibility Layer
// Authoritative staff directory is served via InstitutionalDataContext & /api/institutional/contact.
import type { Staff, StaffCategory } from '@/types/institutional';
import {
  formatWhatsAppUrl,
  formatSmsUrl,
  generateDetentionAlertMessage,
  generateFacultyScheduleMessage,
} from '@/lib/messaging';

export type StaffMember = Staff;
export type { StaffCategory };

export const OFFICIAL_STAFF_LIST: Staff[] = [];

export function getFacultyMobile(name: string, staffList: Staff[] = []): string {
  const clean = (name || '').toLowerCase().replace(/^(dr\.|prof\.|mr\.|mrs\.|ms\.)\s*/i, '').trim();
  const hit = staffList.find((s) => s.name.toLowerCase().includes(clean) || clean.includes(s.name.toLowerCase()));
  return hit?.mobile || '';
}

export function getProctorMobile(name: string, staffList: Staff[] = []): string {
  return getFacultyMobile(name, staffList);
}

export {
  formatWhatsAppUrl,
  formatSmsUrl,
  generateDetentionAlertMessage,
  generateFacultyScheduleMessage,
};
