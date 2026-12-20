import { Skeleton } from "@mui/material";
import LoadError from "../../../app/shared/components/LoadError";
import { useFetchReorderListQuery } from "../adminApi";
import PageHeader from "../components/PageHeader";
import ReorderPanel from "./ReorderPanel";

export default function ReorderPage() {
  const { data, isLoading, isFetching, isError, refetch } =
    useFetchReorderListQuery(undefined, { refetchOnMountOrArgChange: true });

  const renderList = () => {
    if (isLoading)
      return (
        <Skeleton
          variant="rounded"
          height={480}
          sx={{ borderRadius: 3 }}
        />
      );

    if (!data || (isError && !isFetching))
      return (
        <LoadError
          message="Your reorder list didn't load"
          onRetry={refetch}
        />
      );

    return <ReorderPanel list={data} />;
  };

  return (
    <>
      <PageHeader
        title="Reorder"
        description="Products that are out of stock, or at their low-stock level."
      />
      {renderList()}
    </>
  );
}
