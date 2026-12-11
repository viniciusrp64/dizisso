import type { SVGProps } from "react";
export function Icon({
  name,
  ...props
}: SVGProps<SVGSVGElement> & { name: string }) {
  const paths: Record<string, React.ReactNode> = {
    moon: (
      <>
        <path d="M20.7 13.1A8.7 8.7 0 0 1 10.9 3.3 9 9 0 1 0 20.7 13.1Z" />
        <path d="m17 3 .6 1.4L19 5l-1.4.6L17 7l-.6-1.4L15 5l1.4-.6Z" />
      </>
    ),
    users: (
      <>
        <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2m20 0v-2a4 4 0 0 0-3-3.9" />
        <circle cx="9" cy="7" r="4" />
        <path d="M16 3.1a4 4 0 0 1 0 7.8" />
      </>
    ),
    board: (
      <>
        <rect x="3" y="3" width="18" height="18" rx="5" />
        <path d="M7 8h6a3 3 0 0 1 0 6h-2a3 3 0 0 0 0 6" />
        <circle cx="7" cy="8" r="1" />
      </>
    ),
    cards: (
      <>
        <rect x="8" y="3" width="12" height="17" rx="3" />
        <path d="m6 5-3 1 3 15 9-2" />
        <path d="m14 8 .8 2.2L17 11l-2.2.8L14 14l-.8-2.2L11 11l2.2-.8Z" />
      </>
    ),
    chevronLeft: <path d="m14 6-6 6 6 6" />,
    chevronRight: <path d="m10 6 6 6-6 6" />,
    up: (
      <>
        <path d="m6 11 6-6 6 6M12 5v15" />
      </>
    ),
    check: <path d="m5 12 4 4L19 6" />,
    close: <path d="m6 6 12 12M18 6 6 18" />,
    more: (
      <>
        <circle cx="5" cy="12" r="1" />
        <circle cx="12" cy="12" r="1" />
        <circle cx="19" cy="12" r="1" />
      </>
    ),
    copy: (
      <>
        <rect x="8" y="8" width="13" height="13" rx="3" />
        <path d="M16 8V4a1 1 0 0 0-1-1H4a1 1 0 0 0-1 1v11a1 1 0 0 0 1 1h4" />
      </>
    ),
    volume: (
      <>
        <path d="m11 4-6 5H2v6h3l6 5Zm4 4a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14" />
      </>
    ),
    mute: (
      <>
        <path d="m11 4-6 5H2v6h3l6 5Zm5 5 6 6m0-6-6 6" />
      </>
    ),
    vibration: (
      <>
        <rect x="8" y="3" width="8" height="18" rx="2" />
        <path d="M3 8q2 4 0 8m18-8q-2 4 0 8" />
      </>
    ),
    eye: (
      <>
        <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7S2 12 2 12Z" />
        <circle cx="12" cy="12" r="3" />
      </>
    ),
    expand: (
      <>
        <path d="M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5" />
      </>
    ),
    help: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M9.5 9a2.5 2.5 0 1 1 4 2c-1 .6-1.5 1-1.5 2m0 3h.01" />
      </>
    ),
    wifi: (
      <>
        <path d="M2 8.8a16 16 0 0 1 20 0M5 12a11 11 0 0 1 14 0m-11 3a6 6 0 0 1 8 0" />
        <circle cx="12" cy="19" r=".6" />
      </>
    ),
    crown: (
      <>
        <path d="m2 6 5 4 5-7 5 7 5-4-3 13H5Z" />
        <path d="M6 22h12" />
      </>
    ),
    sparkle: (
      <>
        <path d="m12 3 2.4 6.6L21 12l-6.6 2.4L12 21l-2.4-6.6L3 12l6.6-2.4Z" />
      </>
    ),
    leave: (
      <>
        <path d="M9 4H4v16h5m4-12 4 4-4 4m-5-4h13" />
      </>
    ),
  };
  return (
    <svg
      viewBox="0 0 24 24"
      width="24"
      height="24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      {paths[name] ?? paths.sparkle}
    </svg>
  );
}
