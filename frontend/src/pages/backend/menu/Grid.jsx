import { useState, useEffect, useMemo, useCallback } from "react";
import { UncontrolledTreeEnvironment, Tree, StaticTreeDataProvider } from "react-complex-tree";
import { EntityConfigProvider, useEntityConfig } from "@/context/EntityConfigContext";
import { useFlash } from "@/context/FlashContext";
import { callApi } from "@/lib/api";
import { encryptValue } from "@/utils/crypto";
import MenuForm from "@/components/backend/menu/Form";
import PageHeader from "@/components/backend/core/PageHeader";
import Spinner from "@/components/backend/core/Spinner";
import Button from "@/components/backend/core/Button";
import ConfirmModal from "@/components/backend/core/ConfirmModal";
import { Folder, Link as LinkIcon, Plus, Trash2, FolderPlus } from "lucide-react";
import 'react-complex-tree/lib/style-modern.css';

function MenuTreeInner() {
  const { entityName } = useEntityConfig();
  const { showFlash } = useFlash();

  const [menus, setMenus] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Selected / Editing state
  const [selectedMenuId, setSelectedMenuId] = useState(null);
  const [isCreating, setIsCreating] = useState(false);
  const [defaultParentId, setDefaultParentId] = useState(null);

  // View state for react-complex-tree
  const [viewState, setViewState] = useState({
    'menu-tree': {
      focusedItem: undefined,
      selectedItems: [],
      expandedItems: []
    }
  });

  // Delete modal state
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleting, setDeleting] = useState(false);

  // Fetch all menus unpaginated
  const fetchMenus = useCallback(async () => {
    try {
      setLoading(true);
      const res = await callApi("/menus/list?limit=1000&sort_by=position&sort_dir=ASC", {
        method: "POST",
        body: {}
      });
      console.log("fetchMenus raw response:", res);
      const rows = res.data?.grid_rows || [];
      console.log("fetchMenus mapped rows:", rows);
      setMenus(rows);
    } catch (err) {
      console.error("fetchMenus error:", err);
      showFlash("error", err.message || "Failed to fetch menus.");
    } finally {
      setLoading(false);
    }
  }, [showFlash]);

  useEffect(() => {
    fetchMenus();
  }, [fetchMenus]);

  // Construct flat index structure for react-complex-tree
  const treeItems = useMemo(() => {
    const items = {
      root: {
        index: "root",
        isFolder: true,
        children: [],
        data: "Root"
      }
    };

    // Sort menus by position to ensure correct children list order
    const sorted = [...menus].sort((a, b) => Number(a.position || 0) - Number(b.position || 0));

    // Initialize all menu items
    sorted.forEach(m => {
      items[String(m.id)] = {
        index: String(m.id),
        isFolder: m.menu_type === "FOLDER",
        children: [],
        data: m.title,
        menu: m
      };
    });

    // Populate children lists and automatically resolve FOLDER status
    sorted.forEach(m => {
      const parentId = m.parent_id ? String(m.parent_id) : "root";
      if (items[parentId]) {
        items[parentId].children.push(String(m.id));
        if (parentId !== "root") {
          items[parentId].isFolder = true;
        }
      } else {
        items["root"].children.push(String(m.id));
      }
    });

    return items;
  }, [menus]);

  const dataProvider = useMemo(() => {
    return new StaticTreeDataProvider(treeItems, (item, newName) => ({ ...item, data: newName }));
  }, [treeItems]);

  const handleDrop = async (draggedItems, target) => {
    if (!draggedItems || draggedItems.length === 0) return;
    const draggedItem = draggedItems[0];
    const menuId = draggedItem.index;

    // Avoid dropping onto itself
    if (String(target.targetItem) === String(menuId)) return;

    let newParentId = null;
    let targetParentKey = "root";
    let index = 0;

    if (target.targetType === "root") {
      newParentId = null;
      targetParentKey = "root";
      const siblings = treeItems["root"].children.filter(id => id !== menuId);
      index = siblings.length;
    } else if (target.targetType === "item") {
      newParentId = target.targetItem === "root" ? null : parseInt(target.targetItem);
      targetParentKey = String(target.targetItem);
      const siblings = (treeItems[targetParentKey]?.children || []).filter(id => id !== menuId);
      index = siblings.length;
    } else if (target.targetType === "between-items") {
      newParentId = target.parentItem === "root" ? null : parseInt(target.parentItem);
      targetParentKey = String(target.parentItem);
      index = target.childIndex;
    }

    const parentNode = treeItems[targetParentKey];
    if (!parentNode) return;

    // Exclude the dragged node from parent's children (if already present) to find correct siblings
    const siblings = (parentNode.children || []).filter(id => id !== menuId);
    const siblingMenus = siblings.map(id => treeItems[id]?.menu).filter(Boolean);

    // Compute new position based on drop index
    let newPosition = 0.00;

    if (siblingMenus.length === 0) {
      newPosition = 1.00;
    } else if (index === 0) {
      const firstPos = parseFloat(siblingMenus[0].position || 0);
      newPosition = firstPos - 1.00;
    } else if (index >= siblingMenus.length) {
      const lastPos = parseFloat(siblingMenus[siblingMenus.length - 1].position || 0);
      newPosition = lastPos + 1.00;
    } else {
      const prevPos = parseFloat(siblingMenus[index - 1].position || 0);
      const nextPos = parseFloat(siblingMenus[index].position || 0);
      newPosition = (prevPos + nextPos) / 2.00;
    }

    try {
      const encryptedId = encryptValue(String(menuId));
      const response = await callApi(`/menus/${encryptedId}`, {
        method: "PUT",
        body: {
          parent_id: newParentId,
          position: parseFloat(newPosition.toFixed(2))
        }
      });
      showFlash("success", response.message || "Menu reordered successfully.");
      
      // Notify navigation to refresh instantly
      window.dispatchEvent(new CustomEvent('menu-updated'));

      // Auto-expand the target parent so we can see the dropped item
      if (newParentId) {
        setViewState(prev => ({
          ...prev,
          "menu-tree": {
            ...prev["menu-tree"],
            expandedItems: Array.from(new Set([...(prev["menu-tree"]?.expandedItems || []), String(newParentId)]))
          }
        }));
      }
      
      fetchMenus();
    } catch (err) {
      showFlash("error", err.message || "Failed to update hierarchy.");
    }
  };

  // Add Root Menu Button Trigger
  const handleAddRoot = () => {
    setSelectedMenuId(null);
    setDefaultParentId(null);
    setIsCreating(true);
    setViewState(prev => ({
      ...prev,
      "menu-tree": {
        ...prev["menu-tree"],
        selectedItems: []
      }
    }));
  };

  // Add Submenu Button Trigger
  const handleAddSubmenu = () => {
    if (!selectedMenuId) return;
    setDefaultParentId(selectedMenuId);
    setSelectedMenuId(null);
    setIsCreating(true);
    setViewState(prev => ({
      ...prev,
      "menu-tree": {
        ...prev["menu-tree"],
        selectedItems: []
      }
    }));
  };

  // Handle Menu Deletion
  const handleDeleteClick = () => {
    if (selectedMenuId) {
      setShowDeleteModal(true);
    }
  };

  const handleConfirmDelete = async () => {
    try {
      setDeleting(true);
      const encryptedId = encryptValue(String(selectedMenuId));
      const res = await callApi(`/menus/${encryptedId}`, { method: "DELETE" });
      showFlash("success", res.message || "Menu deleted successfully.");
      window.dispatchEvent(new CustomEvent('menu-updated'));
      setSelectedMenuId(null);
      setShowDeleteModal(false);
      fetchMenus();
    } catch (err) {
      showFlash("error", err.message || "Failed to delete menu.");
    } finally {
      setDeleting(false);
    }
  };

  // Form close & save success handlers
  const handleFormClose = () => {
    setSelectedMenuId(null);
    setIsCreating(false);
    setDefaultParentId(null);
  };

  const handleFormSuccess = () => {
    window.dispatchEvent(new CustomEvent('menu-updated'));
    fetchMenus();
    setSelectedMenuId(null);
    setIsCreating(false);
    setDefaultParentId(null);
  };

  const handleIdChange = (newEncryptedId) => {
    window.dispatchEvent(new CustomEvent('menu-updated'));
    setIsCreating(false);
    fetchMenus();
  };

  if (loading && menus.length === 0) {
    return (
      <div className="flex h-screen items-center justify-center bg-gray-50">
        <Spinner />
      </div>
    );
  }

  return (
    <div className="flex flex-col p-4 bg-white border border-gray-200 rounded-lg shadow-sm">
      <PageHeader title={entityName || "Manage Menus"} />

      {/* Main split screen layout */}
      <div className="flex gap-4 items-start">
        
        {/* LEFT PANEL: Menu Tree Hierarchy */}
        <div className="flex flex-col w-80 bg-white border border-gray-200 rounded-lg shadow-sm flex-shrink-0">
          
          {/* Actions Header */}
          <div className="p-4 border-b border-gray-100 flex flex-col gap-2">
            <h3 className="text-sm font-semibold text-gray-700">Hierarchy</h3>
            
            <div className="flex gap-2">
              <Button
                variant="primary"
                size="sm"
                onClick={handleAddRoot}
                className="flex-1 flex items-center justify-center gap-1 text-[11px] font-semibold px-2 py-1.5 rounded-md"
              >
                <Plus className="w-3.5 h-3.5" />
                Root
              </Button>
              
              <Button
                variant="outline"
                size="sm"
                onClick={handleAddSubmenu}
                disabled={!selectedMenuId}
                className="flex-1 flex items-center justify-center gap-1 text-[11px] font-semibold px-2 py-1.5 rounded-md border-gray-300 hover:bg-gray-50 disabled:opacity-50"
              >
                <FolderPlus className="w-3.5 h-3.5" />
                Submenu
              </Button>

              <Button
                variant="danger"
                size="sm"
                onClick={handleDeleteClick}
                disabled={!selectedMenuId}
                className="flex items-center justify-center gap-1 p-2 rounded-md hover:bg-red-50 disabled:opacity-50"
                title="Delete Selected"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </Button>
            </div>
          </div>

          {/* Tree Container (natural height) */}
          <div className="p-4">
            {menus.length === 0 ? (
              <div className="text-center py-8 text-sm text-gray-400">
                No menus found. Click "Root" to add one.
              </div>
            ) : (
              <UncontrolledTreeEnvironment
                dataProvider={dataProvider}
                getItemTitle={(item) => item.data}
                viewState={viewState}
                onViewStateChange={(newViewState) => {
                  setViewState(prev => ({ ...prev, ...newViewState }));
                }}
                onFocusItem={(item) => {
                  setViewState(prev => ({
                    ...prev,
                    "menu-tree": {
                      ...prev["menu-tree"],
                      focusedItem: item.index
                    }
                  }));
                }}
                onSelectItems={(items) => {
                  setViewState(prev => ({
                    ...prev,
                    "menu-tree": {
                      ...prev["menu-tree"],
                      selectedItems: items
                    }
                  }));
                  if (items.length > 0) {
                    setSelectedMenuId(items[0]);
                    setIsCreating(false);
                  } else {
                    setSelectedMenuId(null);
                  }
                }}
                canDragAndDrop={true}
                canDropOnFolder={true}
                canReorderItems={true}
                onDrop={handleDrop}
                renderItem={({ item, depth, children, title, context, arrow }) => {
                  const isSelected = context.isSelected;
                  const isExpanded = context.isExpanded;
                  const hasChildren = item.isFolder || (item.children && item.children.length > 0);
                  const isActive = item.menu?.is_active === 1;

                  return (
                    <li {...context.itemContainerWithChildrenProps} className="list-none my-0.5">
                      <div
                        {...context.itemContainerWithoutChildrenProps}
                        {...context.interactiveElementProps}
                        className={`
                          flex items-center px-2.5 py-1.5 rounded-md transition-all cursor-pointer select-none group border-l-2
                          ${isSelected 
                            ? 'bg-orange-50/70 border-orange-500 text-orange-600 font-semibold pl-2' 
                            : 'border-transparent text-gray-700 hover:bg-gray-50/80'
                          }
                          ${!isActive ? 'text-gray-400 bg-gray-50 border-dashed border border-gray-200' : ''}
                        `}
                      >
                        {/* Spacing for indentation depth */}
                        <div style={{ width: `${depth * 14}px` }} className="flex-shrink-0" />

                        {/* Expand/Collapse Arrow */}
                        <div className="w-5 h-5 flex items-center justify-center mr-0.5 text-gray-400 hover:text-gray-600">
                          {hasChildren ? (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                if (isExpanded) {
                                  context.onCollapse();
                                } else {
                                  context.onExpand();
                                }
                              }}
                              className="focus:outline-none flex items-center justify-center w-full h-full"
                            >
                              <span className="text-[10px] transform transition-transform duration-200">
                                {isExpanded ? "▼" : "▶"}
                              </span>
                            </button>
                          ) : (
                            <span className="w-1.5 h-1.5 rounded-full bg-gray-300 ml-0.5" />
                          )}
                        </div>

                        {/* Custom visual icons depending on type */}
                        <span className="mr-2 text-gray-400 group-hover:text-orange-500 flex-shrink-0">
                          {item.isFolder ? (
                            <Folder className="w-4 h-4 fill-gray-100" />
                          ) : (
                            <LinkIcon className="w-4 h-4" />
                          )}
                        </span>

                        {/* Title */}
                        <span className={`flex-grow truncate text-sm leading-normal ${
                          depth === 0 ? "font-bold text-gray-900" : depth === 1 ? "font-medium text-gray-800" : "font-normal text-gray-700"
                        }`}>
                          {title}
                        </span>

                        {/* Active/Draft Indicator */}
                        {!isActive && (
                          <span className="text-[8px] tracking-wide uppercase bg-gray-100 text-gray-400 px-1 py-0.5 rounded font-bold">
                            Draft
                          </span>
                        )}
                      </div>
                      {isExpanded && (
                        <ul {...context.itemChildrenListProps} className="m-0 p-0">
                          {children}
                        </ul>
                      )}
                    </li>
                  );
                }}
              >
                <Tree treeId="menu-tree" rootItem="root" />
              </UncontrolledTreeEnvironment>
            )}
          </div>
        </div>

        {/* RIGHT PANEL: Form Editor Container */}
        <div className="flex-grow bg-white border border-gray-200 rounded-lg shadow-sm">
          {selectedMenuId || isCreating ? (
            <div className="p-6">
              <MenuForm
                id={selectedMenuId ? encryptValue(String(selectedMenuId)) : undefined}
                isCreate={isCreating}
                defaultParentId={defaultParentId}
                onClose={handleFormClose}
                onSuccess={handleFormSuccess}
                onIdChange={handleIdChange}
              />
            </div>
          ) : (
            <div className="flex-grow flex flex-col items-center justify-center p-8 text-center bg-gray-50/50">
              <div className="w-16 h-16 bg-gray-100 text-gray-400 rounded-full flex items-center justify-center mb-4">
                <Folder className="w-8 h-8" />
              </div>
              <h3 className="text-base font-semibold text-gray-800 mb-1">No Menu Selected</h3>
              <p className="text-xs text-gray-500 max-w-sm mb-4">
                Select a menu item from the tree on the left to edit it, or create a new menu at the root or as a submenu.
              </p>
              
              {/* Fallback buttons list */}
              {menus.length > 0 && (
                <div className="mb-6 max-w-md">
                  <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2">Quick Access List</p>
                  <div className="flex flex-wrap gap-1.5 justify-center max-h-[120px] overflow-y-auto p-1 bg-gray-100/50 rounded-md">
                    {menus.map(m => (
                      <button
                        key={m.id}
                        onClick={() => {
                          setSelectedMenuId(m.id);
                          setIsCreating(false);
                          // Sync selection to tree viewState so it highlights it
                          setViewState(prev => ({
                            ...prev,
                            "menu-tree": {
                              ...prev["menu-tree"],
                              selectedItems: [String(m.id)]
                            }
                          }));
                        }}
                        className="px-2 py-1 bg-white border border-gray-200 rounded text-[10px] hover:border-orange-500 hover:text-orange-600 transition-colors shadow-sm text-gray-700"
                      >
                        {m.title}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex gap-3">
                <Button variant="primary" size="sm" onClick={handleAddRoot} className="text-xs font-semibold px-4 py-2">
                  <Plus className="w-4 h-4 mr-1.5" /> Add Root Menu
                </Button>
              </div>
            </div>
          )}
        </div>

      </div>

      {/* Confirmation modal for deletions */}
      <ConfirmModal
        show={showDeleteModal}
        title="Delete Menu"
        message="Are you sure you want to delete this menu? This action cannot be undone and will fail if the menu has nested submenus."
        confirmLabel={deleting ? "Deleting..." : "Delete"}
        onConfirm={handleConfirmDelete}
        onCancel={() => setShowDeleteModal(false)}
      />
    </div>
  );
}

function MenuTreeLoader() {
  const { loading: configLoading } = useEntityConfig();
  if (configLoading) return <Spinner />;
  return <MenuTreeInner />;
}

export default function MenuGrid() {
  return (
    <EntityConfigProvider entityCode="menu">
      <MenuTreeLoader />
    </EntityConfigProvider>
  );
}
