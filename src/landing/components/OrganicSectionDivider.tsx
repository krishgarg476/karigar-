interface OrganicSectionDividerProps {
  topColor?: string;
  bottomColor?: string;
  backFoldColor?: string;
  accentLineColor?: string;
  variant?: "torn-paper" | "soft-wave";
}

export function OrganicSectionDivider({
  topColor = "#DBCBBA",
  bottomColor = "#F5F0E6",
  backFoldColor = "#E5D5BC",
  accentLineColor = "#AC8956",
  variant = "torn-paper",
}: OrganicSectionDividerProps) {
  const isGradient = topColor.includes("gradient(");
  const containerStyle = isGradient
    ? { backgroundImage: topColor }
    : { backgroundColor: topColor };

  if (variant === "soft-wave") {
    return (
      <div
        aria-hidden="true"
        className="relative w-full overflow-hidden leading-none select-none"
        style={containerStyle}
      >
        <svg
          viewBox="0 0 1440 96"
          preserveAspectRatio="none"
          className="block h-12 w-full sm:h-16 md:h-20"
        >
          <path
            d="M0,38 C160,72 280,12 460,44 C640,76 790,18 980,48 C1170,78 1310,22 1440,42 L1440,96 L0,96 Z"
            fill={bottomColor}
          />
          <path
            d="M0,44 C160,78 280,18 460,50 C640,82 790,24 980,54 C1170,84 1310,28 1440,48"
            fill="none"
            stroke={accentLineColor}
            strokeOpacity="0.35"
            strokeWidth="1.5"
            strokeDasharray="6 6"
          />
        </svg>
      </div>
    );
  }

  return (
    <div
      aria-hidden="true"
      className="relative w-full overflow-hidden leading-none select-none"
      style={containerStyle}
    >
      <svg
        viewBox="0 0 1440 132"
        preserveAspectRatio="none"
        className="block h-16 w-full sm:h-24 md:h-28"
      >
        <path
          d="M0,62 L48,46 L94,68 L152,32 L214,66 L278,24 L344,58 L410,36 L468,72 L536,28 L602,64 L668,40 L734,74 L798,22 L866,56 L934,34 L998,68 L1068,26 L1138,60 L1206,38 L1274,70 L1338,30 L1396,58 L1440,44 L1440,132 L0,132 Z"
          fill={backFoldColor}
        />
        <path
          d="M0,74 L38,54 L76,78 L124,42 L176,72 L228,36 L284,68 L342,46 L396,82 L458,38 L520,74 L584,48 L646,84 L710,34 L774,66 L836,44 L898,78 L964,36 L1028,70 L1094,46 L1158,80 L1222,40 L1288,72 L1352,48 L1404,76 L1440,60 L1440,132 L0,132 Z"
          fill={bottomColor}
        />
        <path
          d="M0,74 L38,54 L76,78 L124,42 L176,72 L228,36 L284,68 L342,46 L396,82 L458,38 L520,74 L584,48 L646,84 L710,34 L774,66 L836,44 L898,78 L964,36 L1028,70 L1094,46 L1158,80 L1222,40 L1288,72 L1352,48 L1404,76 L1440,60"
          fill="none"
          stroke={accentLineColor}
          strokeOpacity="0.35"
          strokeWidth="1.25"
        />
      </svg>
    </div>
  );
}
