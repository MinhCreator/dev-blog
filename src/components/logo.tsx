import { HStack } from "@astryxdesign/core/HStack";
import { Text } from "@astryxdesign/core/Text";

export function KernelMark({ size = 22 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <rect
        x="1.5"
        y="1.5"
        width="21"
        height="21"
        rx="5.5"
        stroke="currentColor"
        strokeWidth="1.8"
      />
      <rect x="8" y="8" width="8" height="8" rx="2" fill="var(--color-accent)" />
    </svg>
  );
}

export function Wordmark() {
  return (
    <HStack gap={2} vAlign="center">
      <KernelMark />
      <Text weight="semibold" size="lg" className="font-heading tracking-tight">
        kernel
      </Text>
    </HStack>
  );
}
