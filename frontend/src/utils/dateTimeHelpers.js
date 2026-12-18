export function formatDatetimeLocal(dateStr) {
  if (!dateStr) return "";
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return "";
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function combineDateTime(date, timeStr) {
  if (!date) return "";
  const pad = (n) => String(n).padStart(2, "0");
  const time = timeStr || "00:00";
  const [hours, minutes] = time.split(":");
  const year = date.getFullYear();
  const month = pad(date.getMonth() + 1);
  const day = pad(date.getDate());
  return `${year}-${month}-${day}T${pad(hours)}:${pad(minutes)}`;
}

export function extractTime(valueStr) {
  if (!valueStr) return "00:00";
  const tIndex = valueStr.indexOf("T");
  if (tIndex === -1) return "00:00";
  return valueStr.substring(tIndex + 1, tIndex + 6); // returns "HH:mm"
}

export function formatTimeToAMPM(timeStr) {
  if (!timeStr) return "";
  const [hoursStr, minutesStr] = timeStr.split(":");
  const hours = parseInt(hoursStr, 10);
  const minutes = parseInt(minutesStr, 10);
  if (isNaN(hours) || isNaN(minutes)) return "";
  const period = hours >= 12 ? "PM" : "AM";
  const hours12 = hours % 12 === 0 ? 12 : hours % 12;
  return `${String(hours12).padStart(2, "0")}:${String(minutes).padStart(2, "0")} ${period}`;
}
