export default function BrandLogo({ size = 34, className = '' }) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <rect width="40" height="40" rx="10" fill="#171512" />
      <rect x="1.5" y="1.5" width="37" height="37" rx="8.5" stroke="#2e2a25" strokeWidth="1" />
      {/* Phố Hiến / Văn Miếu Xích Đằng stylized heritage arch */}
      <path
        d="M9 17.5C12.5 14.5 16.5 13 20 11.5C23.5 13 27.5 14.5 31 17.5"
        stroke="#faf9f6"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M12.5 26.5V19.5C12.5 16.9 15.86 15.5 20 15.5C24.14 15.5 27.5 16.9 27.5 19.5V26.5"
        stroke="#faf9f6"
        strokeWidth="1.9"
        strokeLinecap="round"
      />
      {/* Red River to Sea horizon arc */}
      <path
        d="M8.5 29.2C13 26.8 16.8 31.2 21.4 28.8C25.2 26.8 28.1 28.6 31.5 27.4"
        stroke="#faf9f6"
        strokeWidth="1.75"
        strokeLinecap="round"
        opacity="0.88"
      />
      {/* Son Phố Hiến cartographic beacon */}
      <circle cx="20" cy="21.5" r="3" fill="#b9311e" />
      <circle cx="20" cy="21.5" r="5" stroke="#b9311e" strokeWidth="1" opacity="0.45" />
    </svg>
  )
}
