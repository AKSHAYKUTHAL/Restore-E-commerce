import { Alert, Button, Skeleton } from "@mui/material";
import { Link, useParams } from "react-router-dom";
import LoadError from "../../../app/shared/components/LoadError";
import ProductInfo from "../../catalog/ProductInfo";
import { useFetchPreviewQuery } from "../adminApi";

/** The product page as customers see it, also for drafts. */
export default function PreviewPage() {
  const { id } = useParams();
  const { data, isLoading, refetch } = useFetchPreviewQuery(Number(id), {
    refetchOnMountOrArgChange: true,
  });

  const renderProduct = () => {
    if (isLoading)
      return (
        <Skeleton
          variant="rounded"
          height={480}
        />
      );

    if (!data)
      return (
        <LoadError
          message="This product didn't load"
          onRetry={refetch}
        />
      );

    return (
      <ProductInfo
        key={data.id}
        product={data}
        isPreview
      />
    );
  };

  return (
    <>
      <Alert
        severity="info"
        sx={{ mb: 4 }}
        action={
          <Button
            component={Link}
            to="/admin/products"
            color="inherit"
          >
            Back to products
          </Button>
        }
      >
        This is a preview. Only admins can open it.
      </Alert>
      {renderProduct()}
    </>
  );
}
