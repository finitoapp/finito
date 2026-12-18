import { t } from "./i18n.ts"

export function LoadingState() {
  return (
    <div className="state" aria-busy="true">
      <svg
        className="spinner"
        width="40"
        height="40"
        viewBox="0 0 40 40"
        aria-hidden="true"
      >
        <circle
          cx="20"
          cy="20"
          r="16"
          fill="none"
          stroke="var(--raised)"
          strokeWidth="4"
        />
        <path
          d="M20 4 a16 16 0 0 1 16 16"
          fill="none"
          stroke="var(--primary)"
          strokeWidth="4"
          strokeLinecap="round"
        />
      </svg>
      <h1 className="title-md">{t("loading.title")}</h1>
      <p className="text muted lead">{t("loading.lead")}</p>
    </div>
  )
}
