import Image from "next/image";

type BrandLogoProps = {
  showTagline?: boolean;
};

export default function BrandLogo({ showTagline = false }: BrandLogoProps) {
  const logo = (
    <Image
      src="/brand/contemporaneo-navbar.png"
      alt=""
      width={1128}
      height={340}
      sizes={showTagline ? "(min-width: 640px) 212px, 186px" : "(min-width: 1024px) 186px, (min-width: 640px) 160px, 146px"}
      loading="eager"
      className={showTagline ? "h-14 w-auto sm:h-16" : "h-auto w-[146px] sm:w-[160px] lg:w-[186px]"}
    />
  );

  if (!showTagline) return logo;

  return (
    <span className="inline-flex flex-col items-start">
      {logo}
      <span className="ml-12 mt-0.5 whitespace-nowrap text-[8px] font-semibold uppercase tracking-[0.08em] text-[#8d3f21] sm:text-[9px]">
        Música clásica. Experiencia contemporánea.
      </span>
    </span>
  );
}
