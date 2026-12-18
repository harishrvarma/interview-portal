import { useState, useRef, useEffect } from "react";
import { NavLink, useNavigate, useLocation } from "react-router-dom";
import * as LucideIcons from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import Button from "@/components/backend/core/Button";
import Icon from "@/components/backend/core/Icon";
import { callApi } from "@/lib/api";
import cccLogo from "@/assets/images/ccc-logo.svg";

const getAllMenuLinks = (items) => {
  let links = [];
  if (!items) return links;
  items.forEach(item => {
    if (item.menu_type === 'LINK' && item.route_path) {
      links.push(item.route_path);
    }
    if (item.menu_type === 'FOLDER' && item.subMenus) {
      links.push(...getAllMenuLinks(item.subMenus));
    }
  });
  return links;
};

const getActiveMenuRoute = (menuLinks, currentPath) => {
  let activeLink = null;
  let maxLength = -1;
  for (const link of menuLinks) {
    if (currentPath === link || currentPath.startsWith(link + '/')) {
      if (link.length > maxLength) {
        maxLength = link.length;
        activeLink = link;
      }
    }
  }
  return activeLink;
};

const isMenuItemActive = (item, activeMenuRoute) => {
  if (!activeMenuRoute) return false;
  if (item.route_path && item.route_path === activeMenuRoute) {
    return true;
  }
  return item.subMenus?.some(sub => isMenuItemActive(sub, activeMenuRoute)) || false;
};

function NavbarMenuItem({ item, isTopLevel, openMenuId, setOpenMenuId, closeAll, activeMenuRoute }) {
  const [isHovered, setIsHovered] = useState(false);
  const isActive = isMenuItemActive(item, activeMenuRoute);
  const hasChildren = item.subMenus && item.subMenus.length > 0;
  const isFolder = item.menu_type?.toUpperCase() === "FOLDER";
  const isClickable = !isFolder && !!item.route_path;

  let MenuIconComponent = null;
  const iconName = item.icon_class || item.icon;
  if (iconName && iconName !== "0" && iconName !== 0 && iconName !== "0.00") {
    MenuIconComponent = LucideIcons[iconName];
    if (!MenuIconComponent) {
      const pascalCaseName = String(iconName)
        .split(/[-_\s]+/)
        .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
        .join("");
      MenuIconComponent = LucideIcons[pascalCaseName] || null;
    }
  }

  if (isTopLevel) {
    if (hasChildren) {
      const isOpen = openMenuId === item.menu_id;
      return (
        <li
          className="relative"
          onMouseEnter={() => setOpenMenuId(item.menu_id)}
          onMouseLeave={closeAll}
        >
          {isClickable ? (
            <NavLink
              to={item.route_path}
              className={() =>
                `flex items-center gap-1.5 rounded px-4 py-2 text-sm font-medium transition-colors ${isActive ? "bg-orange-500 text-white" : "text-gray-300 hover:bg-gray-700 hover:text-white"
                }`
              }
            >
              {MenuIconComponent && <Icon icon={MenuIconComponent} className="h-4 w-4 shrink-0" />}
              <span>{item.title}</span>
              <svg className={`h-3.5 w-3.5 transition-transform ${isOpen ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
              </svg>
            </NavLink>
          ) : (
            <button
              type="button"
              onClick={() => setOpenMenuId(prev => prev === item.menu_id ? null : item.menu_id)}
              className={`flex items-center gap-1.5 rounded px-4 py-2 text-sm font-medium transition-colors ${isActive ? "bg-orange-500 text-white" : "text-gray-300 hover:bg-gray-700 hover:text-white"
                }`}
            >
              {MenuIconComponent && <Icon icon={MenuIconComponent} className="h-4 w-4 shrink-0" />}
              <span>{item.title}</span>
              <svg className={`h-3.5 w-3.5 transition-transform ${isOpen ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
              </svg>
            </button>
          )}

          {isOpen && (
            <ul className="absolute left-0 top-full z-50 pt-1 min-w-[240px]">
              <div className="rounded border border-gray-700 bg-gray-800 py-1 shadow-lg">
                {item.subMenus.map(sub => (
                  <NavbarMenuItem
                    key={sub.menu_id}
                    item={sub}
                    isTopLevel={false}
                    openMenuId={openMenuId}
                    setOpenMenuId={setOpenMenuId}
                    closeAll={closeAll}
                    activeMenuRoute={activeMenuRoute}
                  />
                ))}
              </div>
            </ul>
          )}
        </li>
      );
    } else {
      // Top-level without children
      return (
        <li>
          {isClickable ? (
            <NavLink
              to={item.route_path}
              className={() =>
                `flex items-center gap-1.5 rounded px-4 py-2 text-sm font-medium transition-colors ${isActive ? "bg-orange-500 text-white" : "text-gray-300 hover:bg-gray-700 hover:text-white"
                }`
              }
            >
              {MenuIconComponent && <Icon icon={MenuIconComponent} className="h-4 w-4 shrink-0" />}
              <span>{item.title}</span>
            </NavLink>
          ) : (
            <span
              className={`inline-flex items-center gap-1.5 rounded px-4 py-2 text-sm font-medium text-gray-300 cursor-default select-none`}
            >
              {MenuIconComponent && <Icon icon={MenuIconComponent} className="h-4 w-4 shrink-0" />}
              <span>{item.title}</span>
            </span>
          )}
        </li>
      );
    }
  } else {
    // Sub-level (isTopLevel === false)
    return (
      <li
        className="relative"
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
      >
        {isClickable ? (
          <NavLink
            to={item.route_path}
            onClick={closeAll}
            className={() =>
              `flex w-full items-center justify-between px-4 py-2 text-sm text-left transition-colors ${isActive ? "bg-orange-500 text-white" : "text-gray-300 hover:bg-gray-700 hover:text-white"
              }`
            }
          >
            <span className="flex items-center gap-2 underline decoration-gray-500/50 hover:decoration-white underline-offset-4">
              {MenuIconComponent && <Icon icon={MenuIconComponent} className="h-4 w-4 shrink-0" />}
              <span>{item.title}</span>
            </span>
            {hasChildren && (
              <svg className="h-3.5 w-3.5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
              </svg>
            )}
          </NavLink>
        ) : (
          <div
            className={`flex w-full items-center justify-between px-4 py-2 text-sm text-left transition-colors cursor-default select-none ${isActive || isHovered ? "bg-gray-700 text-white" : "text-gray-300 hover:bg-gray-700 hover:text-white"
              }`}
          >
            <span className="flex items-center gap-2">
              {MenuIconComponent && <Icon icon={MenuIconComponent} className="h-4 w-4 shrink-0" />}
              <span>{item.title}</span>
            </span>
            {hasChildren && (
              <svg className="h-3.5 w-3.5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
              </svg>
            )}
          </div>
        )}

        {isHovered && hasChildren && (
          <ul className="absolute left-full top-0 z-50 pl-0.5 min-w-[240px]">
            <div className="rounded border border-gray-700 bg-gray-800 py-1 shadow-lg">
              {item.subMenus.map(sub => (
                <NavbarMenuItem
                  key={sub.menu_id}
                  item={sub}
                  isTopLevel={false}
                  openMenuId={openMenuId}
                  setOpenMenuId={setOpenMenuId}
                  closeAll={closeAll}
                  activeMenuRoute={activeMenuRoute}
                />
              ))}
            </div>
          </ul>
        )}
      </li>
    );
  }
}

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [menus, setMenus] = useState([]);
  const [openMenuId, setOpenMenuId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loggingOut, setLoggingOut] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    let active = true;
    const fetchMenus = async () => {
      try {
        const res = await callApi("/menus");
        if (res.success && active) {
          setMenus(res.data || []);
        }
      } catch (err) {
        console.error("Failed to load menus dynamically:", err);
      } finally {
        if (active) setLoading(false);
      }
    };
    fetchMenus();

    const handleMenuUpdate = () => {
      fetchMenus();
    };
    window.addEventListener('menu-updated', handleMenuUpdate);

    const handler = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpenMenuId(null);
      }
    };
    document.addEventListener('mousedown', handler);

    return () => {
      active = false;
      window.removeEventListener('menu-updated', handleMenuUpdate);
      document.removeEventListener('mousedown', handler);
    };
  }, []);

  const handleLogout = async () => {
    setLoggingOut(true);
    await logout();
    navigate("/admin/login");
  };

  const menuLinks = getAllMenuLinks(menus);
  const activeMenuRoute = getActiveMenuRoute(menuLinks, location.pathname);

  return (
    <nav className="bg-gray-900 text-white shadow-md">
      <div className="flex w-full items-center justify-between px-6 py-3">
        <div className="flex items-center">
          <img
            src={cccLogo}
            alt="Logo"
            style={{ width: "180px", height: "53px" }}
            className="object-contain"
          />
        </div>

        {!loading && (
          <ul ref={containerRef} className="flex items-center gap-1">
            {menus.map(menu => (
              <NavbarMenuItem
                key={menu.menu_id}
                item={menu}
                isTopLevel={true}
                openMenuId={openMenuId}
                setOpenMenuId={setOpenMenuId}
                closeAll={() => setOpenMenuId(null)}
                activeMenuRoute={activeMenuRoute}
              />
            ))}
          </ul>
        )}

        <div className="flex items-center gap-4">
          <div className="flex flex-col text-right">
            <span className="font-semibold text-white text-sm leading-tight">
              {user?.first_name && user?.last_name ? `${user.first_name} ${user.last_name}` : (user?.name || "Admin")}
            </span>
            <span className="text-xs text-gray-400 mt-0.5 leading-tight">{user?.email}</span>
          </div>
          <button
            type="button"
            disabled={loggingOut}
            onClick={handleLogout}
            title="Logout"
            className="p-2 rounded-lg text-white hover:bg-gray-800 transition-colors flex items-center justify-center"
          >
            {loggingOut ? (
              <LucideIcons.Loader2 className="h-5 w-5 animate-spin" />
            ) : (
              <LucideIcons.LogOut className="h-5 w-5" />
            )}
          </button>
        </div>
      </div>
    </nav>
  );
}
