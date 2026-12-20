import { Favorite, FavoriteBorder } from "@mui/icons-material";
import { IconButton, type SxProps } from "@mui/material";
import { toggleFavourite } from "../../app/layout/uiSlice";
import type { IProduct } from "../../app/models/product";
import { useAppDispatch, useAppSelector } from "../../app/store/store";

type Props = {
  product: IProduct;
  sx?: SxProps;
};

export default function FavouriteButton({ product, sx }: Props) {
  const dispatch = useAppDispatch();
  const isFavourite = useAppSelector((state) =>
    state.ui.favourites.includes(product.id),
  );

  return (
    <IconButton
      aria-label={`${product.name}, favourite`}
      aria-pressed={isFavourite}
      onClick={() => dispatch(toggleFavourite(product.id))}
      sx={{
        color: isFavourite ? "#c4271b" : "var(--night)",
        bgcolor: "rgb(255 255 255 / .82)",
        "&:hover": { bgcolor: "#fff" },
        ...sx,
      }}
    >
      {isFavourite ? (
        <Favorite fontSize="small" />
      ) : (
        <FavoriteBorder fontSize="small" />
      )}
    </IconButton>
  );
}
