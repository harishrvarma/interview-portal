import { ArrowUpDown, ArrowUp, ArrowDown } from "lucide-react";
import Icon from "@/components/backend/core/Icon";

export default function SortIcon({ column, orderBy, sortOrder }) {
  if (orderBy !== column)
    return null;
  return sortOrder === "asc"
    ? <Icon icon={ArrowUp}   size={13} className="ml-1 inline text-orange-500 shrink-0" />
    : <Icon icon={ArrowDown} size={13} className="ml-1 inline text-orange-500 shrink-0" />;
}
