// Client-Safe Student Contact Formatting Helpers
// Unmasked student phone numbers & emails are never bundled in client JS;
// authorized contact requests go through POST /api/institutional/contact.
import {
  formatWhatsAppUrl,
  formatSmsUrl,
  formatStudentEmailUrl,
  generateWardMentorshipMessage,
} from '@/lib/messaging';

export const formatStudentWhatsAppUrl = formatWhatsAppUrl;
export const formatStudentSmsUrl = formatSmsUrl;
export { formatStudentEmailUrl, generateWardMentorshipMessage };
