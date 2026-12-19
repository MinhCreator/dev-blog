"use client";

import {
  Card,
  Grid,
  HStack,
  Heading,
  Icon,
  StackItem,
  Text,
  VStack,
} from "@astryxdesign/core";
import { Users } from "lucide-react";

export type OverviewTile = {
  label: string;
  value: number;
  detail: string;
  icon: typeof Users;
};

export function OverviewTab({ tiles }: { tiles: OverviewTile[] }) {
  return (
    <Grid columns={{ minWidth: 190, max: 3, repeat: "fit" }} gap={4}>
      {tiles.map((tile) => (
        <Card key={tile.label}>
          <HStack justify="between" vAlign="start" gap={3} className="min-w-0">
            <VStack gap={1} className="min-w-0">
              <Text type="supporting" color="secondary">
                {tile.label}
              </Text>
              <Heading level={3} className="text-2xl tracking-tight">
                {tile.value}
              </Heading>
              <Text type="code" size="2xs" color="secondary">
                {tile.detail}
              </Text>
            </VStack>
            <StackItem className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-accent-muted">
              <Icon icon={tile.icon} size="sm" className="text-accent" />
            </StackItem>
          </HStack>
        </Card>
      ))}
    </Grid>
  );
}