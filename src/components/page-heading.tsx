import type { ReactNode } from "react";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { Eyebrow } from "@/components/eyebrow";

type PageHeadingProps = {
  title: string;
  description?: string;
  eyebrow?: string;
  actions?: ReactNode;
};

export function PageHeading({
  title,
  description,
  eyebrow,
  actions,
}: PageHeadingProps) {
  return (
    <HStack
      justify="between"
      vAlign="end"
      wrap="wrap"
      gap={4}
      className="min-w-0"
    >
      <VStack gap={1.5} className="min-w-0 flex-1">
        {eyebrow ? <Eyebrow>{eyebrow}</Eyebrow> : null}
        <Heading level={1} className="k-balance text-3xl tracking-tight">
          {title}
        </Heading>
        {description ? (
          <Text color="secondary" className="k-pretty max-w-2xl">
            {description}
          </Text>
        ) : null}
      </VStack>
      {actions ? (
        <HStack gap={2} vAlign="center" wrap="wrap" className="shrink-0">
          {actions}
        </HStack>
      ) : null}
    </HStack>
  );
}
