/** The colours that admins can choose, as shoppers see them. */
export const colours: Record<string, string> = {
  Black: "#20242c",
  White: "#f5f7fa",
  Grey: "#8d97a5",
  Red: "#c8282b",
  Burgundy: "#7d2a45",
  Copper: "#b5653a",
  Orange: "#ef7d22",
  Yellow: "#f2d21b",
  Lime: "#9cc92c",
  Olive: "#7f8438",
  Green: "#2f8a4c",
  Mint: "#7cc9ae",
  Teal: "#1f8a91",
  Turquoise: "#38c4c8",
  Blue: "#2468c9",
  Navy: "#27336f",
  Purple: "#7a4bb3",
  Magenta: "#c2329a",
  Brown: "#74503a",
  Khaki: "#a59a6a",
};

/** Files can hold other names, which get a neutral dot. */
export const getColour = (name?: string | null) =>
  (name && colours[name]) || "#8d97a5";
