import { SideNav } from "../SideNav";

/** Sections of the back office. */
const SECTIONS = [
  { href: "/admin/users", label: "Users" },
  { href: "/admin/logs", label: "Logs" },
  { href: "/admin/compositions", label: "Compositions" },
];

export function AdminNav() {
  return <SideNav sections={SECTIONS} />;
}
