import type { ExportFile } from "../../core/backup/fileTarget";

/** Downloads a file through a temporary object URL. */
export function downloadFile({ name, contents, type }: ExportFile): void {
  const url = URL.createObjectURL(new Blob([contents], { type }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  URL.revokeObjectURL(url);
}
