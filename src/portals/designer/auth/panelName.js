export function readPanelName() {
  try {
    return sessionStorage.getItem("designerPanelName") || "";
  } catch {
    return "";
  }
}
