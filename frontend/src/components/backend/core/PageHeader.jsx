import { Link } from "react-router-dom";
import { SlidersHorizontal, Columns2, ListChecks, Plus, Download } from "lucide-react";
import Button from "@/components/backend/core/Button";
import Icon from "@/components/backend/core/Icon";
import Tooltip from "@/components/backend/core/Tooltip";

export default function PageHeader({
  title,
  actionLabel,
  actionTo,
  onFilter,
  filterActive = false,
  onColumnSelector,
  columnSelectorActive = false,
  onMassAction,
  massActionActive = false,
  onDownload,
  showDownload = false,
  onSearch,
  onReset,
  actionOnClick,
  renderHeaderActions,
  extraActions,
}) {
  const hasPlusIcon = typeof actionLabel === "string" && actionLabel.startsWith("+");
  // Clean label strips any leading '+' and spaces
  const displayLabel = hasPlusIcon ? actionLabel.replace(/^\+\s*/, "") : actionLabel;

  return (
    <div className="mb-4 flex items-center justify-between border-b border-gray-200 pb-4">
      <h1 className="text-2xl font-bold text-gray-800">{title}</h1>

      <div className="flex items-center gap-2">
        {onColumnSelector && (
          <Tooltip label="Column Selector">
            <Button
              variant={columnSelectorActive ? "primary" : "ghost"}
              size="md"
              onClick={onColumnSelector}
              className="px-3"
            >
              <Icon icon={Columns2} />
            </Button>
          </Tooltip>
        )}

        {onFilter && (
          <Tooltip label="Filters">
            <Button
              variant={filterActive ? "primary" : "ghost"}
              size="md"
              onClick={onFilter}
              className="px-3"
            >
              <Icon icon={SlidersHorizontal} />
            </Button>
          </Tooltip>
        )}

        {onMassAction && (
          <Tooltip label="Mass Actions">
            <Button
              variant={massActionActive ? "primary" : "ghost"}
              size="md"
              onClick={onMassAction}
              className="px-3"
            >
              <Icon icon={ListChecks} />
            </Button>
          </Tooltip>
        )}

        {showDownload && onDownload && (
          <Tooltip label="Download CSV">
            <Button
              variant="ghost"
              size="md"
              onClick={onDownload}
              className="px-3"
            >
              <Icon icon={Download} />
            </Button>
          </Tooltip>
        )}

        {renderHeaderActions && renderHeaderActions()}
        {extraActions && extraActions.map((act, i) => (
          <Button
            key={i}
            variant={act.variant || "secondary"}
            size="md"
            onClick={act.onClick}
            className={act.className}
          >
            {act.label}
          </Button>
        ))}

        {actionLabel && (
          actionTo ? (
            <Link
              to={actionTo}
              className="inline-flex items-center gap-1.5 rounded bg-orange-500 px-4 py-2 text-sm font-medium text-white hover:bg-orange-600 transition-colors"
            >
              {hasPlusIcon && <Icon icon={Plus} size={16} />}
              {displayLabel}
            </Link>
          ) : (
            <Button
              variant="primary"
              size="md"
              onClick={actionOnClick}
              className="gap-1.5 font-semibold text-sm"
            >
              {hasPlusIcon && <Icon icon={Plus} size={16} />}
              {displayLabel}
            </Button>
          )
        )}
      </div>
    </div>
  );
}
