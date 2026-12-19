import { SITE_NAME, SITE_TAGLINE } from "@/utils/siteInfo";
import { cn } from "@/utils/cn";

/**
 * Text logo copied from the client's HTML prototype: a gold outlined "B" box next to the
 * company name, with the tagline in small capitals underneath.
 * `variant="light"` is for dark backgrounds (footer, admin sidebar).
 * Replace this component's body with an <img> when the client supplies a real logo.
 */
const Logo = ({ variant = "dark", showTagline = true, className }) => {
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
              "mt-[5px] hidden whitespace-nowrap min-[370px]:block text-[0.5rem] font-semibold uppercase leading-none tracking-[0.08em] sm:text-[0.55rem] sm:tracking-[0.17em]",
              light ? "text-[#aaa99f]" : "text-[#77786f]"
            )}
          >
            {SITE_TAGLINE.replace(/\.$/, "").replace(". ", " · ")}
          </span>
        )}
      </span>
    </span>
  );
};

export default Logo;
