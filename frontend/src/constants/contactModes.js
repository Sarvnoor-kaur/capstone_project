import { Mail, Video, Users } from "lucide-react";

/** How a student would like a counselor to reach them (SupportRequest.preferredMode). */
export const CONTACT_MODES = [
  { value: "email", label: "Email", icon: Mail },
  // Calls happen on Google Meet once a counselor accepts the request.
  { value: "call", label: "Video call", icon: Video },
  { value: "in_person", label: "In person", icon: Users },
];
