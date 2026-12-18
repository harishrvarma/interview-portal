/**
 * Icon — thin wrapper around lucide-react icons.
 *
 * Usage:
 *   import { Pencil, Trash2 } from "lucide-react";
 *   <Icon icon={Pencil} />
 *   <Icon icon={Trash2} size={20} className="text-red-500" />
 *
 * Props:
 *   icon      – lucide-react icon component (required)
 *   size      – number, default 16
 *   className – extra tailwind classes
 */
export default function Icon({ icon: LucideIcon, size = 16, className = "" }) {
  return <LucideIcon size={size} className={className} />;
}
