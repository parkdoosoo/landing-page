const dateTimeFormat = new Intl.DateTimeFormat("ko-KR", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Seoul",
});

/** 서버 시간대와 관계없이 한국 시간으로 표시합니다. */
export function formatDateTime(date: Date) {
  return dateTimeFormat.format(date);
}
