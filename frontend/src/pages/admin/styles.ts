import type { CSSProperties } from "react";

export const table: CSSProperties = {
  width: "100%", borderCollapse: "collapse", fontSize: 14,
};
export const th: CSSProperties = {
  padding: "10px 12px", borderBottom: "2px solid #e8e8e8",
  textAlign: "left", fontWeight: 600, background: "#fafafa",
};
export const td: CSSProperties = {
  padding: "10px 12px", borderBottom: "1px solid #f0f0f0",
};
export const btnPrimary: CSSProperties = {
  padding: "6px 16px", background: "#1677ff", color: "#fff",
  border: "none", borderRadius: 4, cursor: "pointer", fontSize: 14,
};
export const btnDanger: CSSProperties = {
  ...btnPrimary, background: "#ff4d4f",
};
export const btnSecondary: CSSProperties = {
  ...btnPrimary, background: "#d9d9d9", color: "#333",
};
export const badge = (color: string): CSSProperties => ({
  display: "inline-block", padding: "2px 8px", borderRadius: 10,
  fontSize: 12, color: "#fff", background: color,
});
export const input: CSSProperties = {
  padding: "6px 10px", border: "1px solid #d9d9d9",
  borderRadius: 4, fontSize: 14, boxSizing: "border-box",
};
export const select: CSSProperties = { ...input };
export const formRow: CSSProperties = {
  display: "flex", gap: 12, alignItems: "center", marginBottom: 12,
};
export const heading: CSSProperties = { margin: "0 0 20px", fontSize: 22 };
export const card: CSSProperties = {
  background: "#fff", padding: 24, borderRadius: 8,
  boxShadow: "0 1px 4px rgba(0,0,0,0.08)", marginBottom: 20,
};
