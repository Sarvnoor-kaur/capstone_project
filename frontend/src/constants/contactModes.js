import { Mail, Phone, Users } from "lucide-react";

/** How a student would like a counselor to reach them (SupportRequest.preferredMode). */
export const CONTACT_MODES = [
  { value: "email", label: "Email", icon: Mail },
  { value: "call", label: "Phone call", icon: Phone },
  { value: "in_person", label: "In person", icon: Users },
];
