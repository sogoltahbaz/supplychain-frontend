import React from "react";
import { Navigate } from "react-router-dom";

export const RequireNoRole = ({ children }) => {
  const role = localStorage.getItem("userRole");
  if (role && role !== "NO_ROLE") return <Navigate to="/dashboard" replace />;
  return children;
};

export const RequireRole = ({ children }) => {
  const role = localStorage.getItem("userRole");
  if (!role || role === "NO_ROLE") return <Navigate to="/select-role" replace />;
  return children;
};
