import { Box, Typography } from "@mui/material";
import { useState } from "react";
import type { GroupSales } from "../../../app/models/admin";
import ChoiceChips from "../../../app/shared/components/ChoiceChips";
import { describeProfit, formatMoney } from "../../../lib/salesFormat";
import Panel from "../components/Panel";
import SalesBar from "./SalesBar";
import ShowMore from "./ShowMore";

type Props = {
  types: GroupSales[];
  brands: GroupSales[];
};

type Group = "type" | "brand";

const SHORT_LIST = 6;

const options: { value: Group; label: string }[] = [
  { value: "type", label: "By type" },
  { value: "brand", label: "By brand" },
];

export default function GroupSalesPanel({ types, brands }: Props) {
  const [group, setGroup] = useState<Group>("type");
  const [showAll, setShowAll] = useState(false);
  const items = group === "type" ? types : brands;
  const largest = Math.max(...items.map((x) => x.sales), 1);

  return (
    <Panel
      title="Types and brands"
      action={
        <ChoiceChips
          label="Group sales"
          value={group}
          options={options}
          onChange={setGroup}
        />
      }
    >
      {items.length === 0 && (
        <Typography color="text.secondary">
          Nothing was sold in this period.
        </Typography>
      )}
      <Box
        component="ol"
        sx={{ listStyle: "none", p: 0, m: 0 }}
      >
        {(showAll ? items : items.slice(0, SHORT_LIST)).map((item) => (
          <SalesBar
            key={item.name}
            name={item.name}
            to={`/admin/products?${group}=${encodeURIComponent(item.name)}`}
            value={formatMoney(item.sales)}
            note={`${item.quantity} sold, ${describeProfit(item)}`}
            share={item.sales / largest}
          />
        ))}
      </Box>
      {items.length > SHORT_LIST && (
        <ShowMore
          total={items.length}
          isOpen={showAll}
          onToggle={() => setShowAll(!showAll)}
        />
      )}
    </Panel>
  );
}
