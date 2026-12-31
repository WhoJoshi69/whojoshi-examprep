export function Brand() {
  return (
    <a
      href="#"
      className="flex items-center gap-2.5 rounded-lg font-semibold tracking-tight outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <img
        src={`${import.meta.env.BASE_URL}logo.png`}
        alt=""
        width={36}
        height={32}
      />
      WhoJoshi examprep
    </a>
  )
}
