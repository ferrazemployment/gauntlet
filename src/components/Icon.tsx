const paths = {
  cameraReset: "M4 8h3l2-3h6l2 3h3v10H4ZM12 9a3 3 0 1 0 3 3M15 9v3h-3",
  guide: "M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14",
  pause: "M9 5v14m6-14v14",
  play: "M7 4l12 8-12 8Z",
  assembly: "M12 2 2 7l10 5 10-5Z M2 12l10 5 10-5 M2 17l10 5 10-5",
  auto: "M20 8a9 9 0 0 0-16 0M20 3v5h-5M4 16a9 9 0 0 0 16 0M4 21v-5h5",
  reset: "M4 10a8 8 0 1 1 2 8M4 4v6h6",
  close: "M5 5l14 14M19 5 5 19",
  mouse: "M5 9a7 7 0 1 1 14 0v6a7 7 0 1 1-14 0ZM12 6v4",
  stars: "M10 4l2.1 6L18 12l-5.9 2L10 20l-2-6-6-2 6-2ZM19 2v6M16 5h6",
};
export function Icon({ name }: { name: keyof typeof paths }) {
  return (
    <svg
      width="19"
      height="19"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={name === "pause" ? 2.8 : 1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d={paths[name]} />
    </svg>
  );
}
export function Mark() {
  return (
    <svg
      width="35"
      height="39"
      viewBox="0 0 36 40"
      fill="none"
      stroke="#ebc279"
      strokeWidth="1.6"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d="M3 11 18 2l15 9v17l-15 10-15-10Z M3 11l15 23 15-23M3 11l9 4 6-8 6 8 9-4M12 15l6 19 6-19" />
      <path fill="#ffdb8c" stroke="none" d="m18 12 3 5-3 8-3-8Z" />
    </svg>
  );
}
