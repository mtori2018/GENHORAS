import React, { useState } from "react";
import { NavLink } from "react-router-dom";
import logo from "./logo.png";
import {
  FiPieChart,
  FiFileText,
  FiSettings,
  FiLogOut,
  FiUser,
  FiAlertTriangle,
  FiClock,
  FiBarChart2,
  FiMenu,
  FiX,
  FiChevronLeft,
  FiChevronRight,
} from "react-icons/fi";

const Sidebar = () => {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false); // inicia expandido, cambia a true si quieres pequeño

  // ✅ Tu estructura + "Vista General" preservada
  const navItems = [
    { type: "link", name: "Vista General", path: "/", icon: <FiPieChart /> },

    { type: "header", name: "ANÁLISIS" },
    { type: "link", name: "Riesgo Operacional", path: "/analisis/dotacion", icon: <FiAlertTriangle /> },
    { type: "link", name: "Análisis de Puntualidad", path: "/analisis/puntualidad", icon: <FiClock /> },
    { type: "link", name: "Horas Extras Autorizadas", path: "/analisis/horas-extras", icon: <FiBarChart2 /> },

    { type: "header", name: "HERRAMIENTAS" },
    { type: "link", name: "Reportes", path: "/reportes", icon: <FiFileText /> },
    { type: "link", name: "Configuración", path: "/configuracion", icon: <FiSettings /> },
  ];

  const toggleMobileMenu = () => setIsMobileMenuOpen(v => !v);
  const closeMobileMenu = () => setIsMobileMenuOpen(false);

  return (
    <>
      {/* Botón de menú móvil */}
      <button
        onClick={toggleMobileMenu}
        className="lg:hidden fixed top-4 left-4 z-50 p-2 bg-rosen-footer text-white rounded-lg shadow-lg"
        aria-label="Abrir menú"
      >
        {isMobileMenuOpen ? <FiX size={24} /> : <FiMenu size={24} />}
      </button>

      {/* Overlay móvil */}
      {isMobileMenuOpen && (
        <div
          className="lg:hidden fixed inset-0 bg-black bg-opacity-50 z-40"
          onClick={closeMobileMenu}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`
          bg-rosen-footer text-white flex flex-col h-screen
          fixed z-40 lg:relative lg:translate-x-0
          overflow-hidden
          /* móvil: slide con transform */
          w-64 ${isMobileMenuOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"}
          /* desktop: colapsa/expande por width */
          ${isCollapsed ? "lg:w-20" : "lg:w-64"}
          transition-[width,transform] duration-250 ease-out
        `}
        style={{ willChange: "width, transform" }}
      >
        {/* Botón colapsar/expandir (solo click en desktop) */}
        <button
          type="button"
          onClick={() => setIsCollapsed(v => !v)}
          aria-label={isCollapsed ? "Expandir" : "Colapsar"}
          className="hidden lg:flex items-center justify-center absolute top-3 right-2 h-8 w-8 rounded-md
                     bg-white/10 text-white hover:bg-white/20 transition-colors focus:outline-none"
        >
          {isCollapsed ? <FiChevronRight /> : <FiChevronLeft />}
        </button>

        {/* Logo */}
        <div className={`${isCollapsed ? "p-3" : "p-10"} border-b border-rosen-gray-60 transition-[padding] duration-250`}>
          <div className="flex w-full items-center">
            <div className="flex-1 flex justify-center">
              <img
                src={logo}
                alt="Logo Rosen"
                className="block object-contain select-none transition-[max-width,height] duration-250"
                style={{ height: isCollapsed ? 32 : 40, width: "auto", maxWidth: isCollapsed ? 56 : 160 }}
                draggable={false}
              />
            </div>
          </div>
        </div>

        {/* Navegación Principal con Grupos */}
        <nav
          className={`
            flex-grow p-4 space-y-1 min-h-0
            overflow-y-auto
            [scrollbar-width:none]           /* Firefox: oculta barra */
            [&::-webkit-scrollbar]:hidden    /* WebKit: oculta barra */
          `}
        >
          {navItems.map((item, index) =>
            item.type === "header" ? (
              <h3
                key={`h-${index}`}
                className={`
                  px-4 pt-4 pb-1 text-xs rosen-medium uppercase text-rosen-gray-60 font-inter
                  ${isCollapsed ? "lg:hidden" : ""}
                `}
              >
                {item.name}
              </h3>
            ) : (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.path === "/"}
                onClick={closeMobileMenu}
                className={({ isActive }) =>
                  `
                  flex items-center gap-3 px-4 py-2.5 rounded-lg transition-colors duration-150 font-inter
                  ${isActive ? "bg-white text-rosen-black rosen-medium shadow-inner" : "text-white hover:bg-rosen-gray"}
                  ${isCollapsed ? "justify-center" : ""}
                  focus:outline-none
                  `
                }
              >
                <span className="text-lg">{item.icon}</span>
                <span className={`${isCollapsed ? "lg:hidden" : "block"}`}>{item.name}</span>
              </NavLink>
            )
          )}
        </nav>

        {/* Sección de Usuario y Logout */}
        <div className={`p-4 border-t border-rosen-gray-60 ${isCollapsed ? "space-y-2" : ""}`}>
          <div className={`flex items-center gap-3 px-4 py-2 cursor-pointer text-rosen-gray-60 font-inter ${isCollapsed ? "justify-center" : ""} hover:bg-rosen-gray rounded-lg`}>
            <FiUser className="text-xl" />
            <span className={`${isCollapsed ? "lg:hidden" : "block"}`}>Ejecutivo Rosen</span>
          </div>
          <div className={`flex items-center gap-3 px-4 py-2 cursor-pointer text-white hover:bg-rosen-gray rounded-lg mt-2 transition-colors font-inter ${isCollapsed ? "justify-center" : ""}`}>
            <FiLogOut className="text-xl" />
            <span className={`${isCollapsed ? "lg:hidden" : "block"}`}>Cerrar Sesión</span>
          </div>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
