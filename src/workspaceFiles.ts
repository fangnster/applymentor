// Follow-up dates are calendar dates in the user's local timezone.
export function today(now = new Date()) {
  return new Date(now.getTime() - now.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);
}

export function download(name: string, data: Blob | string) {
  const type = name.endsWith(".json")
    ? "application/json"
    : "text/plain;charset=utf-8";
  const blob = data instanceof Blob ? data : new Blob([data], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 3000);
}

// Only transport is shared. Each workspace validates its own schema before
// asking for confirmation and writing anything to storage.
export async function readBackup(file: File, limit: number) {
  if (file.size > limit) throw Error("Backup too large");
  return JSON.parse(await file.text());
}
