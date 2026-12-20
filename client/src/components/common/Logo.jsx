import { SITE_NAME, SITE_TAGLINE } from "@/utils/siteInfo";
import { cn } from "@/utils/cn";

/**
 * Text logo copied from the client's HTML prototype: a gold outlined "B" box next to the
 * company name, with the tagline in small capitals underneath.
 * `variant="light"` is for dark backgrounds (footer, admin sidebar).
 * `stackTagline` puts the tagline on two lines ("GLOBAL BRANDS" over "CANADIAN OPPORTUNITIES"), for narrow places like the footer.
 * Replace this component's body with an <img> when the client supplies a real logo.
 */
const Logo = ({ variant = "dark", showTagline = true, stackTagline = false, className }) => {
  const light = variant === "light";

  return (
    <span className={cn("inline-flex items-center gap-3", className)}>
      <span
        aria-hidden="true"
        className="grid h-[38px] w-[38px] shrink-0 place-items-center border border-[#b99a62] text-[1.6rem] leading-none text-[#b99a62]"
        style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}
      >
        B
      </span>
      <span className="flex flex-col">
        <span
          className={cn(
            "text-[0.86rem] font-extrabold leading-[1.15] tracking-[0.14em]",
            light ? "text-white" : "text-[#171814]"
          )}
        >
          {SITE_NAME}
        </span>
        {showTagline && (
          <span
            className={cn(
              "mt-[5px] whitespace-nowrap text-[0.5rem] font-semibold uppercase tracking-[0.08em] sm:text-[0.55rem] sm:tracking-[0.17em]",
              // One line needs room, so it is hidden on the narrowest phones; two lines always fit
              stackTagline ? "block leading-[1.5]" : "hidden min-[370px]:block leading-none",
              light ? "text-[#aaa99f]" : "text-[#77786f]"
            )}
          >
            {stackTagline
              ? SITE_TAGLINE.replace(/\.$/, "").split(". ").map((part) => <span key={part} className="block">{part}</span>)
              : SITE_TAGLINE.replace(/\.$/, "").replace(". ", " · ")}
          </span>
        )}
      </span>
    </span>
  );
};

export default Logo;
