import { HStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";

type EyebrowProps = {
  children: string;
  hasMarker?: boolean;
  className?: string;
};

export function Eyebrow({
  children,
  hasMarker = true,
  className,
}: EyebrowProps) {
  return (
    <HStack gap={2} vAlign="center" className={className}>
      {hasMarker ? (
        <svg
          width="9"
          height="9"
          viewBox="0 0 9 9"
          fill="none"
          aria-hidden="true"
          focusable="false"
          className="shrink-0"
        >
          <rect width="9" height="9" rx="1.5" fill="var(--color-accent)" />
          <path d="M2.5 0v9M0 4.5h9" stroke="var(--color-background-body)" />
        </svg>
      ) : null}
      <Text
        type="code"
        size="2xs"
        color="secondary"
        className="uppercase tracking-widest"
      >
        {children}
      </Text>
    </HStack>
  );
}
